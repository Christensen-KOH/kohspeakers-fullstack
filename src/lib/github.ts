import type { BundleFile } from './bundleUploader';

export interface RepoRef {
  owner: string;
  repo: string;
  branch: string | null;
  subdir: string;
}

export interface TreeFile {
  path: string; // relative to subdir
  fullPath: string; // relative to repo root
  size: number;
}

export interface RepoInfo extends RepoRef {
  branch: string;
  title: string;
  description: string;
  htmlUrl: string;
  isPrivate: boolean;
  pagesUrl: string | null;
  homepage: string | null;
  hasPackageJson: boolean;
  hasIndexHtml: boolean;
  builtFolder: string | null; // e.g. "dist" or "docs" if it already contains an index.html
  files: TreeFile[];
  truncated: boolean;
}

const IGNORED = /(^|\/)(node_modules|\.git|\.github|\.vscode|\.idea)(\/|$)/;

/**
 * Parses https://github.com/owner/repo and https://github.com/owner/repo/tree/branch/optional/subdir.
 * Branch names containing "/" are not supported in the tree form (the first segment is used).
 */
export function parseGitHubUrl(input: string): RepoRef | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (!/^(www\.)?github\.com$/i.test(url.hostname)) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, rawRepo, kind, branch, ...rest] = parts;
  const repo = rawRepo.replace(/\.git$/i, '');
  if (kind === 'tree' && branch) return { owner, repo, branch: decodeURIComponent(branch), subdir: rest.map(decodeURIComponent).join('/') };
  return { owner, repo, branch: null, subdir: '' };
}

function headers(token?: string): HeadersInit {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function gh<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers: headers(token) });
  if (res.status === 404) throw new Error('Repository or branch not found. If it is private, add a GitHub token.');
  if (res.status === 401) throw new Error('The GitHub token was rejected.');
  if (res.status === 403) throw new Error('GitHub refused the request (rate limit or missing permission). Try again later or add a token.');
  if (!res.ok) throw new Error(`GitHub API error ${res.status}.`);
  return res.json() as Promise<T>;
}

export async function fetchRepoInfo(ref: RepoRef, token?: string): Promise<RepoInfo> {
  const meta = await gh<{
    name: string;
    description: string | null;
    html_url: string;
    private: boolean;
    homepage: string | null;
    has_pages: boolean;
    default_branch: string;
  }>(`/repos/${ref.owner}/${ref.repo}`, token);

  const branch = ref.branch ?? meta.default_branch;
  const tree = await gh<{ tree: { path: string; type: string; size?: number }[]; truncated: boolean }>(
    `/repos/${ref.owner}/${ref.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    token,
  );

  const base = ref.subdir ? `${ref.subdir.replace(/\/+$/, '')}/` : '';
  const files: TreeFile[] = tree.tree
    .filter((t) => t.type === 'blob' && t.path.startsWith(base) && !IGNORED.test(t.path))
    .map((t) => ({ path: t.path.slice(base.length), fullPath: t.path, size: t.size ?? 0 }));

  const has = (p: string) => files.some((f) => f.path.toLowerCase() === p);
  const builtFolder = ['dist', 'build', 'docs', 'public'].find((d) => has(`${d}/index.html`)) ?? null;

  const owner = meta.html_url.split('/')[3] ?? ref.owner;
  const pagesUrl = meta.has_pages
    ? meta.name.toLowerCase() === `${owner.toLowerCase()}.github.io`
      ? `https://${owner.toLowerCase()}.github.io/`
      : `https://${owner.toLowerCase()}.github.io/${meta.name}/`
    : null;

  return {
    ...ref,
    branch,
    title: meta.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    description: meta.description ?? '',
    htmlUrl: meta.html_url,
    isPrivate: meta.private,
    pagesUrl,
    homepage: meta.homepage || null,
    hasPackageJson: has('package.json'),
    hasIndexHtml: has('index.html'),
    builtFolder,
    files,
    truncated: tree.truncated,
  };
}

/** Lazily-fetched files for bundleUploader. Public repos use raw.githubusercontent.com; private ones the Contents API. */
export function repoFilesAsBundle(info: RepoInfo, token?: string, onlyFolder = ''): BundleFile[] {
  const prefix = onlyFolder ? `${onlyFolder}/` : '';
  return info.files
    .filter((f) => f.path.startsWith(prefix))
    .map((f) => ({
      path: f.path.slice(prefix.length),
      size: f.size,
      getData: async () => {
        const encoded = f.fullPath.split('/').map(encodeURIComponent).join('/');
        const res = token
          ? await fetch(`https://api.github.com/repos/${info.owner}/${info.repo}/contents/${encoded}?ref=${encodeURIComponent(info.branch)}`, {
              headers: { Accept: 'application/vnd.github.raw', Authorization: `Bearer ${token}` },
            })
          : await fetch(`https://raw.githubusercontent.com/${info.owner}/${info.repo}/${encodeURIComponent(info.branch)}/${encoded}`);
        if (!res.ok) throw new Error(`Could not download ${f.fullPath} from GitHub (HTTP ${res.status}).`);
        return res.blob();
      },
    }));
}

export function repoUrl(info: RepoInfo): string {
  return info.subdir ? `${info.htmlUrl}/tree/${info.branch}/${info.subdir}` : info.htmlUrl;
}
