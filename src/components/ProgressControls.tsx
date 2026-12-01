'use client';

import { useEffect, useState, type RefObject } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { DropdownMenu } from './ui';
import { getBrowserClient } from '../lib/pocketbase-client';
import { useAuth } from '../lib/useAuth';
import type { ProgressRecord } from '../lib/types';

/**
 * Compact "Save Score / Mark Completed" control for the player's top bar (never over the game canvas).
 * Games can also report a score with: parent.postMessage({ type: 'koh:score', score: 42 }, '*').
 */
export default function ProgressControls({ itemId, frameRef }: { itemId: string; frameRef: RefObject<HTMLIFrameElement | null> }) {
  const { user, ready } = useAuth();
  const [record, setRecord] = useState<ProgressRecord | null>(null);
  const [score, setScore] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Load existing progress for this item.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const pb = getBrowserClient();
    pb.collection('student_progress')
      .getFirstListItem<ProgressRecord>(pb.filter('user = {:u} && content_item = {:c}', { u: user.id, c: itemId }))
      .then((r) => {
        if (cancelled) return;
        setRecord(r);
        setScore(String(r.score ?? ''));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, itemId]);

  // Accept scores posted by the game running in our iframe (and only from it).
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frameRef.current?.contentWindow) return;
      const d = e.data as { type?: unknown; score?: unknown } | null;
      if (d && d.type === 'koh:score' && typeof d.score === 'number' && Number.isFinite(d.score)) setScore(String(Math.round(d.score)));
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [frameRef]);

  if (!ready) return null;
  if (!user) {
    return (
      <Link href={`/account?next=${encodeURIComponent(`/player/${itemId}`)}`} className="pbtn" title="Sign in to save your progress">
        <Icon name="trophy" /> <span className="pbtn-label">Save progress</span>
      </Link>
    );
  }

  async function save(patch: { score?: number; completed?: boolean }) {
    if (!user || busy) return;
    const pb = getBrowserClient();
    setBusy(true);
    setStatus(null);
    try {
      const saved = record
        ? await pb.collection('student_progress').update<ProgressRecord>(record.id, patch)
        : await pb.collection('student_progress').create<ProgressRecord>({ user: user.id, content_item: itemId, score: 0, completed: false, ...patch });
      setRecord(saved);
      setStatus({ ok: true, text: patch.completed ? 'Marked as completed!' : 'Score saved!' });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof Error ? err.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  }

  const parsed = Number(score);
  const validScore = score.trim() !== '' && Number.isFinite(parsed) && parsed >= 0;

  return (
    <DropdownMenu
      label={
        <>
          <Icon name={record?.completed ? 'checkCircle' : 'trophy'} /> <span className="pbtn-label">{record?.completed ? 'Completed' : 'Progress'}</span>
        </>
      }
      align="right"
      triggerClassName="pbtn"
      panelClassName="menu-panel narrow progress-panel"
      ariaLabel="Save your progress"
    >
      <div className="form" style={{ gap: 12, padding: 4 }}>
        <div className="field">
          <label htmlFor="progress-score">Score</label>
          <div className="input-row">
            <input id="progress-score" type="number" min={0} step={1} inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value)} />
            {/* aria-disabled, not disabled: disabling the focused button would blur it and close the menu. */}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              aria-disabled={busy || !validScore}
              style={busy || !validScore ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
              onClick={() => validScore && save({ score: Math.round(parsed) })}
            >
              Save Score
            </button>
          </div>
        </div>
        <button
          type="button"
          className={`btn btn-sm btn-block ${record?.completed ? 'btn-secondary' : 'btn-primary'}`}
          aria-disabled={busy}
          onClick={() => save({ completed: !record?.completed, ...(validScore ? { score: Math.round(parsed) } : {}) })}
        >
          <Icon name="check" /> {record?.completed ? 'Mark as not completed' : 'Mark Completed'}
        </button>
        {status && <p className={`alert ${status.ok ? 'alert-success' : 'alert-error'}`} role="status">{status.text}</p>}
        <Link href="/dashboard" className="hint center">View my dashboard →</Link>
      </div>
    </DropdownMenu>
  );
}
