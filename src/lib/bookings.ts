export interface BookingRequest {
  tutor: string;
  name: string;
  email: string;
  /** Value from a datetime-local input ('' when not given). */
  lessonTime: string;
  level: string;
  goal: string;
}

/** Sends a lesson request to POST /api/bookings. Returns a user-facing error message, or null on success. */
export async function submitBooking(data: BookingRequest): Promise<string | null> {
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        lessonTime: data.lessonTime ? new Date(data.lessonTime).toISOString() : '',
      }),
    });
    if (res.ok) return null;
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    return body?.error ?? 'Sorry, we could not save your request. Please try again or contact us on WhatsApp.';
  } catch {
    return 'Booking is temporarily unavailable. Please contact us on WhatsApp.';
  }
}

export function readBookingForm(form: HTMLFormElement, tutor: string): BookingRequest {
  const f = new FormData(form);
  return {
    tutor,
    name: String(f.get('name') ?? '').trim(),
    email: String(f.get('email') ?? '').trim(),
    lessonTime: String(f.get('lesson-time') ?? ''),
    level: String(f.get('level') ?? 'beginner'),
    goal: String(f.get('goal') ?? '').trim(),
  };
}
