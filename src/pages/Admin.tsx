import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon, { type IconName } from '../components/Icon';
import Logo from '../components/Logo';
import PublishForm from '../components/PublishForm';
import { Drawer, Modal } from '../components/ui';
import { useAuth } from '../lib/useAuth';
import { MATERIALS_BUCKET, supabase, supabaseConfigured } from '../lib/supabase';
import { deleteBundleFolder } from '../lib/bundleUploader';
import {
  LEVELS,
  RESOURCE_TYPE_LABELS,
  isPlayable,
  itemUrl,
  playerRoute,
  type Booking,
  type BookingStatus,
  type ContentItem,
  type Section,
} from '../lib/types';

/* ─────────────────────────── Sign in ─────────────────────────── */

function SignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get('email') ?? ''),
      password: String(f.get('password') ?? ''),
    });
    setBusy(false);
    if (error) setError(error.message);
  }

  return (
    <div className="container auth-wrap">
      <div className="card auth-card">
        <Logo />
        <h1>Teacher Studio</h1>
        <p>Sign in to publish games &amp; resources and manage lesson bookings.</p>
        <form className="form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="admin-email">Email</label>
            <input id="admin-email" name="email" type="email" autoComplete="username" required />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <Link to="/" className="hint center">← Back to the website</Link>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────── Confirm dialog ─────────────────────────── */

function ConfirmDelete({
  open,
  onClose,
  title,
  children,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="sm"
      title={title}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy} data-autofocus>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger btn-danger-solid"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
            }}
          >
            <Icon name="trash" /> {busy ? 'Deleting…' : 'Delete permanently'}
          </button>
        </>
      }
    >
      {children}
    </Modal>
  );
}

/* ─────────────────────────── Edit item ─────────────────────────── */

function EditItemModal({
  item,
  open,
  onClose,
  onSaved,
}: {
  item: ContentItem | null;
  open: boolean;
  onClose: () => void;
  onSaved: (updated: ContentItem) => void;
}) {
  const [section, setSection] = useState<Section>(item?.section ?? 'resources');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!item) return null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!item) return;
    const f = new FormData(e.currentTarget);
    const patch = {
      title: String(f.get('title') ?? '').trim(),
      description: String(f.get('description') ?? '').trim() || null,
      level: String(f.get('level') ?? item.level),
      section,
      published: f.get('published') === 'on',
    };
    setBusy(true);
    setError(null);
    const { error } = await supabase.from('content_items').update(patch).eq('id', item.id);
    setBusy(false);
    if (error) setError(error.message);
    else onSaved({ ...item, ...patch });
  }

  const playable = isPlayable(item) || item.resource_type === 'link';

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="md"
      title="Edit item"
      subtitle={`${RESOURCE_TYPE_LABELS[item.resource_type]} · files stay as uploaded`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="edit-item-form" className="btn btn-primary" disabled={busy}>
            <Icon name="check" /> {busy ? 'Saving…' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="edit-item-form" className="form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="edit-title">Title</label>
          <input id="edit-title" name="title" defaultValue={item.title} required data-autofocus />
        </div>
        <div className="field">
          <label htmlFor="edit-desc">Description</label>
          <textarea id="edit-desc" name="description" rows={4} defaultValue={item.description ?? ''} />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="edit-level">Level</label>
            <select id="edit-level" name="level" defaultValue={item.level}>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Tab</span>
            <div className="tabs" role="radiogroup" aria-label="Tab">
              {(['games', 'resources'] as const).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={section === s} className={`tab${section === s ? ' active' : ''}`} onClick={() => setSection(s)}>
                  {s === 'games' ? 'Games' : 'Resources'}
                </button>
              ))}
            </div>
          </div>
        </div>
        {section === 'games' && !playable && (
          <p className="tip"><Icon name="info" /> This file type can’t run in the game player. It will show in Games, but players will see an error. Resources is a better fit.</p>
        )}
        <label className="switch-row">
          <span>
            <strong>Published</strong>
            <small>Visible to everyone on the website</small>
          </span>
          <span className="switch">
            <input type="checkbox" name="published" defaultChecked={item.published} />
            <span />
          </span>
        </label>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}

/* ─────────────────────────── Library ─────────────────────────── */

