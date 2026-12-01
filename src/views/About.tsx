'use client';

import Link from 'next/link';
import Icon from '../components/Icon';
import { MENTORS } from '../data/site';

const ADVENTURES = [
  { src: '/images/adv-1.avif', caption: 'On the way to Elbrus' },
  { src: '/images/adv-2.webp', caption: 'Ready for the top' },
  { src: '/images/adv-3.webp', caption: 'Almost there' },
  { src: '/images/adv-4.avif', caption: 'I believe I can fly' },
  { src: '/images/adv-5.jpg', caption: 'Youth ministry' },
  { src: '/images/adv-9.jpg', caption: 'On a football match' },
];

const STATS = [
  { value: '4.8★', label: 'Average rating from 17 reviews' },
  { value: '2', label: 'Dedicated mentors' },
  { value: 'EN · FR', label: 'Bilingual support' },
  { value: 'BYU-I', label: 'Software Development studies' },
];

export default function About() {
  return (
    <>
      <section className="section">
        <div className="container about-grid">
          <div className="photo-stack">
            <div className="main">
              <img src="/images/profile.webp" alt="Christensen KOH" />
            </div>
            <div className="sub">
              <img src="/images/mifa.webp" alt="Christensen, Maria and James KOH" loading="lazy" />
            </div>
          </div>

          <div className="prose">
            <span className="eyebrow"><span className="eyebrow-dot" /> About KOH Speakers</span>
            <h1 style={{ marginTop: 16 }}>A family passionate about helping you speak.</h1>
            <p>
              I am Kemonaho Christensen Esaie KOH, though I go by Christensen — and these are my wife, Maria, and our son,
              James. My story began in Abidjan, Ivory Coast, where I grew up as the youngest of five children.
            </p>
            <p>
              My wife and I share a deep passion for education. We both work as English tutors at KOH Speakers, a role we
              find incredibly rewarding. There is a special kind of joy in helping others master a new language and
              watching their confidence grow. It keeps us constantly learning alongside our students.
            </p>
            <p>
              These days, I am balancing our teaching work with my studies at BYU-Idaho, where I am majoring in Software
              Development. My goal is to combine my love for learning with technology to create tools that make a
              positive impact on people’s lives.
            </p>
            <div className="stats">
              {STATS.map((s) => (
                <div key={s.label} className="card stat">
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>Meet your mentors</h2>
            <p>Two coaching styles, one goal: helping you speak English naturally and confidently.</p>
          </div>
          <div className="grid-2">
            {MENTORS.map((m) => (
              <article key={m.id} className="card mentor-card">
                <div className="mentor-photo">
                  <img src={m.id === 'Christensen' ? '/images/me-in-action.webp' : m.photo} alt={m.name} loading="lazy" />
                </div>
                <div className="mentor-body">
                  <span className="mentor-role">{m.role}</span>
                  <h3>{m.name}</h3>
                  <p>{m.focus}</p>
                  <ul className="checklist" style={{ margin: '12px 0 0' }}>
                    {m.points.map((p) => (
                      <li key={p}><Icon name="check" /> {p}</li>
                    ))}
                  </ul>
                  <Link href={`/book?tutor=${m.id}`} className="btn btn-primary">
                    Book with {m.name} <Icon name="arrowRight" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>My country</h2>
          </div>
          <div className="country">
            <p>
              Ivory Coast is a nation in western Africa bordered by Mali, Burkina Faso, Ghana, Liberia, and Guinea, with
              the Gulf of Guinea to its south. The country features diverse landscapes, including a coastal fringe with
              lagoons, an equatorial forest zone, a cultivated forest area, and a northern savanna region. The economy is
              largely based on agriculture, with cocoa and coffee being major exports, making Ivory Coast the world's
              leading cocoa producer. Abidjan serves as the chief port and de facto capital, a vital shipping and
              financial hub for West Africa, while Yamoussoukro is the official administrative capital.
            </p>
            <img src="/images/flag.jpg" loading="lazy" alt="Flag of Ivory Coast" />
            <p>
              Abidjan is a city on the southern Atlantic coast of Côte d'Ivoire, in West Africa. It's the country’s major
              urban center, with skyscrapers rising above the Ébrié Lagoon. Modern landmarks include La Pyramide, a
              ziggurat-like building. St. Paul's Cathedral is a swooping structure tethered to a massive cross. Artwork,
              cultural relics and handicrafts are on display at Le Musée des Civilisations de Côte d'Ivoire.
            </p>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>When we are not teaching English…</h2>
          </div>
          <div className="gallery">
            {ADVENTURES.map((a) => (
              <figure key={a.src}>
                <img src={a.src} loading="lazy" alt={a.caption} />
                <figcaption>{a.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
