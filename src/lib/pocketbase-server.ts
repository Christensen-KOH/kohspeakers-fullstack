import 'server-only';
import PocketBase from 'pocketbase';
import { cookies } from 'next/headers';
import { AUTH_COOKIE, POCKETBASE_URL } from './pocketbase-config';
import { toContentItem, type ContentItem, type ContentRecord, type Section } from './types';

/** Server-side base URL: lets the VPS talk to PocketBase over localhost while browsers use the public URL. */
const SERVER_URL = (process.env.POCKETBASE_INTERNAL_URL || POCKETBASE_URL).replace(/\/+$/, '');

function newClient(): PocketBase {
  const pb = new PocketBase(SERVER_URL);
  pb.autoCancellation(false);
  return pb;
}

/** Anonymous client for public SSR data (published content only). */
export function createPublicClient(): PocketBase {
  return newClient();
}

/** Client acting as the visitor, using the `pb_auth` cookie set by the browser client. */
export async function createServerClient(): Promise<PocketBase> {
  const pb = newClient();
  const jar = await cookies();
  const raw = jar.get(AUTH_COOKIE)?.value;
  if (raw) pb.authStore.loadFromCookie(`${AUTH_COOKIE}=${raw}`);
  if (!pb.authStore.isValid) pb.authStore.clear();
  return pb;
}

/** Superuser client for trusted server-only writes (payment webhooks). Throws when not configured. */
export async function createSuperuserClient(): Promise<PocketBase> {
  const email = process.env.POCKETBASE_SUPERUSER_EMAIL;
  const password = process.env.POCKETBASE_SUPERUSER_PASSWORD;
  if (!email || !password) throw new Error('POCKETBASE_SUPERUSER_EMAIL / POCKETBASE_SUPERUSER_PASSWORD are not set.');
  const pb = newClient();
  await pb.collection('_superusers').authWithPassword(email, password);
  return pb;
}

export interface ContentResult {
  items: ContentItem[];
  error: string | null;
}

/** Published content, newest first. Never throws: SSR pages render an error banner instead. */
export async function listPublishedContent({ section, limit }: { section?: Section; limit?: number } = {}): Promise<ContentResult> {
  const pb = createPublicClient();
  const filter = section ? pb.filter('published = true && section = {:section}', { section }) : 'published = true';
  try {
    const res = await pb.collection('content_items').getList<ContentRecord>(1, limit ?? 200, { filter, sort: '-created' });
    return { items: res.items.map(toContentItem), error: null };
  } catch (err) {
    return { items: [], error: err instanceof Error ? err.message : 'PocketBase is unreachable.' };
  }
}
