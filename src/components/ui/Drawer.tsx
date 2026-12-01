'use client';

import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';
import { useOverlay, usePresence } from './overlay';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Sticky footer (e.g. primary actions). */
  footer?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}

/**
 * Right-hand slide-over panel: 460px wide on desktop, full width on phones.
 * Sticky header + optional sticky footer around a scrollable body.
 */
export default function Drawer({ open, onClose, title, subtitle, footer, children, id, className = '' }: DrawerProps) {
  const { mounted, shown } = usePresence(open, 300);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, panelRef, onClose);

  if (!mounted) return null;

  return createPortal(
    <div className={`overlay drawer-overlay${shown ? ' is-open' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside
        ref={panelRef}
        id={id}
        className={`side-drawer ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="overlay-head">
          <div className="overlay-title">
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn overlay-close" aria-label="Close" onClick={onClose}>
            <Icon name="x" />
          </button>
        </header>
        <div className="overlay-body">{children}</div>
        {footer && <footer className="overlay-foot">{footer}</footer>}
      </aside>
    </div>,
    document.body,
  );
}
