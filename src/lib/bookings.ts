import { supabase, supabaseConfigured } from './supabase';

export interface BookingRequest {
  tutor: string;
  name: string;
  email: string;
  /** Value from a datetime-local input ('' when not given). */
  lessonTime: string;
  level: string;
  goal: string;
}

/** Saves a lesson request to the Supabase `bookings` table. Returns a user-facing error message, or null on success. */
export async function submitBooking(data: BookingRequest): Promise<string | null> {
  if (!supabaseConfigured) return 'Booking is temporarily unavailable. Please contact us on WhatsApp.';
  const { error } = await supabase.from('bookings').insert({
    tutor: data.tutor,
    name: data.name,
    email: data.email,
    lesson_time: data.lessonTime ? new Date(data.lessonTime).toISOString() : null,
    level: data.level,
    goal: data.goal,
  });
  return error ? 'Sorry, we could not save your request. Please try again or contact us on WhatsApp.' : null;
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
