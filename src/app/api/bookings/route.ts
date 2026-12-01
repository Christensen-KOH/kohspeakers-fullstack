import { NextResponse } from 'next/server';
import { createPublicClient } from '@/lib/pocketbase-server';
import { MENTORS } from '@/data/site';

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Payload {
  tutor?: unknown;
  name?: unknown;
  email?: unknown;
  lessonTime?: unknown;
  level?: unknown;
  goal?: unknown;
  /** Honeypot: real users never fill it. */
  website?: unknown;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

async function notifyTelegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('Telegram notification failed:', res.status, await res.text().catch(() => ''));
  } catch (err) {
    // The booking is already saved; a failed notification must not fail the request.
    console.error('Telegram notification failed:', err);
  }
}

/** POST /api/bookings — validates a trial-lesson request, saves it, and pings Telegram. */
export async function POST(req: Request) {
  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  if (str(body.website, 200)) return NextResponse.json({ ok: true }); // silently drop bots

  const tutor = str(body.tutor, 40);
  const name = str(body.name, 120);
  const email = str(body.email, 200).toLowerCase();
  const level = str(body.level, 20).toLowerCase();
  const goal = str(body.goal, 2000);
  const lessonRaw = str(body.lessonTime, 40);
  const lessonDate = lessonRaw ? new Date(lessonRaw) : null;

  const errors: string[] = [];
  if (!MENTORS.some((m) => m.id === tutor)) errors.push('Please choose a mentor.');
  if (name.length < 2) errors.push('Please enter your name.');
  if (!EMAIL.test(email)) errors.push('Please enter a valid email address.');
  if (!LEVELS.includes(level)) errors.push('Please choose your English level.');
  if (goal.length < 3) errors.push('Please tell us your learning goal.');
  if (lessonDate && Number.isNaN(lessonDate.getTime())) errors.push('Please choose a valid date and time.');
  if (errors.length) return NextResponse.json({ error: errors.join(' ') }, { status: 422 });

  const pb = createPublicClient();
  try {
    await pb.collection('bookings').create({
      tutor,
      student_name: name,
      student_email: email,
      lesson_time: lessonDate ? lessonDate.toISOString() : '',
      level,
      goal,
      status: 'new',
    });
  } catch (err) {
    console.error('Booking save failed:', err);
    return NextResponse.json(
      { error: 'Sorry, we could not save your request. Please try again or contact us on WhatsApp.' },
      { status: 502 },
    );
  }

  await notifyTelegram(
    [
      '📚 <b>New trial lesson request</b>',
      `<b>Student:</b> ${escapeHtml(name)}`,
      `<b>Email:</b> ${escapeHtml(email)}`,
      `<b>Mentor:</b> ${escapeHtml(tutor)}`,
      `<b>Level:</b> ${escapeHtml(level)}`,
      `<b>Requested time:</b> ${lessonDate ? escapeHtml(lessonDate.toUTCString()) : 'Flexible'}`,
      `<b>Goal:</b> ${escapeHtml(goal)}`,
    ].join('\n'),
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
