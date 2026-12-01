import type JSZip from 'jszip';
import type PocketBase from 'pocketbase';

/** One file inside a multi-file project, with lazy data so large ZIPs/repos aren't held in memory at once. */
export interface BundleFile {
  path: string;
  size?: number;
  getData: () => Promise<Blob>;
}

export interface BundleSummary {
  files: BundleFile[];
  entryPath: string | null;
  hasHtmlEntry: boolean;
  totalBytes: number;
}

export interface BundleUploadResult {
  manifest: Record<string, string>;
  entryPath: string;
  hasHtmlEntry: boolean;
}

/* ───────────── MIME types ───────────── */

const MIME: Record<string, string> = {
  html: 'text/html',
  htm: 'text/html',
  css: 'text/css',
  js: 'application/javascript',
  mjs: 'application/javascript',
  cjs: 'application/javascript',
  json: 'application/json',
  map: 'application/json',
  webmanifest: 'application/manifest+json',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  xml: 'application/xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  bmp: 'image/bmp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
  mp4: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  mov: 'video/quicktime',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  eot: 'application/vnd.ms-fontobject',
  wasm: 'application/wasm',
  pdf: 'application/pdf',
  zip: 'application/zip',
  tmx: 'application/xml',
  tsx: 'application/xml',
  atlas: 'text/plain',
  fnt: 'text/plain',
};

export function contentTypeFor(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return MIME[ext] ?? 'application/octet-stream';
}

/* ───────────── Collecting files ───────────── */

const JUNK = /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini|\.git)(\/|$)|(^|\/)\._/i;

/** From a folder picker (`webkitdirectory`) or a plain multi-file input. */
export function collectFromFileList(files: FileList | File[]): BundleFile[] {
  return Array.from(files).map((f) => ({
    path: (f.webkitRelativePath || f.name).replace(/\\/g, '/'),
    size: f.size,
    getData: async () => f,
  }));
}

/** From an already-loaded JSZip archive. */
export function collectFromZip(zip: JSZip): BundleFile[] {
  const out: BundleFile[] = [];
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    out.push({ path: relativePath.replace(/\\/g, '/'), getData: () => entry.async('blob') });
  });
  return out;
}

/** From a drag-and-drop of one or more folders/files (uses the non-standard but widely supported entries API). */
export async function collectFromDataTransfer(dt: DataTransfer): Promise<BundleFile[]> {
  const entries = Array.from(dt.items)
    .map((item) => item.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => Boolean(e));

  if (entries.length === 0) return collectFromFileList(dt.files);

  const out: BundleFile[] = [];
  async function walk(entry: FileSystemEntry, prefix: string): Promise<void> {
    if (entry.isFile) {
      const file = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej));
      out.push({ path: prefix + entry.name, size: file.size, getData: async () => file });
      return;
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // readEntries returns results in batches — keep reading until empty.
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
      if (batch.length === 0) break;
      for (const child of batch) await walk(child, `${prefix}${entry.name}/`);
    }
  }
  for (const e of entries) await walk(e, '');
  return out;
}

/* ───────────── Normalizing ───────────── */

/**
 * Drops OS junk, strips a single wrapping folder (e.g. `my-game/index.html` → `index.html`),
 * and finds the entry page: `index.html` preferred, otherwise the shallowest `.html` file.
 */
export function normalizeBundle(input: BundleFile[]): BundleSummary {
  let files = input
    .map((f) => ({ ...f, path: f.path.replace(/^\.?\/+/, '') }))
    .filter((f) => f.path && !JUNK.test(f.path));

  // Strip wrapper folders repeatedly (handles `project/project/index.html` from some zip tools).
  for (;;) {
    const first = files[0]?.path.split('/')[0];
    if (!first || files.length === 0) break;
    const allWrapped = files.every((f) => f.path.includes('/') && f.path.split('/')[0] === first);
    if (!allWrapped) break;
    files = files.map((f) => ({ ...f, path: f.path.slice(first.length + 1) }));
  }

  const depth = (p: string) => p.split('/').length;
  const html = files.filter((f) => /\.html?$/i.test(f.path)).sort((a, b) => depth(a.path) - depth(b.path) || a.path.localeCompare(b.path));
  const index = html.find((f) => /(^|\/)index\.html?$/i.test(f.path) && depth(f.path) === depth(html[0]?.path ?? ''));
  const entry = index ?? html[0];

  const fallback = [...files].sort((a, b) => depth(a.path) - depth(b.path) || a.path.localeCompare(b.path))[0];

  return {
    files,
    entryPath: entry?.path ?? fallback?.path ?? null,
    hasHtmlEntry: Boolean(entry),
    totalBytes: files.reduce((n, f) => n + (f.size ?? 0), 0),
  };
}

/* ───────────── Upload ───────────── */

export const MAX_BUNDLE_FILES = 1500;
/** Files per append request; keeps each multipart body small and progress responsive. */
const BATCH_FILES = 10;
const BATCH_BYTES = 20 * 1024 * 1024;

