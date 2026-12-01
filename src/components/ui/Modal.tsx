'use client';

import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../Icon';
import { useOverlay, usePresence } from './overlay';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Optional line under the title. */
  subtitle?: ReactNode;
  size?: ModalSize;
  footer?: ReactNode;
  children: ReactNode;
  /** Extra class on the panel (e.g. for media modals). */
  className?: string;
}

/** Centered dialog with a blurred backdrop. Escape and backdrop clicks close it. */
export default function Modal({ open, onClose, title, subtitle, size = 'md', footer, children, className = '' }: ModalProps) {
  const { mounted, shown } = usePresence(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, panelRef, onClose);

  if (!mounted) return null;

  return createPortal(
    <div className={`overlay modal-overlay${shown ? ' is-open' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className={`modal modal-${size} ${className}`}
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
      </div>
    </div>,
    document.body,
  );
}
