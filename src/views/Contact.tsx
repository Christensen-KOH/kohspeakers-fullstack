'use client';

import { useState, type FormEvent } from 'react';
import Icon from '../components/Icon';
import { PageBanner } from '../components/ui';
import { CONTACT, MENTORS } from '../data/site';

const PURPOSES = [
  { value: 'general', label: 'General inquiry', text: 'general inquiry' },
  { value: 'technical', label: 'Technical English question', text: 'technical English question' },
  { value: 'curriculum', label: 'Curriculum details', text: 'curriculum details request' },
];

export default function Contact() {
  const [sent, setSent] = useState<{ name: string; email: string; purpose: string } | null>(null);
  const [purpose, setPurpose] = useState('general');

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const msg = {
      name: String(f.get('name') ?? ''),
      email: String(f.get('email') ?? ''),
      purpose,
      message: String(f.get('message') ?? ''),
      subscribeToNewsletter: f.get('newsletter') === 'on',
      timestamp: new Date().toLocaleString(),
    };
    try {
      const all = JSON.parse(localStorage.getItem('contactMessages') ?? '[]') as unknown[];
      all.push(msg);
      localStorage.setItem('contactMessages', JSON.stringify(all));
    } catch {
      /* storage unavailable */
    }
    setSent(msg);
  }

  return (
    <>
      <PageBanner eyebrow="We usually reply within a day" title="Have a question or suggestion?">
        <p>Reach us on WhatsApp, by email, or send a message below.</p>
      </PageBanner>

      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="contact-cards">
            <a className="card card-hover contact-card" href={CONTACT.whatsapp} target="_blank" rel="noreferrer">
              <span className="type-icon t-html"><Icon name="phone" /></span>
              <div><strong>WhatsApp</strong><p>{CONTACT.whatsappLabel}</p></div>
            </a>
            <a className="card card-hover contact-card" href={`mailto:${CONTACT.email}`}>
              <span className="type-icon t-link"><Icon name="mail" /></span>
              <div><strong>Email</strong><p>{CONTACT.email}</p></div>
            </a>
            <div className="card contact-card">
              <span className="type-icon t-video"><Icon name="mapPin" /></span>
              <div><strong>Office</strong><p>{CONTACT.address}</p></div>
            </div>
            <div className="card contact-card">
              <span className="type-icon t-audio"><Icon name="globe" /></span>
              <div><strong>Online lessons</strong><p>Worldwide via Zoom &amp; Google Meet</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container contact-grid">
          <div className="card card-pad">
            {sent ? (
              <div className="center" style={{ padding: '24px 0' }}>
                <span className="success-icon"><Icon name="check" /></span>
                <h2 style={{ fontSize: '1.6rem' }}>Message sent!</h2>
                <p style={{ marginTop: 10 }}>
                  Thank you, <strong>{sent.name}</strong>. We have received your{' '}
                  {PURPOSES.find((p) => p.value === sent.purpose)?.text ?? sent.purpose}.
                </p>
                <p style={{ marginTop: 6 }}>A reply will be sent to <em>{sent.email}</em> shortly.</p>
              </div>
            ) : (
              <form className="form" onSubmit={onSubmit}>
                <h2 style={{ fontSize: '1.4rem' }}>Send us a message</h2>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="name">Name</label>
                    <input type="text" id="name" name="name" placeholder="Your name" autoComplete="name" required />
                  </div>
                  <div className="field">
                    <label htmlFor="email">Email</label>
                    <input type="email" id="email" name="email" placeholder="you@example.com" autoComplete="email" required />
                  </div>
                </div>
                <div className="field">
                  <span className="field-label">Purpose of message</span>
                  <div className="pills" role="radiogroup" aria-label="Purpose of message">
                    {PURPOSES.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        role="radio"
                        aria-checked={purpose === p.value}
                        className={`pill${purpose === p.value ? ' active' : ''}`}
                        onClick={() => setPurpose(p.value)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="message">Message</label>
                  <textarea name="message" id="message" rows={5} placeholder="Tell us about your English learning goals…" required />
                </div>
                <label className="check">
                  <input type="checkbox" name="newsletter" /> Send me English tips and updates
                </label>
                <button type="submit" className="btn btn-primary btn-lg btn-block">
                  Send Message <Icon name="arrowRight" />
                </button>
              </form>
            )}
          </div>

          <div className="card map-card">
            <iframe
              title="KOH Speakers office map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3972.502825327143!2d-4.0217009242878445!3d5.339931894638667!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xfc1ebd5efd93b5f%3A0x82bcf54193827db4!2sPlateau%20cit%20administratives!5e0!3m2!1sen!2slt!4v1775952498654!5m2!1sen!2slt"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Your mentors</h2>
          </div>
          <div className="grid-2">
            {MENTORS.map((m) => (
              <div key={m.id} className="card card-pad mentor-mini">
                <img src={m.photo} alt={m.name} loading="lazy" />
                <div>
                  <span className="mentor-role">{m.role}</span>
                  <h3>{m.name}</h3>
                  <p style={{ fontSize: '0.9rem' }}>{m.focus}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
