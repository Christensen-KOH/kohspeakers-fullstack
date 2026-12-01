import { Link } from 'react-router-dom';
import Icon, { type IconName } from './Icon';
import { RESOURCE_TYPE_LABELS, type ContentItem, type ResourceType } from '../lib/types';
import { actionFor, ActionButton, previewFor, type MediaPreview } from './Inspector';

export const TYPE_ICON: Record<ResourceType, IconName> = {
  html: 'gamepad',
  bundle: 'folder',
  zip: 'archive',
  pdf: 'file',
  audio: 'headphones',
  video: 'video',
  link: 'link',
};

/** Stable gradient per item so fallback covers don't change between renders. */
export function gradientFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return `g${h % 6}`;
}

export function Cover({ src, seed, icon, children }: { src?: string | null; seed: string; icon: IconName; children?: React.ReactNode }) {
  return (
    <div className="cover">
      {src ? (
        <img src={src} alt="" loading="lazy" />
      ) : (
        <div className={`cover-fallback ${gradientFor(seed)}`}>
          <Icon name={icon} />
        </div>
      )}
      {children}
    </div>
  );
}


function RepoLink({ url, className = 'repo-link' }: { url: string; className?: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={className} aria-label="View source on GitHub" title="View source on GitHub">
      <Icon name="github" />
    </a>
  );
}

function InfoButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-secondary btn-sm btn-info" onClick={onClick} aria-label={`Info and preview: ${title}`}>
      <Icon name="info" /> Info
    </button>
  );
}

export function GameCard({ to, title, description, level, cover, seed, repoUrl, onInfo }: {
  to: string;
  title: string;
  description?: string | null;
  level?: string;
  cover?: string | null;
  seed: string;
  repoUrl?: string | null;
  onInfo?: () => void;
}) {
  return (
    <div className="card-wrap">
      <Link to={to} className="card card-hover content-card">
        <Cover src={cover} seed={seed} icon="gamepad">
          <div className="cover-badges">
            <span className="badge"><Icon name="gamepad" /> Game</span>
            {level && <span className="badge">{level}</span>}
          </div>
          <div className="play-overlay">
            <span className="play-btn"><Icon name="play" filled /></span>
          </div>
        </Cover>
        <div className="card-body">
          <h3>{title}</h3>
          {description && <p>{description}</p>}
          <div className="card-foot">
            <span className="btn btn-primary btn-sm">
              <Icon name="play" filled /> Play now
            </span>
          </div>
        </div>
      </Link>
      {/* Siblings of the card link (interactive elements can't nest inside a link), positioned in the card footer */}
      {(onInfo || repoUrl) && (
        <div className="card-float">
          {repoUrl && <RepoLink url={repoUrl} />}
          {onInfo && <InfoButton title={title} onClick={onInfo} />}
        </div>
      )}
    </div>
  );
}

export function ResourceCard({ item, onInfo, onPreview }: { item: ContentItem; onInfo?: () => void; onPreview?: (p: MediaPreview) => void }) {
  const type = item.resource_type;
  const action = actionFor(item);
  const preview = onPreview ? previewFor(item) : null;

  return (
    <article className="card card-hover content-card">
      {item.cover_url && <Cover src={item.cover_url} seed={item.id} icon={TYPE_ICON[type]} />}
      <div className="card-body">
        <div className="type-row">
          <span className={`type-icon t-${type}`}>
            <Icon name={TYPE_ICON[type]} />
          </span>
          <div>
            <span className={`badge ${type === 'zip' ? 'badge-accent' : 'badge-primary'}`}>{RESOURCE_TYPE_LABELS[type]}</span>{' '}
            <span className="badge">{item.level}</span>
          </div>
        </div>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
        <div className="card-foot">
          <ActionButton action={action} className="btn btn-primary btn-sm" />
          <div className="card-actions">
            {preview && (
              <button type="button" className="icon-btn" onClick={() => onPreview?.(preview)} aria-label={`Preview ${item.title}`} title="Preview">
                <Icon name="eye" />
              </button>
            )}
            {item.repo_url && <RepoLink url={item.repo_url} />}
            {onInfo && <InfoButton title={item.title} onClick={onInfo} />}
          </div>
        </div>
      </div>
    </article>
  );
}

/** Picks the right card for any Supabase content item. */
export default function ContentCard({ item, onInfo }: { item: ContentItem; onInfo?: () => void }) {
  if (item.section === 'games') {
    return (
      <GameCard
        to={`/games/${item.id}`}
        title={item.title}
        description={item.description}
        level={item.level}
        cover={item.cover_url}
        seed={item.id}
        repoUrl={item.repo_url}
        onInfo={onInfo}
      />
    );
  }
  return <ResourceCard item={item} onInfo={onInfo} />;
}
