'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Icon from '../Icon';

export interface DropdownMenuProps {
  /** Trigger content (text and/or icon). */
  label: ReactNode;
  /** Highlights the trigger, e.g. when the current route is inside this menu. */
  active?: boolean;
  align?: 'left' | 'right' | 'center';
  /** Open on hover (desktop pointers only) in addition to click. */
  hover?: boolean;
  triggerClassName?: string;
  panelClassName?: string;
  ariaLabel?: string;
  /** Panel content. A function receives `close` for custom actions. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

const OPEN_DELAY = 90;
const CLOSE_DELAY = 200;

/**
 * Accessible dropdown: click to toggle, optional hover-intent on desktop, closes on outside click,
 * Escape, or when a link/[data-close] element inside it is clicked.
 */
export default function DropdownMenu({
  label,
  active = false,
  align = 'left',
  hover = false,
  triggerClassName = '',
  panelClassName = '',
  ariaLabel,
  children,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const panelId = useId();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const canHover = () => hover && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  // When hover opened the menu just before a click, that click shouldn't immediately close it.
  const hoverOpenedAt = useRef(0);
  const schedule = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (next) hoverOpenedAt.current = Date.now();
      setOpen(next);
    }, delay);
  };

  return (
    <div
      ref={rootRef}
      className={`dropdown${open ? ' open' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && canHover() && schedule(true, OPEN_DELAY)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && canHover() && schedule(false, CLOSE_DELAY)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`dropdown-trigger${active ? ' active' : ''} ${triggerClassName}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel}
        onClick={() => {
          window.clearTimeout(timer.current);
          if (open && Date.now() - hoverOpenedAt.current < 600) return;
          hoverOpenedAt.current = 0;
          setOpen((o) => !o);
        }}
      >
        {label}
        <Icon name="chevronDown" className="icon dropdown-chevron" />
      </button>
      <div
        id={panelId}
        className={`dropdown-panel align-${align} ${panelClassName}`}
        onClick={(e) => {
          if ((e.target as Element).closest('a, [data-close]')) setOpen(false);
        }}
      >
        {typeof children === 'function' ? children(close) : children}
      </div>
    </div>
  );
}
