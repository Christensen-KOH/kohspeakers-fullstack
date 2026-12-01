import type { Metadata } from 'next';
import { cache } from 'react';
import GamePlayer, { type PlayerInput } from '@/views/GamePlayer';
import { createServerClient } from '@/lib/pocketbase-server';
import { listStaticGames } from '@/lib/staticGames';
import { toContentItem, type ContentRecord, type UserRecord } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

/** Resolves what to play; cached per request so metadata and page share one lookup. */
const resolve = cache(async (id: string): Promise<PlayerInput> => {
  if (id.startsWith('local-')) {
    const g = listStaticGames().find((s) => s.slug === id.slice(6));
    return g ? { kind: 'static', title: g.title, url: g.url } : { kind: 'error', message: 'Game not found.', section: 'games' };
  }
  if (!/^[a-z0-9]{15}$/i.test(id)) return { kind: 'error', message: 'Not found.', section: 'games' };

  // Acting as the visitor: admins can preview unpublished items, everyone else only sees published ones.
  const pb = await createServerClient();
  let rec: ContentRecord;
  try {
    rec = await pb.collection('content_items').getOne<ContentRecord>(id);
  } catch {
    return { kind: 'error', message: 'Not found.', section: 'games' };
  }
  const item = toContentItem(rec);
  let locked = false;
  if (item.is_premium) {
    const user = pb.authStore.record as unknown as UserRecord | null;
    if (!user) locked = true;
    else if (user.role !== 'admin') {
      try {
        await pb.collection('course_access').getFirstListItem(pb.filter('user = {:u} && content_item = {:c}', { u: user.id, c: id }));
      } catch {
        locked = true;
      }
    }
  }
  return { kind: 'item', item, locked };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const input = await resolve((await params).id);
  if (input.kind === 'error') return { title: 'Not found', robots: { index: false } };
  if (input.kind === 'static') return { title: input.title, description: 'A classic KOH Speakers English practice game. Opens full screen.' };
  const { item } = input;
  return {
    title: item.title,
    description: item.description ?? `${item.level} English ${item.section === 'games' ? 'game' : 'resource'} from KOH Speakers.`,
    openGraph: item.cover_url ? { title: item.title, images: [item.cover_url] } : { title: item.title },
    robots: item.published ? undefined : { index: false },
  };
}

export default async function PlayerPage({ params }: Props) {
  const input = await resolve((await params).id);
  return <GamePlayer input={input} />;
}
