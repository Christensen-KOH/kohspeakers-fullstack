'use client';

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import Icon, { type IconName } from './Icon';
import { getBrowserClient } from '../lib/pocketbase-client';
import { LEVELS, type ResourceType, type Section } from '../lib/types';
import {
  collectFromDataTransfer,
  collectFromFileList,
  collectFromZip,
  formatBytes,
  normalizeBundle,
  uploadBundleToRecord,
  type BundleSummary,
} from '../lib/bundleUploader';
import { fetchRepoInfo, parseGitHubUrl, repoFilesAsBundle, repoUrl, type RepoInfo } from '../lib/github';
import { isTrustedOwner } from '../lib/trust';

/* ─────────────────────────── helpers ─────────────────────────── */

type Mode = 'file' | 'folder' | 'zip' | 'github';
type FileKind = 'html' | 'pdf' | 'audio' | 'video' | 'link';

const MODES: { value: Mode; label: string; icon: IconName }[] = [
  { value: 'file', label: 'Single File', icon: 'file' },
  { value: 'folder', label: 'Project Folder', icon: 'folder' },
  { value: 'zip', label: 'ZIP Archive', icon: 'archive' },
  { value: 'github', label: 'GitHub Repo', icon: 'github' },
];

const FILE_KINDS: { value: FileKind; label: string; accept?: string }[] = [
  { value: 'html', label: 'HTML game', accept: '.html,.htm,text/html' },
  { value: 'pdf', label: 'PDF', accept: 'application/pdf,.pdf' },
  { value: 'audio', label: 'Audio', accept: 'audio/*' },
  { value: 'video', label: 'Video', accept: 'video/*' },
  { value: 'link', label: 'External URL' },
];

/** Readable message from a PocketBase ClientResponseError (field errors included). */
function pbMessage(err: unknown): string {
  const e = err as { message?: string; response?: { data?: Record<string, { message?: string }> } };
  const fields = Object.entries(e?.response?.data ?? {})
    .map(([k, v]) => `${k}: ${v?.message ?? 'invalid'}`)
    .join('; ');
  return [e?.message ?? 'Upload failed.', fields].filter(Boolean).join(' — ');
}

/* ─────────────────────────── drop zones ─────────────────────────── */

