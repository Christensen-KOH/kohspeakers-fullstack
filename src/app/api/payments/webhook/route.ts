import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSuperuserClient } from '@/lib/pocketbase-server';
import type { ContentRecord } from '@/lib/types';

/**
 * POST /api/payments/webhook — grants `course_access` when a payment succeeds.
 *
 * Checkout must put `user_id` (PocketBase user id) and `content_item_id` in the payment metadata.
 *  - Stripe: verified with the Stripe-Signature header (STRIPE_WEBHOOK_SECRET). Handles
 *    checkout.session.completed / checkout.session.async_payment_succeeded / payment_intent.succeeded.
 *  - YooKassa: notifications are unsigned, so the payment is re-fetched from the YooKassa API with the
 *    shop credentials (YOOKASSA_SHOP_ID / YOOKASSA_SECRET_KEY) and only that copy is trusted.
 * Grants are idempotent: provider retries never create duplicates.
 */

interface Grant {
  provider: 'stripe' | 'yookassa';
  paymentId: string;
  userId: string;
  itemId: string;
  /** Paid amount in roubles when the currency is RUB, else null (skips the price check). */
  amountRub: number | null;
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const ID = /^[a-z0-9]{15}$/i;
const STRIPE_TOLERANCE_S = 300;

/* ───────────── Stripe ───────────── */

function verifyStripe(raw: string, header: string): void {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new HttpError(503, 'Stripe webhook secret is not configured.');
  const parts = header.split(',').map((p) => p.split('=') as [string, string]);
  const t = parts.find(([k]) => k === 't')?.[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || sigs.length === 0) throw new HttpError(400, 'Malformed Stripe-Signature header.');
  if (Math.abs(Date.now() / 1000 - Number(t)) > STRIPE_TOLERANCE_S) throw new HttpError(400, 'Stripe signature timestamp is too old.');
  const expected = Buffer.from(createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex'), 'hex');
  const ok = sigs.some((s) => {
    const got = Buffer.from(s, 'hex');
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
  if (!ok) throw new HttpError(400, 'Invalid Stripe signature.');
}

type StripeObject = {
  id: string;
  object: string;
  payment_status?: string;
  payment_intent?: string | null;
  status?: string;
  amount_total?: number | null;
  amount_received?: number;
  currency?: string;
  metadata?: Record<string, string> | null;
};

function stripeGrant(raw: string): Grant | null {
  const event = JSON.parse(raw) as { type: string; data: { object: StripeObject } };
  const obj = event.data?.object;
  if (!obj) return null;
  let paid = false;
  let paymentId = obj.id;
  let minor: number | null = null;
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    paid = obj.payment_status === 'paid';
    paymentId = obj.payment_intent || obj.id;
    minor = obj.amount_total ?? null;
  } else if (event.type === 'payment_intent.succeeded') {
    paid = obj.status === 'succeeded';
    minor = obj.amount_received ?? null;
  }
  if (!paid) return null;
  const userId = obj.metadata?.user_id ?? '';
  const itemId = obj.metadata?.content_item_id ?? '';
  if (!userId || !itemId) return null; // not a course purchase
  return {
    provider: 'stripe',
    paymentId,
    userId,
    itemId,
    amountRub: obj.currency?.toLowerCase() === 'rub' && minor != null ? minor / 100 : null,
  };
}

/* ───────────── YooKassa ───────────── */

async function yookassaGrant(raw: string): Promise<Grant | null> {
  const note = JSON.parse(raw) as { type?: string; event?: string; object?: { id?: string } };
  if (note.event !== 'payment.succeeded' || !note.object?.id) return null;
  const shopId = process.env.YOOKASSA_SHOP_ID;
  const secret = process.env.YOOKASSA_SECRET_KEY;
  if (!shopId || !secret) throw new HttpError(503, 'YooKassa credentials are not configured.');
  if (!/^[\w-]{10,64}$/.test(note.object.id)) throw new HttpError(400, 'Invalid YooKassa payment id.');

  const res = await fetch(`https://api.yookassa.ru/v3/payments/${note.object.id}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${shopId}:${secret}`).toString('base64')}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 404) throw new HttpError(400, 'Unknown YooKassa payment.');
  if (!res.ok) throw new HttpError(502, `YooKassa API error ${res.status}.`);
  const payment = (await res.json()) as {
    id: string;
    status: string;
    paid: boolean;
    amount: { value: string; currency: string };
    metadata?: Record<string, string>;
  };
  if (payment.status !== 'succeeded' || !payment.paid) return null;
  const userId = payment.metadata?.user_id ?? '';
  const itemId = payment.metadata?.content_item_id ?? '';
  if (!userId || !itemId) return null;
  return {
    provider: 'yookassa',
    paymentId: payment.id,
    userId,
    itemId,
    amountRub: payment.amount.currency === 'RUB' ? Number(payment.amount.value) : null,
  };
}

/* ───────────── Grant ───────────── */

async function grantAccess(g: Grant): Promise<'granted' | 'exists'> {
  if (!ID.test(g.userId) || !ID.test(g.itemId)) throw new HttpError(400, 'Invalid metadata ids.');
  const pb = await createSuperuserClient();

  const dupe = await pb
    .collection('course_access')
    .getList(1, 1, {
      filter: pb.filter('(payment_provider = {:p} && payment_id = {:pid}) || (user = {:u} && content_item = {:c})', {
        p: g.provider,
        pid: g.paymentId,
        u: g.userId,
        c: g.itemId,
      }),
    });
  if (dupe.totalItems > 0) return 'exists';

  const [, item] = await Promise.all([
    pb.collection('users').getOne(g.userId, { fields: 'id' }),
    pb.collection('content_items').getOne<ContentRecord>(g.itemId, { fields: 'id,price_rub,is_premium' }),
  ]).catch(() => {
    throw new HttpError(400, 'Unknown user or content item.');
  });
  if (g.amountRub != null && item.price_rub > 0 && g.amountRub + 0.001 < item.price_rub) {
    throw new HttpError(400, `Paid amount ${g.amountRub} ₽ is below the price ${item.price_rub} ₽.`);
  }

  await pb.collection('course_access').create({
    user: g.userId,
    content_item: g.itemId,
    payment_provider: g.provider,
    payment_id: g.paymentId,
    granted_at: new Date().toISOString(),
  });
  return 'granted';
}

export async function POST(req: Request) {
  const raw = await req.text();
  try {
    const stripeSig = req.headers.get('stripe-signature');
    let grant: Grant | null;
    if (stripeSig) {
      verifyStripe(raw, stripeSig);
      grant = stripeGrant(raw);
    } else {
      grant = await yookassaGrant(raw);
    }
    if (!grant) return NextResponse.json({ ok: true, ignored: true });
    const result = await grantAccess(grant);
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    if (err instanceof SyntaxError) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
    const status = err instanceof HttpError ? err.status : 500;
    console.error('Payment webhook error:', err);
    // 4xx: don't retry a bad request; 5xx: the provider retries later.
    return NextResponse.json({ error: err instanceof HttpError ? err.message : 'Internal error.' }, { status });
  }
}
