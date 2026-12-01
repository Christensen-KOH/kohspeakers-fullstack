import { permanentRedirect } from 'next/navigation';

/** Old Vite-era player URL (/games/:id) → /player/:id. */
export default async function LegacyGameRoute({ params }: { params: Promise<{ id: string }> }) {
  permanentRedirect(`/player/${encodeURIComponent((await params).id)}`);
}