function ContentTable({
  items,
  setItems,
  onError,
}: {
  items: ContentItem[];
  setItems: React.Dispatch<React.SetStateAction<ContentItem[]>>;
  onError: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | Section>('all');
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState<ContentItem | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function togglePublished(item: ContentItem) {
    const { error } = await supabase.from('content_items').update({ published: !item.published }).eq('id', item.id);
    if (error) onError(error.message);
    else setItems((all) => all.map((i) => (i.id === item.id ? { ...i, published: !i.published } : i)));
  }

  async function remove(item: ContentItem) {
    try {
      if (item.bundle_prefix) await deleteBundleFolder(item.bundle_prefix);
    } catch (err) {
      onError(`Could not delete the project files: ${err instanceof Error ? err.message : 'unknown error'}`);
      setDeleteOpen(false);
      return;
    }
    const paths = [item.file_path, item.cover_path].filter((p): p is string => Boolean(p));
    if (paths.length) await supabase.storage.from(MATERIALS_BUCKET).remove(paths);
    const { error } = await supabase.from('content_items').delete().eq('id', item.id);
    setDeleteOpen(false);
    if (error) onError(error.message);
    else setItems((all) => all.filter((i) => i.id !== item.id));
  }

  const shown = filter === 'all' ? items : items.filter((i) => i.section === filter);
  const storageNote = (item: ContentItem) => {
    if (item.bundle_prefix) return 'The whole uploaded project folder will be removed from storage.';
    if (item.file_path && item.cover_path) return 'The uploaded file and its cover image will be removed from storage.';
    if (item.file_path) return 'The uploaded file will be removed from storage.';
    if (item.cover_path) return 'Its cover image will be removed from storage.';
    return 'This item links to an external page, so no stored files are affected.';
  };

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="panel-head">
        <h2>Library ({items.length})</h2>
        <div className="tabs" role="tablist" aria-label="Filter by tab">
          {(['all', 'games', 'resources'] as const).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} className={`tab${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'games' ? 'Games' : 'Resources'}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="empty-row">Nothing here yet — publish your first item.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Tab</th>
                <th>Type</th>
                <th>Level</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((item) => (
                <tr key={item.id}>
                  <td className="title-cell">
                    <a href={playerRoute(item) ?? itemUrl(item)} target="_blank" rel="noreferrer">{item.title}</a>
                    {item.repo_url && (
                      <a href={item.repo_url} target="_blank" rel="noreferrer" className="repo-inline" aria-label="GitHub source">
                        <Icon name="github" />
                      </a>
                    )}
                  </td>
                  <td className="capitalize">{item.section}</td>
                  <td>{RESOURCE_TYPE_LABELS[item.resource_type]}</td>
                  <td>{item.level}</td>
                  <td>
                    <span className={`badge ${item.published ? 'badge-success' : 'badge-hidden'}`}>
                      {item.published ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditing(item);
                          setEditOpen(true);
                        }}
                        aria-label={`Edit ${item.title}`}
                      >
                        <Icon name="edit" /> Edit
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => togglePublished(item)}>
                        <Icon name={item.published ? 'eyeOff' : 'eye'} /> {item.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          setDeleting(item);
                          setDeleteOpen(true);
                        }}
                        aria-label={`Delete ${item.title}`}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EditItemModal
        key={editing?.id}
        item={editing}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setItems((all) => all.map((i) => (i.id === updated.id ? updated : i)));
          setEditOpen(false);
        }}
      />
      {deleting && (
        <ConfirmDelete key={deleting.id} open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete this item?" onConfirm={() => remove(deleting)}>
          <p>
            <strong style={{ color: 'var(--ink)' }}>“{deleting.title}”</strong> will be removed from the{' '}
            {deleting.section === 'games' ? 'Games Arcade' : 'Resource Library'}.
          </p>
          <p className="danger-note"><Icon name="trash" /> {storageNote(deleting)} This can’t be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}

/* ─────────────────────────── Bookings ─────────────────────────── */

const STATUSES: BookingStatus[] = ['new', 'contacted', 'scheduled'];

function BookingDrawer({
  booking,
  open,
  onClose,
  onStatus,
  onDelete,
}: {
  booking: Booking | null;
  open: boolean;
  onClose: () => void;
  onStatus: (b: Booking, s: BookingStatus) => void;
  onDelete: (b: Booking) => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!booking) return null;

  async function copyEmail() {
    if (!booking) return;
    try {
      await navigator.clipboard.writeText(booking.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked — the address is still selectable */
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={booking.name}
      subtitle={`Received ${new Date(booking.created_at).toLocaleString()}`}
      footer={
        <>
          <button type="button" className="btn btn-danger" onClick={() => onDelete(booking)}>
            <Icon name="trash" /> Delete
          </button>
          <a href={`mailto:${booking.email}?subject=${encodeURIComponent('Your KOH Speakers lesson')}`} className="btn btn-primary">
            <Icon name="mail" /> Reply by email
          </a>
        </>
      }
    >
      <div className="field-label">Email</div>
      <div className="copy-row" style={{ marginTop: 6 }}>
        <a href={`mailto:${booking.email}`}>{booking.email}</a>
        <button type="button" className="btn btn-secondary btn-sm" onClick={copyEmail} aria-live="polite">
          <Icon name={copied ? 'check' : 'copy'} /> {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <dl className="meta-list">
        <div><dt>Mentor</dt><dd>{booking.tutor}</dd></div>
        <div><dt>Requested time</dt><dd>{booking.lesson_time ? new Date(booking.lesson_time).toLocaleString() : 'Flexible'}</dd></div>
        <div><dt>English level</dt><dd className="capitalize">{booking.level ?? '—'}</dd></div>
      </dl>

      <div className="inspect-section">
        <span className="field-label">Learning goal</span>
        <p className="goal-box">{booking.goal || 'No goal given.'}</p>
      </div>

      <div className="inspect-section">
        <span className="field-label">Status</span>
        <div className="status-buttons" role="radiogroup" aria-label="Booking status">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={booking.status === s}
              className={`pill capitalize s-${s}${booking.status === s ? ' active' : ''}`}
              onClick={() => onStatus(booking, s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </Drawer>
  );
}

function BookingsTable({
  bookings,
  setBookings,
  onRefresh,
  onError,
}: {
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  onRefresh: () => void;
  onError: (msg: string) => void;
}) {
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [deleting, setDeleting] = useState<Booking | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const inspected = bookings.find((b) => b.id === inspectId) ?? null;

  async function setStatus(b: Booking, status: BookingStatus) {
    const { error } = await supabase.from('bookings').update({ status }).eq('id', b.id);
    if (error) onError(error.message);
    else setBookings((all) => all.map((x) => (x.id === b.id ? { ...x, status } : x)));
  }

  async function remove(b: Booking) {
    const { error } = await supabase.from('bookings').delete().eq('id', b.id);
    setDeleteOpen(false);
    if (error) {
      onError(error.message);
      return;
    }
    setInspectOpen(false);
    setBookings((all) => all.filter((x) => x.id !== b.id));
  }

  const askDelete = (b: Booking) => {
    setDeleting(b);
    setDeleteOpen(true);
  };
  const openRow = (b: Booking) => {
    setInspectId(b.id);
    setInspectOpen(true);
  };

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="panel-head">
        <h2>Lesson Bookings ({bookings.length})</h2>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
          <Icon name="refresh" /> Refresh
        </button>
      </div>
      {bookings.length === 0 ? (
        <p className="empty-row">No lesson requests yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Student</th>
                <th>Mentor</th>
                <th>Requested time</th>
                <th>Level</th>
                <th>Goal</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr
                  key={b.id}
                  className="clickable-row"
                  onClick={(e) => {
                    if (!(e.target as Element).closest('a, button, select')) openRow(b);
                  }}
                >
                  <td>{new Date(b.created_at).toLocaleDateString()}</td>
                  <td>
                    <button type="button" className="row-open" onClick={() => openRow(b)}>{b.name}</button>
                    <br />
                    <a href={`mailto:${b.email}`}>{b.email}</a>
                  </td>
                  <td>{b.tutor}</td>
                  <td>{b.lesson_time ? new Date(b.lesson_time).toLocaleString() : '—'}</td>
                  <td className="capitalize">{b.level ?? '—'}</td>
                  <td className="goal-cell">{b.goal}</td>
                  <td>
                    <select
                      aria-label={`Status for ${b.name}`}
                      className={`status-select badge-${b.status}`}
                      value={b.status}
                      onChange={(e) => setStatus(b, e.target.value as BookingStatus)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => askDelete(b)} aria-label={`Delete booking from ${b.name}`}>
                        <Icon name="trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <BookingDrawer key={inspected?.id} booking={inspected} open={inspectOpen && Boolean(inspected)} onClose={() => setInspectOpen(false)} onStatus={setStatus} onDelete={askDelete} />
      {deleting && (
        <ConfirmDelete key={deleting.id} open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete this booking?" onConfirm={() => remove(deleting)}>
          <p>
            The lesson request from <strong style={{ color: 'var(--ink)' }}>{deleting.name}</strong> ({deleting.email}) will be removed.
          </p>
          <p className="danger-note"><Icon name="info" /> Bookings have no stored files, so only this record is deleted. This can’t be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}

/* ─────────────────────────── Studio (signed in) ─────────────────────────── */

function Studio() {
  const [params, setParams] = useSearchParams();
  const tab: 'publish' | 'bookings' = params.get('tab') === 'bookings' ? 'bookings' : 'publish';
  const setTab = (t: 'publish' | 'bookings') => setParams(t === 'bookings' ? { tab: 'bookings' } : {}, { replace: true });
  const [items, setItems] = useState<ContentItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    const { data, error } = await supabase.from('content_items').select('*').order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setItems((data ?? []) as ContentItem[]);
  }, []);

  const loadBookings = useCallback(async () => {
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setBookings((data ?? []) as Booking[]);
  }, []);

  useEffect(() => {
    loadItems();
    loadBookings();
  }, [loadItems, loadBookings]);

  const stats: { icon: IconName; tone: string; value: number; label: string }[] = [
    { icon: 'gamepad', tone: 't-html', value: items.filter((i) => i.section === 'games' && i.published).length, label: 'Published games' },
    { icon: 'book', tone: 't-link', value: items.filter((i) => i.section === 'resources' && i.published).length, label: 'Published resources' },
    { icon: 'inbox', tone: 't-video', value: bookings.filter((b) => b.status === 'new').length, label: 'New bookings' },
  ];

  return (
    <>
      <div className="stat-bar">
        {stats.map((s) => (
          <div key={s.label} className="card stat-tile">
            <span className={`type-icon ${s.tone}`}><Icon name={s.icon} /></span>
            <div>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="tabs" role="tablist" style={{ marginBottom: 24 }}>
        <button role="tab" aria-selected={tab === 'publish'} className={`tab${tab === 'publish' ? ' active' : ''}`} onClick={() => setTab('publish')}>
          <Icon name="upload" /> Publish Content
        </button>
        <button role="tab" aria-selected={tab === 'bookings'} className={`tab${tab === 'bookings' ? ' active' : ''}`} onClick={() => setTab('bookings')}>
          <Icon name="calendar" /> Lesson Bookings
        </button>
      </div>

      {error && (
        <p className="alert alert-error" role="alert" style={{ marginBottom: 20 }}>
          {error}
        </p>
      )}

      {tab === 'publish' ? (
        <div className="admin-layout">
          <PublishForm onPublished={loadItems} />
          <ContentTable items={items} setItems={setItems} onError={setError} />
        </div>
      ) : (
        <BookingsTable bookings={bookings} setBookings={setBookings} onRefresh={loadBookings} onError={setError} />
      )}
    </>
  );
}

/* ─────────────────────────── Page ─────────────────────────── */

export default function Admin() {
  const { session, ready, isAdmin, signOut } = useAuth();

  if (!supabaseConfigured) {
    return (
      <div className="container section">
        <div className="empty"><h3>Supabase is not configured for this build.</h3></div>
      </div>
    );
  }
  if (!ready) {
    return (
      <div className="container auth-wrap">
        <span className="spinner" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--primary)' }} />
      </div>
    );
  }
  if (!session) return <SignIn />;

  return (
    <div className="container" style={{ paddingBottom: 40 }}>
      <div className="admin-top">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> Teacher Studio</span>
          <h1 style={{ marginTop: 10 }}>Welcome back</h1>
        </div>
        <div className="admin-user">
          <span>{session.user.email}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => signOut()}>
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </div>

      {isAdmin === false ? (
        <div className="empty">
          <span className="empty-icon"><Icon name="lock" /></span>
          <h3>No studio access</h3>
          <p>This account is signed in but is not listed as a KOH Speakers admin.</p>
        </div>
      ) : isAdmin === null ? (
        <div className="stat-bar">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card stat-tile"><div className="skeleton sk-line h20" style={{ width: '100%' }} /></div>
          ))}
        </div>
      ) : (
        <Studio />
      )}
    </div>
  );
}
