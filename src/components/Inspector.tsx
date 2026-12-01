'use client';

import Link from 'next/link';
import Icon, { type IconName } from './Icon';
import { gradientFor, TYPE_ICON } from './ContentCard';
import { Drawer, Modal } from './ui';
import { useQuickBook } from './QuickBook';
import { itemUrl, playerRoute, RESOURCE_TYPE_LABELS, type ContentItem } from '../lib/types';

/* ───────────── Catalog entry model (shared by games & resources) ───────────── */

export interface EntryAction {
  label: string;
  icon: IconName;
  /** In-site route (player). */
  to?: string;
  /** External file or link. */
  href?: string;
  download?: boolean;
}

export interface CatalogEntry {
  key: string;
  title: string;
  description: string | null;
  level: string;
  format: string;
  formatIcon: IconName;
  cover: string | null;
  repoUrl: string | null;
  action: EntryAction;
  preview: MediaPreview | null;
}

export interface MediaPreview {
  kind: 'pdf' | 'video' | 'audio' | 'youtube';
  src: string;
  title: string;
}

const YOUTUBE = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;

/** What can be previewed inline before opening/downloading. */
export function previewFor(item: ContentItem): MediaPreview | null {
  const url = item.file_url || item.external_url;
  if (!url) return null;
  const title = item.title;
  if (item.resource_type === 'pdf' && (item.file_url || /\.pdf(\?|#|$)/i.test(url))) return { kind: 'pdf', src: url, title };
  if (item.resource_type === 'audio') return { kind: 'audio', src: url, title };
  if (item.resource_type === 'video') {
    const yt = url.match(YOUTUBE);
    if (yt) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt[1]}`, title };
    if (item.file_url || /\.(mp4|webm|ogv|mov)(\?|$)/i.test(url)) return { kind: 'video', src: url, title };
  }
  return null;
}

export function actionFor(item: ContentItem): EntryAction {
  const route = playerRoute(item);
  if (route) return { label: item.section === 'games' ? 'Play now' : 'Launch', icon: 'play', to: route };
  const type = item.resource_type;
  if (type === 'zip') return { label: 'Download ZIP', icon: 'download', href: itemUrl(item), download: true };
  if (type === 'link') return { label: 'Open link', icon: 'external', href: itemUrl(item) };
  if (!item.file_url) return { label: type === 'video' ? 'Watch' : 'Open', icon: 'external', href: itemUrl(item) };
  return { label: 'Download', icon: 'download', href: itemUrl(item), download: true };
}

export function entryFromItem(item: ContentItem): CatalogEntry {
  const isGame = item.section === 'games';
  return {
    key: item.id,
    title: item.title,
    description: item.description,
    level: item.level,
    format: isGame ? 'Game' : RESOURCE_TYPE_LABELS[item.resource_type],
    formatIcon: isGame ? 'gamepad' : TYPE_ICON[item.resource_type],
    cover: item.cover_url,
    repoUrl: item.repo_url,
    action: actionFor(item),
    preview: previewFor(item),
  };
}

export function ActionButton({ action, className = 'btn btn-primary' }: { action: EntryAction; className?: string }) {
  const icon = <Icon name={action.icon} filled={action.icon === 'play'} />;
  if (action.to)
    return (
      <Link href={action.to} className={className}>
        {icon} {action.label}
      </Link>
    );
  return (
    <a href={action.href} target="_blank" rel="noreferrer" className={className} download={action.download ? '' : undefined}>
      {icon} {action.label}
    </a>
  );
}

/* ───────────── Quick-inspect drawer ───────────── */

export function InspectDrawer({
  entry,
  open,
  onClose,
  onPreview,
}: {
  entry: CatalogEntry | null;
  open: boolean;
  onClose: () => void;
  onPreview: (p: MediaPreview) => void;
}) {
  const { openQuickBook } = useQuickBook();
  if (!entry) return null;
  const repoName = entry.repoUrl?.replace(/^https?:\/\/(www\.)?github\.com\//, '').replace(/\/$/, '');

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={entry.title}
      subtitle={`${entry.format} · ${entry.level}`}
      footer={
        <div className="inspect-actions">
          <ActionButton action={entry.action} className="btn btn-primary btn-block" />
          {entry.preview && (
            <button type="button" className="btn btn-secondary btn-block" onClick={() => onPreview(entry.preview!)}>
              <Icon name="eye" /> Preview
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => {
              onClose();
              openQuickBook({ goal: `I'd like a lesson on the topic of “${entry.title}”.` });
            }}
          >
            <Icon name="calendar" /> Book a Lesson on This Topic
          </button>
        </div>
      }
    >
      <div className="inspect-cover">
        {entry.cover ? (
          <img src={entry.cover} alt="" />
        ) : (
          <div className={`cover-fallback ${gradientFor(entry.key)}`}>
            <Icon name={entry.formatIcon} />
          </div>
        )}
      </div>
      <div className="inspect-badges">
        <span className="badge badge-primary">
          <Icon name={entry.formatIcon} /> {entry.format}
        </span>
        <span className="badge">{entry.level}</span>
        {entry.repoUrl && (
          <span className="badge">
            <Icon name="github" /> Open source
          </span>
        )}
      </div>
      <p className="inspect-desc">{entry.description || 'No description yet — open it to explore.'}</p>
      <dl className="meta-list">
        <div><dt>Format</dt><dd>{entry.format}</dd></div>
        <div><dt>Target level</dt><dd>{entry.level}</dd></div>
        {entry.repoUrl && (
          <div>
            <dt>Source</dt>
            <dd>
              <a href={entry.repoUrl} target="_blank" rel="noreferrer" className="repo-badge">
                <Icon name="github" /> {repoName}
              </a>
            </dd>
          </div>
        )}
      </dl>
    </Drawer>
  );
}

/* ───────────── Media preview modal ───────────── */

export function PreviewModal({ preview, open, onClose }: { preview: MediaPreview | null; open: boolean; onClose: () => void }) {
  if (!preview) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      size={preview.kind === 'audio' ? 'md' : 'xl'}
      className="media-modal"
      title={preview.title}
      subtitle="Preview"
      footer={
        <a href={preview.kind === 'youtube' ? preview.src.replace('youtube-nocookie.com/embed/', 'youtube.com/watch?v=') : preview.src} target="_blank" rel="noreferrer" className="btn btn-primary" download={preview.kind === 'youtube' ? undefined : ''}>
          <Icon name={preview.kind === 'youtube' ? 'external' : 'download'} /> {preview.kind === 'youtube' ? 'Open on YouTube' : 'Download'}
        </a>
      }
    >
      {preview.kind === 'pdf' && <iframe src={preview.src} title={preview.title} />}
      {preview.kind === 'youtube' && <iframe src={preview.src} title={preview.title} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />}
      {preview.kind === 'video' && <video src={preview.src} controls autoPlay playsInline />}
      {preview.kind === 'audio' && <audio src={preview.src} controls autoPlay />}
    </Modal>
  );
}
