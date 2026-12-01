import { contentTypeFor } from '@/lib/bundleUploader';
import { createServerClient } from '@/lib/pocketbase-server';
import type { ContentRecord } from '@/lib/types';

/**
 * Serves one file of a multi-file project with its original folder structure:
 * GET /api/bundles/<itemId>/<relative/path> → the stored PocketBase file (via bundle_manifest).
 * Read access follows the content_items rules for the visitor (published, or admin preview).
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; path: string[] }> }) {
  const { id, path } = await params;
  if (!/^[a-z0-9]{15}$/i.test(id)) return new Response('Not found', { status: 404 });
  const rel = path
    .map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    })
    .join('/');

  const pb = await createServerClient();
  let rec: ContentRecord;
  try {
    rec = await pb.collection('content_items').getOne<ContentRecord>(id, { fields: 'id,collectionId,bundle_manifest,published' });
  } catch {
    return new Response('Not found', { status: 404 });
  }
  const stored = rec.bundle_manifest?.[rel];
  if (!stored) return new Response('Not found', { status: 404 });

  const upstream = await fetch(pb.files.getURL(rec, stored), {
    headers: pb.authStore.token ? { Authorization: pb.authStore.token } : undefined,
  });
  if (!upstream.ok || !upstream.body) return new Response('Not found', { status: upstream.status === 404 ? 404 : 502 });

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': contentTypeFor(rel),
      'Cache-Control': rec.published ? 'public, max-age=300, stale-while-revalidate=86400' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      // Untrusted bundles run in an opaque-origin sandbox, so their fetch()/module loads are cross-origin.
      ...(rec.published ? { 'Access-Control-Allow-Origin': '*' } : {}),
    },
  });
}
