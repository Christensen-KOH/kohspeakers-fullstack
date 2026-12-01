'use client';

import { useState } from 'react';
import Link from 'next/link';
import Icon, { Stars, type IconName } from '../components/Icon';
import IdiomCarousel from '../components/IdiomCarousel';
import ContentCard from '../components/ContentCard';
import { EmptyState, FaqAccordion, Modal, SkeletonCards } from '../components/ui';
import type { ContentItem } from '../lib/types';
import { FAQ, REVIEWS, REVIEW_SCREENSHOTS } from '../data/site';

const VIDEOS = [
  { src: 'https://www.youtube.com/embed/FuMQ99uvtaU?si=-ykPGMVnF5bcKps3', title: 'Fun with kids' },
  { src: 'https://www.youtube.com/embed/_0LOPoMbqOY?si=V6Ld_ycLBL-E5lPd', title: 'Supercalifragilisticexpialidocious' },
  { src: 'https://www.youtube.com/embed/P7VSqaM1Hhk', title: 'Quick phrase before getting the ball rolling' },
];

const TRACKS: { icon: IconName; tone: string; title: string; blurb: string; points: string[]; cta: { to: string; label: string } }[] = [
  {
    icon: 'smile',
    tone: 'tone-amber',
    title: 'Young Learners',
    blurb: 'Playful lessons for kids that build a love for English.',
    points: ['Songs, stories & language games', 'Confident pronunciation from day one', 'Progress parents can see'],
    cta: { to: '/book?tutor=Maria', label: 'Book a kids’ lesson' },
  },
  {
    icon: 'graduation',
    tone: 'tone-blue',
    title: 'Teens & Exam Prep',
    blurb: 'Structured support for school, grades and exams.',
    points: ['Grammar & vocabulary that sticks', 'Speaking & writing practice for exams', 'Worksheets and practice materials'],
    cta: { to: '/resources', label: 'Browse resources' },
  },
  {
    icon: 'chat',
    tone: 'tone-green',
    title: 'Conversational Adults',
    blurb: 'Speak naturally at work, in interviews and when you travel.',
    points: ['Business & technical English', 'Interview and presentation prep', 'Real conversations, real fluency'],
    cta: { to: '/book?tutor=Christensen', label: 'Book an adult lesson' },
  },
];

