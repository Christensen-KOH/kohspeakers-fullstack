'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from '../components/Icon';
import ProgressControls from '../components/ProgressControls';
import { EmptyState } from '../components/ui';
import { fetchHtmlWithBase, STORAGE_SHIM } from '../lib/bundleUploader';
import { isTrustedSource } from '../lib/trust';
import { isPlayable, type ContentItem, type Section } from '../lib/types';

/** What the server page resolved for /player/[id]. */
export type PlayerInput =
  | { kind: 'static'; title: string; url: string }
  | { kind: 'item'; item: ContentItem; locked: boolean }
  | { kind: 'error'; message: string; section: Section };

type Source =
  | { kind: 'src'; url: string; title: string; repoUrl: string | null }
  | { kind: 'srcdoc'; html: string; sandbox: string; title: string; repoUrl: string | null };

/** Single uploaded .html files: scripts run in an opaque origin (no access to the site's storage). */
const SANDBOX_SINGLE = 'allow-scripts allow-pointer-lock allow-popups allow-forms allow-modals';
/**
 * Trusted bundles (local Folder/ZIP uploads, or GitHub repos owned by a trusted account):
 * allow-same-origin so games can save progress in localStorage/IndexedDB.
 * This lets their scripts act with the site's origin, which is why it's limited to trusted sources.
 */
const SANDBOX_TRUSTED = 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-pointer-lock';
/** Third-party GitHub bundles: opaque origin, plus an in-memory storage shim so they don't crash. */
const SANDBOX_UNTRUSTED = 'allow-scripts allow-forms allow-popups allow-modals allow-pointer-lock';

export default function GamePlayer({ input }: { input: PlayerInput }) {
  const section: Section = input.kind === 'item' ? input.item.section : input.kind === 'error' ? input.section : 'games';
  const [source, setSource] = useState<Source | null>(null);
  const [error, setError] = useState<string | null>(input.kind === 'error' ? input.message : null);
  const [runId, setRunId] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const back = section === 'games' ? { to: '/games', label: 'Back to Arcade' } : { to: '/resources', label: 'Back to Resources' };
  const item = input.kind === 'item' ? input.item : null;
  const locked = input.kind === 'item' && input.locked;

  useEffect(() => {
    let cancelled = false;
    setSource(null);
    async function load() {
      if (input.kind === 'error') return;
      if (input.kind === 'static') {
        setSource({ kind: 'src', url: input.url, title: input.title, repoUrl: null });
        return;
      }
      if (input.locked) return;
      const it = input.item;
      try {
        if (isPlayable(it) && it.file_url) {
          const trusted = it.resource_type === 'bundle' && isTrustedSource(it.repo_url);
          const sandbox = it.resource_type !== 'bundle' ? SANDBOX_SINGLE : trusted ? SANDBOX_TRUSTED : SANDBOX_UNTRUSTED;
          // Every frame without allow-same-origin gets the storage shim.
          const html = await fetchHtmlWithBase(it.file_url, sandbox === SANDBOX_TRUSTED ? '' : STORAGE_SHIM);
          if (!cancelled) setSource({ kind: 'srcdoc', html, sandbox, title: it.title, repoUrl: it.repo_url });
        } else {
          setSource({ kind: 'src', url: it.file_url || it.external_url || '', title: it.title, repoUrl: it.repo_url });
        }
      } catch {
        if (!cancelled) setError('This activity could not be loaded.');
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [input]);

  useEffect(() => {
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else playerRef.current?.requestFullscreen?.().catch(() => {});
  }

  const title = source?.title ?? item?.title ?? (input.kind === 'static' ? input.title : '');

  return (
    <div className="player" ref={playerRef}>
      <div className="player-bar">
        <Link href={back.to} className="pbtn">
          <Icon name="arrowLeft" /> <span className="pbtn-label">{back.label}</span>
        </Link>
        <span className="player-title">{title}</span>
        <div className="player-actions">
          {item && !locked && !error && <ProgressControls itemId={item.id} frameRef={frameRef} />}
          <button type="button" className="pbtn" onClick={() => setRunId((n) => n + 1)} disabled={!source} aria-label="Restart">
            <Icon name="refresh" /> <span className="pbtn-label">Restart</span>
          </button>
          {canFullscreen && (
            <button type="button" className="pbtn" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
              <Icon name={isFullscreen ? 'minimize' : 'maximize'} /> <span className="pbtn-label">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          )}
          {source?.repoUrl && (
            <a href={source.repoUrl} target="_blank" rel="noreferrer" className="pbtn" aria-label="View source on GitHub" title="View source on GitHub">
              <Icon name="github" />
            </a>
          )}
          {source?.kind === 'src' && (
            <a href={source.url} target="_blank" rel="noreferrer" className="pbtn" aria-label="Open in a new tab" title="Open in a new tab">
              <Icon name="external" />
            </a>
          )}
        </div>
      </div>
      <div className="player-stage">
        {error ? (
          <EmptyState icon="gamepad" title={error}>
            <Link href={back.to} className="btn btn-primary">{back.label}</Link>
          </EmptyState>
        ) : locked && item ? (
          <EmptyState icon="lock" title="This is a premium module">
            <p>
              Unlock “{item.title}”{item.price_rub ? ` for ${item.price_rub.toLocaleString('ru-RU')} ₽` : ''} to play it and save your progress.
            </p>
            <Link href="/account" className="btn btn-primary">Sign in to your account</Link>
          </EmptyState>
        ) : !source ? (
          <div className="player-loading">
            <span className="spinner" />
            Loading…
          </div>
        ) : source.kind === 'srcdoc' ? (
          <iframe
            key={runId}
            ref={frameRef}
            title={source.title}
            srcDoc={source.html}
            sandbox={source.sandbox}
            allow="fullscreen; autoplay; microphone; gamepad"
            allowFullScreen
          />
        ) : (
          <iframe key={runId} ref={frameRef} title={source.title} src={source.url} allow="fullscreen; autoplay; microphone; gamepad" allowFullScreen />
        )}
      </div>
    </div>
  );
}
