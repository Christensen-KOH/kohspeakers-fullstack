import 'server-only';
import type { FeaturedGame } from '../components/Layout';
import { listPublishedContent } from './pocketbase-server';
import { listStaticGames } from './staticGames';

/** Newest published game for the Games menu, falling back to a bundled game. */
export async function getFeaturedGame(): Promise<FeaturedGame | null> {
  const { items } = await listPublishedContent({ section: 'games', limit: 1 });
  const g = items[0];
  if (g) return { to: `/player/${g.id}`, title: g.title, cover: g.cover_url, level: g.level };
  const s = listStaticGames()[0];
  return s ? { to: `/player/local-${s.slug}`, title: s.title, cover: null, level: 'All Levels' } : null;
}