function Hero() {
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            Online &amp; In-Person English Coaching
          </span>
          <h1>
            Speak English with <span className="hl">confidence</span>, not hesitation.
          </h1>
          <p className="hero-sub">
            Personal coaching from Christensen and Maria KOH, plus free interactive games and custom materials that make
            every lesson stick.
          </p>
          <div className="hero-ctas">
            <Link href="/book" className="btn btn-primary btn-lg">
              Book a Trial Lesson <Icon name="arrowRight" />
            </Link>
            <Link href="/games" className="btn btn-secondary btn-lg">
              <Icon name="gamepad" /> Explore Free Games
            </Link>
          </div>
          <div className="highlights">
            <span><Icon name="checkCircle" /> Kids, Teens &amp; Adults</span>
            <span><Icon name="checkCircle" /> Interactive Games</span>
            <span><Icon name="checkCircle" /> Custom Materials</span>
          </div>
        </div>

        <div className="hero-media">
          <div className="hero-frame">
            <img src="/images/me-in-action.webp" alt="Christensen KOH speaking on stage" fetchPriority="high" />
          </div>
          <div className="float-badge b1">
            <span className="float-icon"><Icon name="star" filled /></span>
            <div>
              <strong>4.8 / 5 rating</strong>
              <small>17 student reviews on Avito</small>
            </div>
          </div>
          <div className="float-badge b2">
            <span className="float-icon blue"><Icon name="globe" /></span>
            <div>
              <strong>Online worldwide</strong>
              <small>Zoom · Google Meet</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tracks() {
  return (
    <section className="section section-alt">
      <div className="container">
        <div className="section-head">
          <h2>A learning track for every stage</h2>
          <p>Lessons are tailored to your age, level and goals — so every minute moves you forward.</p>
        </div>
        <div className="grid-3">
          {TRACKS.map((t) => (
            <article key={t.title} className="card card-hover track">
              <span className={`track-icon ${t.tone}`}><Icon name={t.icon} /></span>
              <h3>{t.title}</h3>
              <p>{t.blurb}</p>
              <ul className="checklist">
                {t.points.map((p) => (
                  <li key={p}><Icon name="check" /> {p}</li>
                ))}
              </ul>
              <Link href={t.cta.to} className="btn btn-secondary">
                {t.cta.label} <Icon name="arrowRight" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Latest({ items }: { items: ContentItem[] }) {
  const loading = false;
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><Icon name="sparkles" /> Fresh from the studio</span>
          <h2 style={{ marginTop: 14 }}>Featured Games &amp; Resources</h2>
          <p>Free practice you can open right now — no sign-up needed.</p>
        </div>
        {loading ? (
          <SkeletonCards count={3} />
        ) : items.length === 0 ? (
          <EmptyState icon="sparkles" title="New materials are on the way">
            <p>Games and teaching resources will appear here as soon as they’re published.</p>
          </EmptyState>
        ) : (
          <div className="content-grid">
            {items.map((item) => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        )}
        <div className="hero-ctas" style={{ justifyContent: 'center' }}>
          <Link href="/games" className="btn btn-primary"><Icon name="gamepad" /> Games Arcade</Link>
          <Link href="/resources" className="btn btn-secondary"><Icon name="book" /> Resource Library</Link>
        </div>
      </div>
    </section>
  );
}

function Practice() {
  return (
    <section className="section section-alt">
      <div className="container">
        <div className="section-head">
          <h2>Idiom of the Day</h2>
          <p>Tap the card to reveal the meaning, then use it in a sentence today.</p>
        </div>
        <IdiomCarousel />

        <div className="section-head" style={{ marginTop: 80 }}>
          <h2>Video Lessons</h2>
          <p>Short, fun clips to keep your English practice going between lessons.</p>
        </div>
        <div className="grid-3">
          {VIDEOS.map((v) => (
            <div className="card video" key={v.src}>
              <div className="video-frame">
                <iframe
                  src={v.src}
                  title={v.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              <div className="video-cap">{v.title}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Reviews() {
  const [shot, setShot] = useState<(typeof REVIEW_SCREENSHOTS)[number] | null>(null);
  const [viewing, setViewing] = useState(false);
  return (
    <section className="section">
      <div className="container">
        <div className="section-head">
          <h2>What our students say</h2>
          <div className="rating-summary">
            <span className="rating-big">4.8</span>
            <Stars />
            <span className="muted">from 17 reviews on Avito</span>
          </div>
        </div>
        <div className="grid-3">
          {REVIEWS.map((r) => (
            <figure key={r.name} className="card review">
              <Stars />
              <blockquote>“{r.text}”</blockquote>
              <figcaption className="review-meta">
                <span className="avatar" style={{ background: r.color }}>{r.name[0]}</span>
                <span>
                  <strong>{r.name}</strong>
                  <small>{r.date} · Verified on Avito</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="proof-row">
          {REVIEW_SCREENSHOTS.map((s) => (
            <button key={s.src} type="button" className="proof-thumb" onClick={() => { setShot(s); setViewing(true); }}>
              <img src={s.src} alt={s.alt} loading="lazy" />
              <span><Icon name="zoom" /> View original reviews</span>
            </button>
          ))}
        </div>
      </div>
      <Modal
        open={viewing}
        onClose={() => setViewing(false)}
        size="xl"
        className="media-modal"
        title="Original reviews on Avito"
        subtitle={shot?.alt}
      >
        {shot && <img src={shot.src} alt={shot.alt} />}
      </Modal>
    </section>
  );
}

function Newsletter() {
  const [subscribed, setSubscribed] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('news-name') ?? '');
    try {
      const list = JSON.parse(localStorage.getItem('newsletterList') ?? '[]') as unknown[];
      list.push({ name, email: String(f.get('news-email') ?? ''), date: new Date().toLocaleDateString() });
      localStorage.setItem('newsletterList', JSON.stringify(list));
    } catch {
      /* storage unavailable — still confirm */
    }
    setSubscribed(name);
  }

  return (
    <div className="card card-pad newsletter">
      <div>
        <h3>Get English tips &amp; new games first</h3>
        <p>Subscribe for our latest news, materials and discounts.</p>
      </div>
      {subscribed !== null ? (
        <p className="alert alert-success">Thanks for subscribing, {subscribed}!</p>
      ) : (
        <form className="newsletter-form" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="news-name">Name</label>
          <input className="input" id="news-name" name="news-name" placeholder="Your name" required />
          <label className="sr-only" htmlFor="news-email">Email</label>
          <input className="input" id="news-email" name="news-email" type="email" placeholder="Your email" required />
          <button type="submit" className="btn btn-primary">Subscribe</button>
        </form>
      )}
    </div>
  );
}

export default function Home({ latest }: { latest: ContentItem[] }) {
  return (
    <>
      <Hero />
      <Tracks />
      <Latest items={latest} />
      <Practice />
      <Reviews />
      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>Frequently asked questions</h2>
          </div>
          <FaqAccordion items={FAQ} />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="cta-band">
            <h2>Ready to find your voice?</h2>
            <p>Book a trial lesson and get a personal plan for your English goals.</p>
            <Link href="/book" className="btn btn-secondary btn-lg">
              Book a Trial Lesson <Icon name="arrowRight" />
            </Link>
          </div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}