/**
 * Appends every bundle file to `content_items/<recordId>.bundle_files` in small sequential batches.
 * PocketBase stores files flat with randomized names, so we return a manifest of
 * original relative path → stored filename; /api/bundles/<id>/<path> uses it to serve the project
 * with its folder structure intact (relative CSS/JS/asset references keep working).
 */
export async function uploadBundleToRecord(
  pb: PocketBase,
  recordId: string,
  summary: BundleSummary,
  onProgress?: (done: number, total: number, path: string) => void,
): Promise<BundleUploadResult> {
  const { files, entryPath } = summary;
  if (files.length === 0 || !entryPath) throw new Error('This project has no files to upload.');
  if (files.length > MAX_BUNDLE_FILES) throw new Error(`Too many files (${files.length}). The limit is ${MAX_BUNDLE_FILES}.`);

  const manifest: Record<string, string> = {};
  let stored: string[] = [];
  let done = 0;

  for (let i = 0; i < files.length; ) {
    const batch: { path: string; blob: Blob }[] = [];
    let bytes = 0;
    while (i < files.length && batch.length < BATCH_FILES && (batch.length === 0 || bytes < BATCH_BYTES)) {
      const f = files[i++];
      const blob = await f.getData();
      bytes += blob.size;
      batch.push({ path: f.path, blob });
    }
    const form = new FormData();
    for (const { path, blob } of batch) {
      const name = path.split('/').pop() || 'file';
      form.append('bundle_files+', new File([blob], name, { type: contentTypeFor(path) }));
    }
    let rec: { bundle_files: string[] };
    try {
      rec = await pb.collection('content_items').update<{ bundle_files: string[] }>(recordId, form);
    } catch (err) {
      throw new Error(`Upload failed for “${batch[0].path}”: ${err instanceof Error ? err.message : 'unknown error'}`);
    }
    const added = rec.bundle_files.slice(stored.length);
    if (added.length !== batch.length) throw new Error('Unexpected storage response while uploading the project.');
    batch.forEach(({ path }, k) => (manifest[path] = added[k]));
    stored = rec.bundle_files;
    done += batch.length;
    onProgress?.(done, files.length, batch[batch.length - 1].path);
  }

  return { manifest, entryPath, hasHtmlEntry: summary.hasHtmlEntry };
}

/* ───────────── Rendering helper ───────────── */

/**
 * We render pages via srcdoc (so the sandbox decides the origin), which means relative URLs need a
 * <base>. Fetch the HTML and add a <base> pointing at its folder so relative CSS/JS/asset/fetch
 * requests resolve against the bundle (served by /api/bundles) or the file's storage folder.
 */
export async function fetchHtmlWithBase(entryUrl: string, extraHead = ''): Promise<string> {
  const absolute = new URL(entryUrl, window.location.href).href;
  const res = await fetch(absolute, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  // extraHead goes first so shims run before any of the page's own scripts.
  const inject = `${extraHead}<base href="${absolute.replace(/[^/]*$/, '')}">`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}${inject}`);
  if (/<!doctype[^>]*>/i.test(html)) return html.replace(/<!doctype[^>]*>/i, (m) => `${m}${inject}`);
  return inject + html;
}

/**
 * For frames sandboxed WITHOUT allow-same-origin: touching window.localStorage/sessionStorage throws
 * a SecurityError there, which crashes many games. This replaces them with in-memory Storage
 * look-alikes (data lasts until the frame reloads). Supports getItem/setItem/… and `storage.key = v`.
 */
export const STORAGE_SHIM = `<script>(function(){
  function make(){
    var d=Object.create(null);
    var api={
      getItem:function(k){k=String(k);return k in d?d[k]:null;},
      setItem:function(k,v){d[String(k)]=String(v);},
      removeItem:function(k){delete d[String(k)];},
      clear:function(){for(var k in d)delete d[k];},
      key:function(i){var ks=Object.keys(d);return i>=0&&i<ks.length?ks[i]:null;}
    };
    return new Proxy(api,{
      get:function(t,p){if(p==='length')return Object.keys(d).length;if(p in t)return t[p];return typeof p==='string'&&p in d?d[p]:undefined;},
      set:function(t,p,v){if(p in t)return false;d[String(p)]=String(v);return true;},
      deleteProperty:function(t,p){delete d[String(p)];return true;},
      has:function(t,p){return p in t||p in d;},
      ownKeys:function(){return Object.keys(d);},
      getOwnPropertyDescriptor:function(t,p){return p in d?{value:d[p],writable:true,enumerable:true,configurable:true}:undefined;}
    });
  }
  ['localStorage','sessionStorage'].forEach(function(name){
    try{var s=window[name];s.setItem('__koh_probe__','1');s.removeItem('__koh_probe__');return;}catch(e){}
    try{Object.defineProperty(window,name,{value:make(),configurable:true,enumerable:true});}catch(e){}
  });
})();</script>`;

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
