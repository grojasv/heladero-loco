// Heladero Loco service worker: makes the site installable and usable offline.
// Network-first for everything, so a new release is never hidden behind the cache; the cache is only the offline
// fallback. CACHE is heladero-loco-<VERSION>, so every release gets a new cache and activate deletes the old ones.
// GitHub Pages sends max-age=600, so fetches use cache: 'no-cache' (revalidate with the ETag; a 304 is cheap).
// The recorded voice clips are not in SHELL: kit/speech.js keeps them in its own cache, `heladero-loco-speech`, across releases
// (their file names never change meaning), so this worker leaves that cache and those requests alone.
const CACHE = 'heladero-loco-0.13.3';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'fx.js', 'builder.js', 'spin.js', 'history.js', 'more.js', 'mascot.js', 'sound.js', 'manifest.webmanifest', 'app.json', 'CHANGELOG.md',
  'kit/intro.js', 'kit/kit.css', 'kit/core.js', 'kit/update.js', 'kit/install.js', 'kit/i18n.js', 'kit/news.js', 'kit/footer.js', 'kit/backup.js', 'kit/season.js', 'kit/secrets.js', 'kit/speech.js', 'kit/sound.js', 'kit/share.js',
  'icons/icon.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'data/lines.json', 'data/ingredients.json', 'data/recipes.json', 'data/guides.json', 'data/news.json', 'speech/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.endsWith('-speech')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (request.method !== 'GET' || (url.origin !== location.origin && !fonts)) return;
  if (/\/speech\/\w+\/[^/]+$/.test(url.pathname)) return; // a voice clip: kit/speech.js caches it itself
  e.respondWith(fetch(request, fonts ? {} : { cache: 'no-cache' })
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
      return res;
    })
    .catch(() => caches.match(request, { ignoreSearch: true })
      .then((hit) => hit || (request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
