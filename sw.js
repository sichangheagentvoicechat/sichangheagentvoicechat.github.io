/**
 * Service worker: the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * For fast opening and no blank screen, the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = 'e2bb60de28', FILES = ["latency.mjs?v=e2bb60de28","playwait.mjs?v=e2bb60de28","kws.mjs?v=e2bb60de28","app.css?v=e2bb60de28","boot.mjs?v=e2bb60de28","app.mjs?v=e2bb60de28","log.mjs?v=e2bb60de28","model.mjs?v=e2bb60de28","player.mjs?v=e2bb60de28","recorder.mjs?v=e2bb60de28","view.mjs?v=e2bb60de28","voice.mjs?v=e2bb60de28","zulip.mjs?v=e2bb60de28","text.mjs?v=e2bb60de28","zhpinyin.mjs?v=e2bb60de28","bpe.mjs?v=e2bb60de28","store.mjs?v=e2bb60de28","account.mjs?v=e2bb60de28","chrome.mjs?v=e2bb60de28","reads.mjs?v=e2bb60de28","grammar.mjs?v=e2bb60de28","gate.mjs?v=e2bb60de28","turn.mjs?v=e2bb60de28","ratecap.mjs?v=e2bb60de28","voicecontrol.mjs?v=e2bb60de28","vcore.mjs?v=e2bb60de28","dictation.mjs?v=e2bb60de28","i18n.mjs?v=e2bb60de28","recent.mjs?v=e2bb60de28","keywords.mjs?v=e2bb60de28","photos.mjs?v=e2bb60de28","voice_core.wasm?v=e2bb60de28","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
