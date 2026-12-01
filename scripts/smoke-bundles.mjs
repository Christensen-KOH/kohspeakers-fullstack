// Dev-only smoke test for bundle/ZIP/GitHub helpers: `node scripts/smoke-bundles.mjs`
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const b = await server.ssrLoadModule('/src/lib/bundleUploader.ts');
  const g = await server.ssrLoadModule('/src/lib/github.ts');
  const { default: JSZip } = await import('jszip');
  const f = (path) => ({ path, getData: async () => new Blob(['x']) });

  // Wrapper folder + junk + index.html preference
  let s = b.normalizeBundle(
    ['my-game/index.html', 'my-game/assets/app.js', 'my-game/levels/l1.html', '__MACOSX/my-game/._index.html', 'my-game/.DS_Store'].map(f),
  );
  assert.deepEqual(s.files.map((x) => x.path).sort(), ['assets/app.js', 'index.html', 'levels/l1.html']);
  assert.equal(s.entryPath, 'index.html');
  assert.equal(s.hasHtmlEntry, true);

  // No index.html → shallowest html
  s = b.normalizeBundle(['a/deep/x.html', 'a/play.html', 'a/style.css'].map(f));
  assert.equal(s.entryPath, 'play.html');

  // Nested double wrapper
  s = b.normalizeBundle(['p/p/index.html', 'p/p/a.js'].map(f));
  assert.equal(s.entryPath, 'index.html');

  // No html
  s = b.normalizeBundle(['pack/a.pdf', 'pack/b.mp3'].map(f));
  assert.equal(s.hasHtmlEntry, false);
  assert.equal(s.entryPath, 'a.pdf');

  // MIME
  for (const [p, t] of [['a.html', 'text/html'], ['a.css', 'text/css'], ['a.js', 'application/javascript'], ['a.json', 'application/json'],
    ['a.png', 'image/png'], ['a.JPG', 'image/jpeg'], ['a.webp', 'image/webp'], ['a.svg', 'image/svg+xml'], ['a.mp3', 'audio/mpeg'],
    ['a.wav', 'audio/wav'], ['a.ogg', 'audio/ogg'], ['a.woff2', 'font/woff2'], ['a.unknown', 'application/octet-stream']]) {
    assert.equal(b.contentTypeFor(p), t, p);
  }

  // Real ZIP round-trip
  const zip = new JSZip();
  zip.file('quiz/index.html', '<html><head></head><body>hi</body></html>');
  zip.file('quiz/js/game.js', 'console.log(1)');
  zip.file('__MACOSX/quiz/._index.html', 'junk');
  const loaded = await JSZip.loadAsync(await zip.generateAsync({ type: 'uint8array' }));
  s = b.normalizeBundle(b.collectFromZip(loaded));
  assert.deepEqual(s.files.map((x) => x.path).sort(), ['index.html', 'js/game.js']);
  assert.equal(await (await s.files.find((x) => x.path === 'js/game.js').getData()).text(), 'console.log(1)');

  // deleteBundleFolder path guard
  await assert.rejects(() => b.deleteBundleFolder('covers'), /unexpected path/);

  // GitHub URL parsing
  assert.deepEqual(g.parseGitHubUrl('https://github.com/owner/repo'), { owner: 'owner', repo: 'repo', branch: null, subdir: '' });
  assert.deepEqual(g.parseGitHubUrl('https://github.com/owner/repo.git'), { owner: 'owner', repo: 'repo', branch: null, subdir: '' });
  assert.deepEqual(g.parseGitHubUrl('https://github.com/o/r/tree/main/games/quiz'), { owner: 'o', repo: 'r', branch: 'main', subdir: 'games/quiz' });
  assert.equal(g.parseGitHubUrl('https://gitlab.com/o/r'), null);
  assert.equal(g.parseGitHubUrl('not a url'), null);

  // Trust by GitHub owner (local uploads have no repo_url → trusted)
  const t = await server.ssrLoadModule('/src/lib/trust.ts');
  assert.equal(t.isTrustedSource(null), true);
  assert.equal(t.isTrustedSource('https://github.com/Christensen-KOH/some-game'), true);
  assert.equal(t.isTrustedSource('https://github.com/christensen-koh/some-game/tree/main/dist'), true);
  assert.equal(t.isTrustedSource('https://github.com/someone-else/game'), false);
  assert.equal(t.isTrustedSource('not a url'), false);

  // Shim + base are injected at the very top of <head>
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('<!doctype html><html><head><script src="a.js"></script></head></html>');
  const injected = await b.fetchHtmlWithBase('https://x.supabase.co/storage/v1/object/public/materials/bundles/u/index.html', b.STORAGE_SHIM);
  globalThis.fetch = origFetch;
  assert.ok(injected.indexOf('localStorage') < injected.indexOf('a.js'), 'shim must run before page scripts');
  assert.match(injected, /<base href="https:\/\/x\.supabase\.co\/storage\/v1\/object\/public\/materials\/bundles\/u\/">/);

  // Live public repo (static site)
  if (!process.argv.includes('--offline')) {
    const info = await g.fetchRepoInfo(g.parseGitHubUrl('https://github.com/mdn/beginner-html-site'));
    assert.equal(info.hasIndexHtml, true);
    const live = b.normalizeBundle(g.repoFilesAsBundle(info));
    assert.equal(live.entryPath, 'index.html');
    const html = await (await live.files.find((x) => x.path === 'index.html').getData()).text();
    assert.match(html, /<html/i);
    console.log(`GitHub: ${info.owner}/${info.repo}@${info.branch} — ${info.files.length} files, pages=${info.pagesUrl}`);
  }

  console.log('All bundle smoke tests passed.');
} finally {
  await server.close();
}
