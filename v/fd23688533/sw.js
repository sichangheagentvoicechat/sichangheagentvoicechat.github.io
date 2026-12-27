/**
 * Service worker (🧑 2026-12-25 "The web app should be a progressive web app"): the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * 🧑 2026-12-25 "I want faster opening", "sometimes a blank screen": the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = 'fd23688533', FILES = ["latency.mjs?v=fd23688533","playwait.mjs?v=fd23688533","kws.mjs?v=fd23688533","app.css?v=fd23688533","boot.mjs?v=fd23688533","app.mjs?v=fd23688533","log.mjs?v=fd23688533","model.mjs?v=fd23688533","player.mjs?v=fd23688533","recorder.mjs?v=fd23688533","view.mjs?v=fd23688533","voice.mjs?v=fd23688533","zulip.mjs?v=fd23688533","text.mjs?v=fd23688533","zhpinyin.mjs?v=fd23688533","bpe.mjs?v=fd23688533","store.mjs?v=fd23688533","account.mjs?v=fd23688533","chrome.mjs?v=fd23688533","reads.mjs?v=fd23688533","grammar.mjs?v=fd23688533","gate.mjs?v=fd23688533","turn.mjs?v=fd23688533","ratecap.mjs?v=fd23688533","voicecontrol.mjs?v=fd23688533","vcore.mjs?v=fd23688533","dictation.mjs?v=fd23688533","i18n.mjs?v=fd23688533","recent.mjs?v=fd23688533","keywords.mjs?v=fd23688533","photos.mjs?v=fd23688533","voice_core.wasm?v=fd23688533","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
