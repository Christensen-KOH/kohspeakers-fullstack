'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useQueryParams } from '../lib/useQueryParams';
import Icon, { type IconName } from '../components/Icon';
import { FaqAccordion } from '../components/ui';
import { readBookingForm, submitBooking, type BookingRequest } from '../lib/bookings';
import { FAQ, MENTORS, type TutorId } from '../data/site';

type BookingSummary = BookingRequest;

const EXPECT: { icon: IconName; title: string; text: string }[] = [
  { icon: 'chat', title: 'A relaxed conversation', text: 'We get to know you, your goals and how you like to learn.' },
  { icon: 'award', title: 'A quick level check', text: 'A friendly assessment of your speaking, listening and vocabulary.' },
  { icon: 'book', title: 'Your personal plan', text: 'A clear path with custom materials and games matched to your level.' },
  { icon: 'clock', title: 'Confirmed within 24 hours', text: 'We reply by email to confirm the final time slot.' },
];

const CONFETTI_COLORS = ['#2563eb', '#f59e0b', '#16a34a', '#ec4899', '#8b5cf6'];

function Confirmation({ summary }: { summary: BookingSummary }) {
  return (
    <section className="section">
      <div className="container">
        <div className="card success">
          <div className="confetti" aria-hidden="true">
            {Array.from({ length: 28 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: `${(i * 37) % 100}%`,
                  background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 7) * 0.12}s`,
                }}
              />
            ))}
          </div>
          <span className="success-icon"><Icon name="check" /></span>
          <h1 style={{ fontSize: '2rem' }}>Request received!</h1>
          <p style={{ marginTop: 10 }}>
            Thank you, {summary.name.split(' ')[0]}. We will get in touch within 24 hours to confirm your lesson details.
          </p>
          <dl className="summary">
            <div><dt>Name</dt><dd>{summary.name}</dd></div>
            <div><dt>Email</dt><dd>{summary.email}</dd></div>
            <div><dt>Mentor</dt><dd>{summary.tutor}</dd></div>
            <div><dt>English level</dt><dd className="capitalize">{summary.level}</dd></div>
            <div><dt>Requested time</dt><dd>{new Date(summary.lessonTime).toLocaleString()}</dd></div>
            <div><dt>Goal</dt><dd>“{summary.goal}”</dd></div>
          </dl>
          <div className="hero-ctas" style={{ justifyContent: 'center', marginTop: 0 }}>
            <Link href="/" className="btn btn-secondary">Return to Home</Link>
            <Link href="/games" className="btn btn-primary"><Icon name="gamepad" /> Play while you wait</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Book() {
  const [params] = useQueryParams();
  const [tutor, setTutor] = useState<TutorId>(params.get('tutor') === 'Maria' ? 'Maria' : 'Christensen');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<BookingSummary | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = readBookingForm(e.currentTarget, tutor);
    setSubmitting(true);
    setError(null);
    const err = await submitBooking(data);
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    setSummary(data);
    window.scrollTo(0, 0);
  }

  if (summary) return <Confirmation summary={summary} />;

  const mentor = MENTORS.find((m) => m.id === tutor) ?? MENTORS[0];

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow"><span className="eyebrow-dot" /> Trial lessons available</span>
          <h1>Book a Lesson</h1>
          <p>Prepping for a promotion, an exam, or your next trip? Tell us your goal and we’ll build the path.</p>
        </div>
      </section>

      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container book-grid">
          <aside className="card card-pad sticky-col">
            <div className="mentor-mini">
              <img src={mentor.photo} alt={mentor.name} />
              <div>
                <span className="mentor-role">{mentor.role}</span>
                <h3>Lesson with {mentor.name}</h3>
                <p style={{ fontSize: '0.88rem' }}>{mentor.focus}</p>
              </div>
            </div>
            <div className="divider" style={{ margin: '22px 0 0' }} />
            <h3 style={{ marginTop: 22 }}>What to expect in your first lesson</h3>
            <ul className="expect-list">
              {EXPECT.map((x) => (
                <li key={x.title}>
                  <span className="type-icon t-link"><Icon name={x.icon} /></span>
                  <div>
                    <strong>{x.title}</strong>
                    <p>{x.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="price-row">
              <div className="price"><strong>$20</strong><small>per hour · individual</small></div>
              <div className="price"><strong>$10</strong><small>per hour · group</small></div>
            </div>
          </aside>

          <form className="card card-pad form" onSubmit={onSubmit}>
            <div className="form-section-title"><span className="step-num">1</span> Choose your mentor</div>
            <div className="choice-grid" role="radiogroup" aria-label="Selected mentor">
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

            <div className="divider" />
            <div className="form-section-title"><span className="step-num">2</span> Your details</div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="student-name">Full name</label>
                <input type="text" id="student-name" name="name" placeholder="John Doe" autoComplete="name" required />
              </div>
              <div className="field">
                <label htmlFor="student-email">Email address</label>
                <input type="email" id="student-email" name="email" placeholder="john@example.com" autoComplete="email" required />
              </div>
            </div>

            <div className="divider" />
            <div className="form-section-title"><span className="step-num">3</span> Your lesson</div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="lesson-date">Preferred date &amp; time</label>
                <input type="datetime-local" id="lesson-date" name="lesson-time" required />
                <small>We confirm the final slot based on availability.</small>
              </div>
              <div className="field">
                <label htmlFor="english-level">Current English level</label>
                <select id="english-level" name="level" defaultValue="beginner">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="goal">Primary learning goal</label>
              <textarea id="goal" name="goal" rows={3} placeholder="e.g., Prepping for a promotion interview or traveling to Europe…" required />
            </div>

            {error && <p className="alert alert-error" role="alert">{error}</p>}

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? 'Sending…' : 'Confirm Booking Request'} {!submitting && <Icon name="arrowRight" />}
            </button>
            <p className="hint center">No payment now — we’ll confirm details with you by email.</p>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Questions before you book?</h2>
          </div>
          <FaqAccordion items={FAQ} />
        </div>
      </section>
    </>
  );
}
