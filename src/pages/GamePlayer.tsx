import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import staticGames from 'virtual:static-games';
import Icon from '../components/Icon';
import { EmptyState } from '../components/ui';
import { supabase } from '../lib/supabase';
import { fetchHtmlWithBase, STORAGE_SHIM } from '../lib/bundleUploader';
import { isTrustedSource } from '../lib/trust';
import { isPlayable, type ContentItem, type Section } from '../lib/types';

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

export default function GamePlayer({ section = 'games' }: { section?: Section }) {
  const { gameId = '' } = useParams();
  const [source, setSource] = useState<Source | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const back = section === 'games' ? { to: '/games', label: 'Back to Arcade' } : { to: '/resources', label: 'Back to Resources' };

  useEffect(() => {
    let cancelled = false;
    setSource(null);
    setError(null);
    async function load() {
      if (section === 'games' && gameId.startsWith('local-')) {
        const g = staticGames.find((s) => s.slug === gameId.slice(6));
        if (g) setSource({ kind: 'src', url: g.url, title: g.title, repoUrl: null });
        else setError('Game not found.');
        return;
      }
      const { data, error } = await supabase
        .from('content_items')
        .select('*')
        .eq('id', gameId)
        .eq('section', section)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setError('Not found.');
        return;
      }
      const item = data as ContentItem;
      try {
        if (isPlayable(item) && item.file_url) {
          const trusted = item.resource_type === 'bundle' && isTrustedSource(item.repo_url);
          const sandbox = item.resource_type !== 'bundle' ? SANDBOX_SINGLE : trusted ? SANDBOX_TRUSTED : SANDBOX_UNTRUSTED;
          // Every frame without allow-same-origin gets the storage shim.
          const html = await fetchHtmlWithBase(item.file_url, sandbox === SANDBOX_TRUSTED ? '' : STORAGE_SHIM);
          if (!cancelled)
            setSource({
              kind: 'srcdoc',
              html,
              sandbox,
              title: item.title,
              repoUrl: item.repo_url,
            });
        } else {
          setSource({ kind: 'src', url: item.file_url || item.external_url || '', title: item.title, repoUrl: item.repo_url });
        }
      } catch {
        if (!cancelled) setError('This activity could not be loaded.');
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [gameId, section]);

  useEffect(() => {
    if (source) document.title = `${source.title} | KOH Speakers`;
  }, [source]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else playerRef.current?.requestFullscreen?.().catch(() => {});
  }

  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

  return (
    <div className="player" ref={playerRef}>
      <div className="player-bar">
        <Link to={back.to} className="pbtn">
          <Icon name="arrowLeft" /> <span className="pbtn-label">{back.label}</span>
        </Link>
        <span className="player-title">{source?.title ?? ''}</span>
        <div className="player-actions">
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
            <Link to={back.to} className="btn btn-primary">{back.label}</Link>
          </EmptyState>
        ) : !source ? (
          <div className="player-loading">
            <span className="spinner" />
            Loading…
          </div>
        ) : source.kind === 'srcdoc' ? (
          <iframe
            key={runId}
            title={source.title}
            srcDoc={source.html}
            sandbox={source.sandbox}
            allow="fullscreen; autoplay; microphone; gamepad"
            allowFullScreen
          />
        ) : (
          <iframe key={runId} title={source.title} src={source.url} allow="fullscreen; autoplay; microphone; gamepad" allowFullScreen />
        )}
      </div>
    </div>
  );
}
