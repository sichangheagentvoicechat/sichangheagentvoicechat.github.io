/**
 * Service worker: the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * For fast opening and no blank screen, the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = '8ea7ae1dd7', FILES = ["latency.mjs?v=8ea7ae1dd7","playwait.mjs?v=8ea7ae1dd7","kws.mjs?v=8ea7ae1dd7","app.css?v=8ea7ae1dd7","boot.mjs?v=8ea7ae1dd7","app.mjs?v=8ea7ae1dd7","log.mjs?v=8ea7ae1dd7","model.mjs?v=8ea7ae1dd7","player.mjs?v=8ea7ae1dd7","recorder.mjs?v=8ea7ae1dd7","view.mjs?v=8ea7ae1dd7","voice.mjs?v=8ea7ae1dd7","zulip.mjs?v=8ea7ae1dd7","text.mjs?v=8ea7ae1dd7","zhpinyin.mjs?v=8ea7ae1dd7","bpe.mjs?v=8ea7ae1dd7","store.mjs?v=8ea7ae1dd7","account.mjs?v=8ea7ae1dd7","chrome.mjs?v=8ea7ae1dd7","reads.mjs?v=8ea7ae1dd7","grammar.mjs?v=8ea7ae1dd7","gate.mjs?v=8ea7ae1dd7","turn.mjs?v=8ea7ae1dd7","ratecap.mjs?v=8ea7ae1dd7","voicecontrol.mjs?v=8ea7ae1dd7","vcore.mjs?v=8ea7ae1dd7","dictation.mjs?v=8ea7ae1dd7","i18n.mjs?v=8ea7ae1dd7","recent.mjs?v=8ea7ae1dd7","keywords.mjs?v=8ea7ae1dd7","photos.mjs?v=8ea7ae1dd7","voice_core.wasm?v=8ea7ae1dd7","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
const CACHE = 'shell-' + VERSION, PAGE = './';

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // all or nothing: a page is never kept without the files it needs. A deploy still in progress can answer with the page before: that one is not kept
  const page = await fetch(PAGE, {cache: 'no-store'});
  if (!page.ok || !(await page.clone().text()).includes('?v=' + VERSION)) throw Error('the page is not of version ' + VERSION + ' yet');
  await cache.addAll(FILES);
  await cache.put(PAGE, page);
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('shell-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), base = new URL('./', self.location.href);
  if (e.request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  const path = url.pathname.slice(base.pathname.length);
  if (e.request.mode === 'navigate') { if (path === '' || path === 'index.html') e.respondWith(caches.open(CACHE).then(c => c.match(PAGE)).then(kept => kept ?? fetch(e.request))); return; }
  if (path.includes('/') || !(url.searchParams.has('v') || /^icon-|\.webmanifest$/.test(path))) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request)).then(hit => hit ?? fetch(e.request)));
});