export function DropZone({
  label,
  hint,
  accept,
  file,
  onFile,
  icon = 'upload',
}: {
  label: string;
  hint: string;
  accept?: string;
  file: File | null;
  onFile: (f: File | null) => void;
  icon?: IconName;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = '';
  }, [file]);

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  }

  return (
    <label
      className={`dropzone${drag ? ' drag' : ''}${file ? ' has-file' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
    >
      <Icon name={file ? 'checkCircle' : icon} />
      <strong>{file ? file.name : label}</strong>
      <span className="hint">{file ? `${formatBytes(file.size)} · click to replace` : hint}</span>
      <input ref={inputRef} type="file" accept={accept} onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </label>
  );
}

function FolderZone({ summary, onFiles }: { summary: BundleSummary | null; onFiles: (s: BundleSummary | null) => void }) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    // React doesn't type these non-standard attributes; set them directly.
    el.setAttribute('webkitdirectory', '');
    el.setAttribute('directory', '');
    if (!summary) el.value = '';
  }, [summary]);

  async function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDrag(false);
    const files = await collectFromDataTransfer(e.dataTransfer);
    onFiles(files.length ? normalizeBundle(files) : null);
  }

  return (
    <label
      className={`dropzone${drag ? ' drag' : ''}${summary ? ' has-file' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
    >
      <Icon name={summary ? 'checkCircle' : 'folder'} />
      <strong>{summary ? `${summary.files.length} files ready` : 'Drag & drop a project folder'}</strong>
      <span className="hint">
        {summary
          ? `${formatBytes(summary.totalBytes)} · entry: ${summary.entryPath ?? '—'} · click to choose another`
          : 'or click to choose a folder (e.g. your game or a built dist/ folder)'}
      </span>
      <input
        ref={inputRef}
        type="file"
        multiple
        onChange={(e) => onFiles(e.target.files?.length ? normalizeBundle(collectFromFileList(e.target.files)) : null)}
      />
    </label>
  );
}

function BundlePreview({ summary }: { summary: BundleSummary }) {
  const shown = summary.files.slice(0, 8);
  return (
    <div className="bundle-preview">
      <div className="bundle-head">
        <span className={`badge ${summary.hasHtmlEntry ? 'badge-success' : 'badge-accent'}`}>
          {summary.hasHtmlEntry ? `Playable · ${summary.entryPath}` : 'No HTML page found'}
        </span>
        <span className="hint">
          {summary.files.length} files{summary.totalBytes ? ` · ${formatBytes(summary.totalBytes)}` : ''}
        </span>
      </div>
      <ul>
        {shown.map((f) => (
          <li key={f.path} className={f.path === summary.entryPath ? 'entry' : ''}>{f.path}</li>
        ))}
        {summary.files.length > shown.length && <li className="more">+ {summary.files.length - shown.length} more</li>}
      </ul>
    </div>
  );
}

/* ─────────────────────────── form ─────────────────────────── */

export default function PublishForm({ onPublished }: { onPublished: () => void }) {
  const [mode, setMode] = useState<Mode>('file');
  const [section, setSection] = useState<Section>('games');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<string>('All Levels');
  const [published, setPublished] = useState(true);
  const [cover, setCover] = useState<File | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [priceRub, setPriceRub] = useState('');

  // Single file
  const [kind, setKind] = useState<FileKind>('html');
  const [file, setFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState('');

  // Folder
  const [folder, setFolder] = useState<BundleSummary | null>(null);

  // ZIP
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [zipSummary, setZipSummary] = useState<BundleSummary | null>(null);
  const [zipChoice, setZipChoice] = useState<'download' | 'unpack'>('download');
  const [zipError, setZipError] = useState<string | null>(null);

  // GitHub (token lives only in component state — never stored)
  const [repoInput, setRepoInput] = useState('');
  const [token, setToken] = useState('');
  const [repo, setRepo] = useState<RepoInfo | null>(null);
  const [repoBusy, setRepoBusy] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [ghChoice, setGhChoice] = useState<'link' | 'import'>('link');
  const [liveUrl, setLiveUrl] = useState('');

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  /* ZIP: inspect as soon as a file is picked */
  useEffect(() => {
    let cancelled = false;
    setZipSummary(null);
    setZipError(null);
    if (!zipFile) return;
    (async () => {
      try {
        const { default: JSZip } = await import('jszip');
        const zip = await JSZip.loadAsync(zipFile);
        if (cancelled) return;
        const summary = normalizeBundle(collectFromZip(zip));
        setZipSummary(summary);
        setZipChoice(summary.hasHtmlEntry ? 'unpack' : 'download');
      } catch {
        if (!cancelled) setZipError('This file could not be read as a ZIP archive.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [zipFile]);

  async function fetchRepo() {
    const ref = parseGitHubUrl(repoInput);
    setRepoError(null);
    setRepo(null);
    if (!ref) {
      setRepoError('Paste a URL like https://github.com/owner/repo or …/tree/branch/folder');
      return;
    }
    setRepoBusy(true);
    try {
      const info = await fetchRepoInfo(ref, token.trim() || undefined);
      setRepo(info);
      if (!title) setTitle(info.title);
      if (!description && info.description) setDescription(info.description);
      // GitHub Pages is definitely the deployed site; "homepage" is sometimes a docs/marketing link.
      const live = info.pagesUrl || info.homepage || '';
      setLiveUrl(live);
      setGhChoice(live ? 'link' : info.hasIndexHtml || info.builtFolder ? 'import' : 'link');
    } catch (err) {
      setRepoError(err instanceof Error ? err.message : 'Could not reach GitHub.');
    } finally {
      setRepoBusy(false);
    }
  }

  function resetAll() {
    setTitle('');
    setDescription('');
    setLevel('All Levels');
    setPublished(true);
    setCover(null);
    setIsPremium(false);
    setPriceRub('');
    setFile(null);
    setExternalUrl('');
    setFolder(null);
    setZipFile(null);
    setRepo(null);
    setRepoInput('');
    setToken('');
    setLiveUrl('');
  }

  const onProgress = (done: number, total: number) => setProgress(`Uploading file ${done} of ${total}…`);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    setProgress(null);
    const pb = getBrowserClient();
    let createdId: string | null = null;
    try {
      let resourceType: ResourceType = 'link';
      let singleFile: File | null = null;
      let bundle: BundleSummary | null = null;
      let external = '';
      let repoLink = '';

      if (mode === 'file') {
        if (kind === 'link') {
          if (!/^https?:\/\//i.test(externalUrl.trim())) throw new Error('Please paste a full URL starting with https://');
          external = externalUrl.trim();
        } else {
          if (!file) throw new Error('Please choose a file to upload.');
          resourceType = kind;
          singleFile = file;
        }
      } else if (mode === 'folder') {
        if (!folder) throw new Error('Please choose a project folder.');
        resourceType = 'bundle';
        bundle = folder;
      } else if (mode === 'zip') {
        if (!zipFile || !zipSummary) throw new Error('Please choose a valid .zip file.');
        if (zipChoice === 'download') {
          resourceType = 'zip';
          singleFile = zipFile;
        } else {
          resourceType = 'bundle';
          bundle = zipSummary;
        }
      } else {
        if (!repo) throw new Error('Fetch the repository info first.');
        repoLink = repoUrl(repo);
        if (ghChoice === 'link') {
          if (!/^https?:\/\//i.test(liveUrl.trim())) throw new Error('Enter the live deployed URL (Netlify, GitHub Pages, …).');
          external = liveUrl.trim();
        } else {
          if (repo.truncated) throw new Error('This repository is too large to import. Link its live URL instead.');
          const folderToImport = repo.hasIndexHtml ? '' : repo.builtFolder ?? '';
          const summary = normalizeBundle(repoFilesAsBundle(repo, token.trim() || undefined, folderToImport));
          if (!summary.hasHtmlEntry) throw new Error('No HTML page found to import. Link the live URL or upload the built folder instead.');
          resourceType = 'bundle';
          bundle = summary;
        }
      }

      const price = Number(priceRub);
      const form = new FormData();
      form.append('section', section);
      form.append('title', title.trim());
      form.append('description', description.trim());
      form.append('level', level);
      form.append('resource_type', resourceType);
      form.append('external_url', external);
      form.append('repo_url', repoLink);
      form.append('is_premium', String(isPremium));
      form.append('price_rub', String(isPremium && Number.isFinite(price) && price > 0 ? Math.round(price) : 0));
      // Bundles stay hidden until every file has uploaded.
      form.append('published', String(bundle ? false : published));
      if (singleFile) form.append('file', singleFile);
      if (cover) form.append('cover', cover);

      setProgress(singleFile ? 'Uploading file 1 of 1…' : cover ? 'Uploading cover image…' : 'Saving…');
      const rec = await pb.collection('content_items').create(form);
      createdId = rec.id;

      if (bundle) {
        const up = await uploadBundleToRecord(pb, rec.id, bundle, onProgress);
        setProgress('Saving…');
        await pb.collection('content_items').update(rec.id, {
          bundle_manifest: up.manifest,
          entry_file: up.entryPath,
          published,
        });
      }

      createdId = null;
      resetAll();
      setMessage({ ok: true, text: published ? 'Published! It now appears on the site.' : 'Saved as hidden. Publish it from the library when ready.' });
      onPublished();
    } catch (err) {
      // Roll back a half-uploaded project (PocketBase deletes its stored files with the record).
      if (createdId) await pb.collection('content_items').delete(createdId).catch(() => {});
      setMessage({ ok: false, text: err instanceof Error && !('response' in err) ? err.message : pbMessage(err) });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  const accept = FILE_KINDS.find((o) => o.value === kind)?.accept;
  const repoNeedsBuild = repo && repo.hasPackageJson && !repo.hasIndexHtml;

  return (
    <form className="card card-pad form" onSubmit={onSubmit}>
      <h2 style={{ fontSize: '1.2rem' }}>Publish new content</h2>

      <div className="form-section-title"><span className="step-num">1</span> Where should it appear?</div>
      <div className="tabs" role="radiogroup" aria-label="Target tab">
        {(['games', 'resources'] as Section[]).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={section === s} className={`tab${section === s ? ' active' : ''}`} onClick={() => setSection(s)}>
            <Icon name={s === 'games' ? 'gamepad' : 'book'} /> {s === 'games' ? 'Games' : 'Resources'}
          </button>
        ))}
      </div>

      <div className="divider" />
      <div className="form-section-title"><span className="step-num">2</span> Source</div>
      <div className="mode-grid" role="radiogroup" aria-label="Source">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={mode === m.value}
            className={`mode${mode === m.value ? ' active' : ''}`}
            onClick={() => {
              setMode(m.value);
              setMessage(null);
            }}
          >
            <Icon name={m.icon} />
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'file' && (
        <>
          <div className="pills" role="radiogroup" aria-label="File type">
            {FILE_KINDS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={kind === o.value}
                className={`pill${kind === o.value ? ' active' : ''}`}
                onClick={() => {
                  setKind(o.value);
                  setFile(null);
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
          {kind === 'link' ? (
            <div className="field">
              <label htmlFor="pub-url">External URL</label>
              <input id="pub-url" type="url" placeholder="https://…" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} required />
            </div>
          ) : (
            <DropZone
              label="Drag & drop your file here"
              hint={`or click to browse · ${FILE_KINDS.find((o) => o.value === kind)?.label}`}
              accept={accept}
              file={file}
              onFile={setFile}
            />
          )}
        </>
      )}

      {mode === 'folder' && (
        <>
          <FolderZone summary={folder} onFiles={setFolder} />
          {folder && <BundlePreview summary={folder} />}
          {folder && !folder.hasHtmlEntry && (
            <p className="tip"><Icon name="info" /> No .html page found — it will be published as a file collection that opens its first file.</p>
          )}
        </>
      )}

      {mode === 'zip' && (
        <>
          <DropZone label="Drag & drop a .zip archive" hint="or click to browse · .zip" accept=".zip,application/zip,application/x-zip-compressed" file={zipFile} onFile={setZipFile} icon="archive" />
          {zipError && <p className="alert alert-error">{zipError}</p>}
          {zipSummary && <BundlePreview summary={zipSummary} />}
          {zipSummary && zipSummary.hasHtmlEntry && (
            <p className="tip"><Icon name="info" /> Contains a web page — it will be unpacked and published as a playable project.</p>
          )}
          {zipSummary && !zipSummary.hasHtmlEntry && (
            <div className="choice-grid" role="radiogroup" aria-label="How to publish this ZIP">
              <button type="button" role="radio" aria-checked={zipChoice === 'download'} className={`choice${zipChoice === 'download' ? ' active' : ''}`} onClick={() => setZipChoice('download')}>
                <span className="type-icon t-video"><Icon name="download" /></span>
                <span><strong>Downloadable pack</strong><small>Students download the .zip</small></span>
              </button>
              <button type="button" role="radio" aria-checked={zipChoice === 'unpack'} className={`choice${zipChoice === 'unpack' ? ' active' : ''}`} onClick={() => setZipChoice('unpack')}>
                <span className="type-icon t-link"><Icon name="folder" /></span>
                <span><strong>Unpack files</strong><small>Host files individually</small></span>
              </button>
            </div>
          )}
        </>
      )}

      {mode === 'github' && (
        <>
          <div className="field">
            <label htmlFor="gh-url">GitHub repository URL</label>
            <div className="input-row">
              <input
                id="gh-url"
                type="url"
                placeholder="https://github.com/owner/repo"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
              />
              <button type="button" className="btn btn-secondary" onClick={fetchRepo} disabled={repoBusy || !repoInput.trim()}>
                <Icon name="github" /> {repoBusy ? 'Fetching…' : 'Fetch Repo Info'}
              </button>
            </div>
            <small>Supports …/tree/branch/sub-folder links too.</small>
          </div>
          <div className="field">
            <label htmlFor="gh-token">GitHub Token (for private repos)</label>
            <input
              id="gh-token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Optional — used only in this browser tab, never saved"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
          {repoError && <p className="alert alert-error">{repoError}</p>}

          {repo && (
            <div className="repo-card">
              <div className="repo-head">
                <Icon name="github" />
                <a href={repoUrl(repo)} target="_blank" rel="noreferrer">
                  {repo.owner}/{repo.repo}
                  {repo.subdir ? `/${repo.subdir}` : ''}
                </a>
                <span className="badge">{repo.branch}</span>
                {repo.isPrivate && <span className="badge badge-accent">Private</span>}
              </div>
              {isTrustedOwner(repo.owner) ? (
                <p className="trust trust-ok">
                  <Icon name="checkCircle" /> Trusted owner — imported games can save progress normally.
                </p>
              ) : (
                <p className="trust trust-warn">
                  <Icon name="lock" /> Third-party owner — if imported, it runs in an isolated sandbox. Saved progress
                  only lasts until the game is reloaded.
                </p>
              )}
              <div className="pills">
                <span className={`badge ${repo.pagesUrl || repo.homepage ? 'badge-success' : ''}`}>
                  {repo.pagesUrl ? 'GitHub Pages enabled' : repo.homepage ? 'Homepage set' : 'No live site found'}
                </span>
                <span className={`badge ${repo.hasIndexHtml ? 'badge-success' : ''}`}>{repo.hasIndexHtml ? 'Static index.html' : 'No root index.html'}</span>
                {repo.hasPackageJson && <span className="badge badge-primary">package.json</span>}
                {repo.builtFolder && <span className="badge badge-success">Built {repo.builtFolder}/ folder</span>}
                <span className="badge">{repo.files.length} files</span>
              </div>
              {repoNeedsBuild && (
                <p className="tip">
                  <Icon name="info" /> This looks like a project that needs a build step (package.json, no pre-built index.html).
                  {repo.builtFolder
                    ? ` Its ${repo.builtFolder}/ folder will be imported.`
                    : ' Link its live Netlify/GitHub Pages URL, or build it locally and upload the dist/ folder with “Project Folder”.'}
                </p>
              )}
              {repo.truncated && <p className="tip"><Icon name="info" /> The repository is very large, so importing is disabled — link the live URL instead.</p>}

              <div className="choice-grid" role="radiogroup" aria-label="How to publish this repository">
                <button type="button" role="radio" aria-checked={ghChoice === 'link'} className={`choice${ghChoice === 'link' ? ' active' : ''}`} onClick={() => setGhChoice('link')}>
                  <span className="type-icon t-link"><Icon name="link" /></span>
                  <span><strong>Link live deployed URL</strong><small>Netlify, GitHub Pages…</small></span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={ghChoice === 'import'}
                  disabled={repo.truncated || (!repo.hasIndexHtml && !repo.builtFolder)}
                  className={`choice${ghChoice === 'import' ? ' active' : ''}`}
                  onClick={() => setGhChoice('import')}
                >
                  <span className="type-icon t-html"><Icon name="download" /></span>
                  <span><strong>Import static files</strong><small>Host a copy on KOH Speakers</small></span>
                </button>
              </div>
              {ghChoice === 'link' && (
                <div className="field">
                  <label htmlFor="gh-live">Live deployed URL</label>
                  <input id="gh-live" type="url" placeholder="https://your-game.netlify.app" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} />
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className="divider" />
      <div className="form-section-title"><span className="step-num">3</span> Details</div>
      <div className="field">
        <label htmlFor="pub-title">Title</label>
        <input id="pub-title" type="text" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="pub-desc">Description</label>
        <textarea id="pub-desc" rows={3} maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="pub-level">Level</label>
        <select id="pub-level" value={level} onChange={(e) => setLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <span className="field-label">Cover image (optional)</span>
        <DropZone label="Add a cover image" hint="16:9 works best · JPG, PNG or WebP" accept="image/*" file={cover} onFile={setCover} icon="image" />
      </div>
      <label className="check">
        <input type="checkbox" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} /> Premium module (requires purchase)
      </label>
      {isPremium && (
        <div className="field">
          <label htmlFor="pub-price">Price (₽)</label>
          <input id="pub-price" type="number" min={1} step={1} inputMode="numeric" value={priceRub} onChange={(e) => setPriceRub(e.target.value)} required />
        </div>
      )}
      <label className="check">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Publish immediately
      </label>
      {progress && (
        <p className="alert alert-info" role="status" aria-live="polite">
          <span className="spinner spinner-sm" /> {progress}
        </p>
      )}
      {message && <p className={`alert ${message.ok ? 'alert-success' : 'alert-error'}`} role="status">{message.text}</p>}
      <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
        <Icon name="upload" /> {busy ? 'Publishing…' : 'Publish'}
      </button>
    </form>
  );
}
