/** Public PocketBase base URL (no trailing slash). Safe to import on server and client. */
export const POCKETBASE_URL = (process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090').replace(/\/+$/, '');

export const AUTH_COOKIE = 'pb_auth';

/** Public URL of a stored file on a record. */
export function fileUrl(collection: string, recordId: string, filename: string | null | undefined): string | null {
  if (!filename) return null;
  return `${POCKETBASE_URL}/api/files/${collection}/${recordId}/${encodeURIComponent(filename)}`;
}
