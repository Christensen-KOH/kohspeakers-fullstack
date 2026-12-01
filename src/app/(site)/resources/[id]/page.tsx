import { permanentRedirect } from 'next/navigation';

/** Old Vite-era player URL (/resources/:id) → /player/:id. */
export default async function LegacyResourceRoute({ params }: { params: Promise<{ id: string }> }) {
  permanentRedirect(`/player/${encodeURIComponent((await params).id)}`);
}
