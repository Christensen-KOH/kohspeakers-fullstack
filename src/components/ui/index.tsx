'use client';

import { useState, type ReactNode } from 'react';
import Icon, { type IconName } from '../Icon';

export { default as Modal } from './Modal';
export { default as Drawer } from './Drawer';
export { default as DropdownMenu } from './DropdownMenu';

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="content-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div className="card content-card" key={i}>
          <div className="skeleton sk-cover" />
          <div className="card-body">
            <div className="skeleton sk-line w40" />
            <div className="skeleton sk-line h20 w60" />
            <div className="skeleton sk-line" />
            <div className="skeleton sk-line w60" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} />
      </span>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function FaqAccordion({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq">
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className={`card faq-item${isOpen ? ' open' : ''}`}>
            <button
              type="button"
              className="faq-q"
              aria-expanded={isOpen}
              aria-controls={`faq-${i}`}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              {q}
              <Icon name="plus" />
            </button>
            <div className="faq-a" id={`faq-${i}`} role="region">
              <div>
                <p>{a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PageBanner({
  eyebrow,
  title,
  children,
  dark = false,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  dark?: boolean;
}) {
  return (
    <section className={`page-banner${dark ? ' dark' : ''}`}>
      {dark && <span className="banner-deco" aria-hidden="true" />}
      <div className="container">
        <span className="eyebrow">
          <span className="eyebrow-dot" />
          {eyebrow}
        </span>
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}
