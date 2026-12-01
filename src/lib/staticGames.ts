import 'server-only';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface StaticGame {
  slug: string;
  title: string;
  url: string;
}

/** Lists every .html file dropped into public/games/ so the Games Arcade can show it. */
export function listStaticGames(): StaticGame[] {
  const dir = join(process.cwd(), 'public', 'games');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.html'))
    .map((f) => {
      const slug = f.replace(/\.html$/i, '');
      const title = slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      return { slug, title, url: `/games/${f}` };
    });
}
