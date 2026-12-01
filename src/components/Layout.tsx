'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo';
import Icon, { type IconName } from './Icon';
import { Drawer, DropdownMenu } from './ui';
import { QuickBookProvider, useQuickBook } from './QuickBook';
import { CONTACT, SOCIALS } from '../data/site';
import { useAuth } from '../lib/useAuth';

/** next/link with react-router's NavLink behaviour: adds `active` when the route matches. */
function NavLink({ href, end, className, children }: { href: string; end?: boolean; className: string; children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const active = end ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} className={`${className}${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  );
}
interface MenuLink {
  to: string;
  label: string;
  desc: string;
  icon: IconName;
}

/* Audience groups map onto the level filter used across the catalog. */
const GAME_LINKS: MenuLink[] = [
  { to: '/games', label: 'All Games', desc: 'The full arcade, every level', icon: 'gamepad' },
  { to: '/games?level=Beginner', label: 'Kids & Starters', desc: 'Beginner vocabulary & phonics', icon: 'smile' },
  { to: '/games?level=Intermediate', label: 'Teens & School', desc: 'Intermediate grammar & reading', icon: 'graduation' },
  { to: '/games?level=Advanced', label: 'Adults & Conversation', desc: 'Advanced speaking & idioms', icon: 'chat' },
];

const RESOURCE_LINKS: MenuLink[] = [
  { to: '/resources', label: 'All Resources', desc: 'Browse the whole library', icon: 'book' },
  { to: '/resources?type=interactive', label: 'Interactive Lessons', desc: 'Projects, web lessons & links', icon: 'sparkles' },
  { to: '/resources?type=pdf', label: 'Printable PDFs', desc: 'Worksheets for class & home', icon: 'file' },
  { to: '/resources?type=audio', label: 'Audio & Listening', desc: 'Dialogues and pronunciation', icon: 'headphones' },
  { to: '/resources?type=video', label: 'Video Lessons', desc: 'Short explainers to watch', icon: 'video' },
];

export interface FeaturedGame {
  to: string;
  title: string;
  cover: string | null;
  level: string;
}
function MenuList({ links }: { links: MenuLink[] }) {
  return (
    <ul className="menu-list">
      {links.map((l) => (
        <li key={l.to}>
          <Link href={l.to} className="menu-item">
            <span className="menu-icon"><Icon name={l.icon} /></span>
            <span>
              <strong>{l.label}</strong>
              <small>{l.desc}</small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FeaturedCard({ game }: { game: FeaturedGame }) {
  return (
    <Link href={game.to} className="featured-card">
      <span className="featured-cover">
        {game.cover ? <img src={game.cover} alt="" /> : <span className="cover-fallback g0"><Icon name="gamepad" /></span>}
        <span className="badge badge-accent">Latest game</span>
      </span>
      <strong>{game.title}</strong>
      <span className="featured-cta"><Icon name="play" filled /> Play now · {game.level}</span>
    </Link>
  );
}

function MobileSection({ label, links, current }: { label: string; links: MenuLink[]; current: boolean }) {
  const [open, setOpen] = useState(current);
  return (
    <li className={`m-acc${open ? ' open' : ''}`}>
      <button type="button" className="m-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
        <Icon name="chevronDown" className="icon dropdown-chevron" />
      </button>
      <div className="m-acc-body">
        <ul>
          {links.map((l) => (
            <li key={l.to}>
              <Link href={l.to} className="m-sub">
                <Icon name={l.icon} /> {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

function Header({ featured }: { featured: FeaturedGame | null }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname() ?? '/';
  const { openQuickBook } = useQuickBook();
  const { user, isAdmin, signOut } = useAuth();

  // Close the mobile drawer after navigation.
  useEffect(() => setDrawerOpen(false), [pathname]);

  const inGames = pathname.startsWith('/games');
  const inResources = pathname.startsWith('/resources');

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link href="/" className="brand" aria-label="KOH Speakers home">
            <Logo />
          </Link>

          <nav className="nav-links" aria-label="Main">
            <NavLink href="/" end className="nav-link">Home</NavLink>
            <DropdownMenu label="Games" hover active={inGames} triggerClassName="nav-link" panelClassName="mega">
              <div className="mega-grid">
                <div>
                  <span className="menu-heading">Browse by learner</span>
                  <MenuList links={GAME_LINKS} />
                </div>
                <div>
                  <span className="menu-heading">Featured</span>
                  {featured ? (
                    <FeaturedCard game={featured} />
                  ) : (
                    <Link href="/games" className="featured-card">
                      <span className="featured-cover">
                        <span className="cover-fallback g4"><Icon name="sparkles" /></span>
                      </span>
                      <strong>New games are on the way</strong>
                      <span className="featured-cta"><Icon name="arrowRight" /> Visit the arcade</span>
                    </Link>
                  )}
                </div>
              </div>
            </DropdownMenu>
            <DropdownMenu label="Resources" hover active={inResources} triggerClassName="nav-link" panelClassName="menu-panel">
              <span className="menu-heading">Teaching library</span>
              <MenuList links={RESOURCE_LINKS} />
            </DropdownMenu>
            <NavLink href="/about" className="nav-link">About</NavLink>
            <NavLink href="/contact" className="nav-link">Contact</NavLink>
          </nav>

          <div className="nav-actions">
            {isAdmin ? (
              <DropdownMenu
                label={<><Icon name="layout" /> Studio</>}
                align="right"
                triggerClassName="studio-trigger"
                panelClassName="menu-panel narrow"
              >
                <MenuList
                  links={[
                    { to: '/admin', label: 'Publish Content', desc: 'Upload games & resources', icon: 'upload' },
                    { to: '/admin?tab=bookings', label: 'Bookings', desc: 'Lesson requests inbox', icon: 'calendar' },
                  ]}
                />
                <div className="menu-sep" />
                <button type="button" className="menu-item menu-danger" data-close onClick={() => signOut()}>
                  <span className="menu-icon"><Icon name="logout" /></span>
                  <span><strong>Sign out</strong></span>
                </button>
              </DropdownMenu>
            ) : user ? (
              <Link href="/dashboard" className="icon-btn" aria-label="My dashboard" title="My dashboard">
                <Icon name="trophy" />
              </Link>
            ) : (
              <Link href="/account" className="icon-btn" aria-label="Sign in" title="Sign in">
                <Icon name="user" />
              </Link>
            )}
            <button type="button" className="btn btn-primary" onClick={() => openQuickBook()}>
              Book a Lesson
            </button>
          </div>

          <button
            type="button"
            className="icon-btn nav-toggle"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-drawer"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>

      <Drawer
        id="mobile-drawer"
        className="nav-drawer"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={<Logo />}
        footer={
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => {
              setDrawerOpen(false);
              openQuickBook();
            }}
          >
            <Icon name="calendar" /> Book a Trial Lesson
          </button>
        }
      >
        <nav
          aria-label="Mobile"
          onClick={(e) => {
            // Query-only navigations (e.g. ?level=Beginner) don't change the pathname.
            if ((e.target as Element).closest('a')) setDrawerOpen(false);
          }}
        >
          <ul className="m-nav">
            <li><NavLink href="/" end className="m-link">Home</NavLink></li>
            <MobileSection label="Games" links={GAME_LINKS} current={inGames} />
            <MobileSection label="Resources" links={RESOURCE_LINKS} current={inResources} />
            <li><NavLink href="/about" className="m-link">About</NavLink></li>
            <li><NavLink href="/contact" className="m-link">Contact</NavLink></li>
          </ul>
          <div className="m-studio">
            <span className="menu-heading">Teacher Studio</span>
            {isAdmin ? (
              <ul>
                <li><Link href="/admin" className="m-sub"><Icon name="upload" /> Publish Content</Link></li>
                <li><Link href="/admin?tab=bookings" className="m-sub"><Icon name="calendar" /> Bookings</Link></li>
                <li>
                  <button type="button" className="m-sub" onClick={() => signOut()}>
                    <Icon name="logout" /> Sign out
                  </button>
                </li>
              </ul>
            ) : (
              <Link href="/admin" className="m-sub"><Icon name="lock" /> Teacher sign-in</Link>
            )}
          </div>
          {/* Admins manage the site from the Studio section above, so they get no Students section. */}
          {!isAdmin && (
            <div className="m-studio">
              <span className="menu-heading">Students</span>
              {user ? (
                <ul>
                  <li><Link href="/dashboard" className="m-sub"><Icon name="trophy" /> My dashboard</Link></li>
                  <li>
                    <button type="button" className="m-sub" onClick={() => signOut()}>
                      <Icon name="logout" /> Sign out
                    </button>
                  </li>
                </ul>
              ) : (
                <Link href="/account" className="m-sub"><Icon name="user" /> Student sign-in / register</Link>
              )}
            </div>
          )}
        </nav>
      </Drawer>
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo light />
          <p className="footer-bio">
            Online and in-person English coaching for kids, teens and adults — with interactive games and custom
            materials. Based in Abidjan, teaching worldwide.
          </p>
          <div className="socials">
            {SOCIALS.map((s) => (
              <a key={s.name} className="social" href={s.href} target="_blank" rel="noreferrer" aria-label={s.name} title={s.name}>
                <img src={s.icon} alt="" loading="lazy" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h4>Explore</h4>
          <ul>
            <li><Link href="/games">Games Arcade</Link></li>
            <li><Link href="/resources">Teaching Resources</Link></li>
            <li><Link href="/about">About Us</Link></li>
          </ul>
        </div>
        <div>
          <h4>Lessons</h4>
          <ul>
            <li><Link href="/book">Book a Lesson</Link></li>
            <li><Link href="/book?tutor=Christensen">With Christensen</Link></li>
            <li><Link href="/book?tutor=Maria">With Maria</Link></li>
          </ul>
        </div>
        <div>
          <h4>Get in touch</h4>
          <ul>
            <li><a href={CONTACT.whatsapp} target="_blank" rel="noreferrer">WhatsApp {CONTACT.whatsappLabel}</a></li>
            <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li><Link href="/contact">Contact page</Link></li>
            <li><Link href="/admin">Teacher Studio</Link></li>
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} KOH Speakers · Christensen KOH</span>
        <span>Abidjan, Côte d’Ivoire · Online worldwide</span>
      </div>
    </footer>
  );
}

export default function Layout({ featured, children }: { featured: FeaturedGame | null; children: ReactNode }) {
  return (
    <QuickBookProvider>
      <Header featured={featured} />
      <main>{children}</main>
      <Footer />
    </QuickBookProvider>
  );
}
