/**
 * Service worker (🧑 2026-12-25 "The web app should be a progressive web app"): the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * 🧑 2026-12-25 "I want faster opening", "sometimes a blank screen": the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = '83cb943710', FILES = ["latency.mjs?v=83cb943710","playwait.mjs?v=83cb943710","kws.mjs?v=83cb943710","app.css?v=83cb943710","boot.mjs?v=83cb943710","app.mjs?v=83cb943710","log.mjs?v=83cb943710","model.mjs?v=83cb943710","player.mjs?v=83cb943710","recorder.mjs?v=83cb943710","view.mjs?v=83cb943710","voice.mjs?v=83cb943710","zulip.mjs?v=83cb943710","text.mjs?v=83cb943710","zhpinyin.mjs?v=83cb943710","bpe.mjs?v=83cb943710","store.mjs?v=83cb943710","account.mjs?v=83cb943710","chrome.mjs?v=83cb943710","reads.mjs?v=83cb943710","grammar.mjs?v=83cb943710","gate.mjs?v=83cb943710","turn.mjs?v=83cb943710","ratecap.mjs?v=83cb943710","voicecontrol.mjs?v=83cb943710","vcore.mjs?v=83cb943710","dictation.mjs?v=83cb943710","i18n.mjs?v=83cb943710","recent.mjs?v=83cb943710","keywords.mjs?v=83cb943710","photos.mjs?v=83cb943710","voice_core.wasm?v=83cb943710","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
