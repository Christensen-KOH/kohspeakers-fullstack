import type { Metadata } from 'next';
import Games from '@/views/Games';
import { listPublishedContent } from '@/lib/pocketbase-server';
import { listStaticGames } from '@/lib/staticGames';
import { LEVELS } from '@/lib/types';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const AUDIENCE: Record<string, string> = {
  Beginner: 'Kids & starters',
  Intermediate: 'Teens & school',
  Advanced: 'Adults & conversation',
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const level = (await searchParams).level;
  const lvl = typeof level === 'string' && (LEVELS as readonly string[]).includes(level) && level !== 'All Levels' ? level : null;
  const { items } = await listPublishedContent({ section: 'games' });
  const count = items.length + listStaticGames().length;
  return {
    title: lvl ? `${lvl} English Games` : 'Games Arcade',
    description: lvl
      ? `${AUDIENCE[lvl]}: free ${lvl.toLowerCase()} English games for vocabulary, listening and speaking practice.`
      : `${count} free English games for vocabulary, listening and speaking practice. Every game opens full screen — no sign-up.`,
    alternates: { canonical: lvl ? `/games?level=${lvl}` : '/games' },
  };
}

export default async function GamesPage() {
  const { items, error } = await listPublishedContent({ section: 'games' });
  return <Games items={items} error={error} staticGames={listStaticGames()} />;
}
