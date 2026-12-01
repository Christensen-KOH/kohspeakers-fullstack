'use client';

import { createContext, useCallback, useContext, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { Modal } from './ui';
import { MENTORS, type TutorId } from '../data/site';
import { readBookingForm, submitBooking, type BookingRequest } from '../lib/bookings';

interface QuickBookOptions {
  tutor?: TutorId;
  /** Pre-filled learning goal, e.g. from a game or resource. */
  goal?: string;
}

interface QuickBookApi {
  openQuickBook: (opts?: QuickBookOptions) => void;
}

const QuickBookContext = createContext<QuickBookApi>({ openQuickBook: () => {} });

// eslint-disable-next-line react-refresh/only-export-components
export function useQuickBook() {
  return useContext(QuickBookContext);
}

/** Provides a site-wide "Book a Lesson" modal. `/book` stays available as a full page. */
export function QuickBookProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<QuickBookOptions>({});
  // Bumped on each open so the form starts fresh.
  const [session, setSession] = useState(0);

  const openQuickBook = useCallback((o: QuickBookOptions = {}) => {
    setOpts(o);
    setSession((n) => n + 1);
    setOpen(true);
  }, []);
  const api = useMemo(() => ({ openQuickBook }), [openQuickBook]);

  return (
    <QuickBookContext.Provider value={api}>
      {children}
      <QuickBookModal key={session} open={open} onClose={() => setOpen(false)} initial={opts} />
    </QuickBookContext.Provider>
  );
}

function QuickBookModal({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: QuickBookOptions }) {
  const [tutor, setTutor] = useState<TutorId>(initial.tutor ?? 'Christensen');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<BookingRequest | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = readBookingForm(e.currentTarget, tutor);
    setSubmitting(true);
    setError(null);
    const err = await submitBooking(data);
    setSubmitting(false);
    if (err) setError(err);
    else setDone(data);
  }

  if (done) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        size="md"
        title="Request received!"
        footer={
          <>
            <Link href="/games" className="btn btn-secondary" onClick={onClose}>
              <Icon name="gamepad" /> Play while you wait
            </Link>
            <button type="button" className="btn btn-primary" onClick={onClose} data-autofocus>
              Done
            </button>
          </>
        }
      >
        <div className="qb-success">
          <span className="success-icon"><Icon name="check" /></span>
          <p>
            Thank you, {done.name.split(' ')[0]}. We will reply to <strong>{done.email}</strong> within 24 hours to confirm
            your lesson with {done.tutor}.
          </p>
          <dl className="summary">
            <div><dt>Mentor</dt><dd>{done.tutor}</dd></div>
            <div><dt>English level</dt><dd className="capitalize">{done.level}</dd></div>
            <div><dt>Preferred time</dt><dd>{done.lessonTime ? new Date(done.lessonTime).toLocaleString() : 'Flexible'}</dd></div>
            <div><dt>Goal</dt><dd>“{done.goal}”</dd></div>
          </dl>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Book a lesson"
      subtitle="Trial lessons available · we confirm by email within 24 hours."
    >
      <form className="form" onSubmit={onSubmit} id="quick-book-form">
        <div className="field">
          <span className="field-label">Mentor</span>
          <div className="choice-grid" role="radiogroup" aria-label="Mentor">
            {MENTORS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={tutor === m.id}
                className={`choice${tutor === m.id ? ' active' : ''}`}
                onClick={() => setTutor(m.id)}
              >
                <img src={m.photo} alt="" />
                <span>
                  <strong>{m.name}</strong>
                  <small>{m.role}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="qb-name">Student name</label>
            <input id="qb-name" name="name" autoComplete="name" required data-autofocus />
          </div>
          <div className="field">
            <label htmlFor="qb-email">Email</label>
            <input id="qb-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="qb-level">English level</label>
            <select id="qb-level" name="level" defaultValue="beginner">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="qb-time">Preferred time <span className="muted">(optional)</span></label>
            <input id="qb-time" name="lesson-time" type="datetime-local" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="qb-goal">Your goal</label>
          <textarea id="qb-goal" name="goal" rows={3} required defaultValue={initial.goal ?? ''} placeholder="e.g., Speaking confidence for job interviews" />
        </div>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? 'Sending…' : 'Send booking request'} {!submitting && <Icon name="arrowRight" />}
        </button>
        <p className="hint center">
          No payment now. Prefer the full page? <Link href="/book" onClick={onClose}>Open the booking page</Link>
        </p>
      </form>
    </Modal>
  );
}
