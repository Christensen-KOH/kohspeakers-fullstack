import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Lists every .html file dropped into public/games/ so the Games Arcade can show it.
function staticGames(): Plugin {
  const id = 'virtual:static-games';
  const resolved = '\0' + id;
  const dir = resolve(import.meta.dirname, 'public/games');
  return {
    name: 'static-games',
    resolveId: (src) => (src === id ? resolved : null),
    load(src) {
      if (src !== resolved) return null;
      const files = existsSync(dir)
        ? readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.html'))
        : [];
      const games = files.map((f) => {
        const slug = f.replace(/\.html$/i, '');
        const title = slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return { slug, title, url: `/games/${f}` };
      });
      return `export default ${JSON.stringify(games)};`;
    },
    configureServer(server) {
      server.watcher.add(dir);
      server.watcher.on('all', (_event, file) => {
        if (!file.startsWith(dir)) return;
        const mod = server.moduleGraph.getModuleById(resolved);
        if (mod) server.moduleGraph.invalidateModule(mod);
      });
    },
  };
}

// base must be '/' (not './'): this is an SPA with nested routes (/games/:id),
// where relative asset paths would break on deep links.
export default defineConfig({
  base: '/',
  plugins: [react(), staticGames()],
  // supabase-js accounts for most of the main chunk (~150 kB gzipped).
  build: { chunkSizeWarningLimit: 600 },
});
