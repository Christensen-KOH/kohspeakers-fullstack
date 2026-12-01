import { parseGitHubUrl } from './github';

/**
 * GitHub accounts whose repos we trust to run with the site's origin (allow-same-origin),
 * so their games can save progress in localStorage/IndexedDB.
 *
 * Set NEXT_PUBLIC_TRUSTED_GITHUB_OWNERS="Christensen-KOH,her-username" in .env.local and in the
 * server's environment at build time (NEXT_PUBLIC_ values are inlined into the bundle). The list
 * below is the fallback used when the variable is missing.
 */
const FALLBACK_TRUSTED_OWNERS = ['Christensen-KOH', 'mariyas20092014-source'];

function parseOwners(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const fromEnv = parseOwners(process.env.NEXT_PUBLIC_TRUSTED_GITHUB_OWNERS);

/** Lower-cased (GitHub usernames are case-insensitive). */
export const TRUSTED_GITHUB_OWNERS: ReadonlySet<string> = new Set(
  (fromEnv.length ? fromEnv : FALLBACK_TRUSTED_OWNERS).map((o) => o.toLowerCase()),
);

export function isTrustedOwner(owner: string): boolean {
  return TRUSTED_GITHUB_OWNERS.has(owner.toLowerCase());
}

/**
 * Local Folder/ZIP/file uploads (no repo_url) are trusted: only signed-in admins can publish them.
 * GitHub imports are trusted only when the repo owner is in the list. Unparseable repo URLs are not trusted.
 */
export function isTrustedSource(repoUrl: string | null | undefined): boolean {
  if (!repoUrl) return true;
  const ref = parseGitHubUrl(repoUrl);
  return ref ? isTrustedOwner(ref.owner) : false;
}
