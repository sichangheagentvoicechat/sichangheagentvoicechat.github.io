/**
 * Service worker (🧑 2026-12-25 "The web app should be a progressive web app"): the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * 🧑 2026-12-25 "I want faster opening", "sometimes a blank screen": the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = '115bd27e31', FILES = ["latency.mjs?v=115bd27e31","playwait.mjs?v=115bd27e31","kws.mjs?v=115bd27e31","app.css?v=115bd27e31","boot.mjs?v=115bd27e31","app.mjs?v=115bd27e31","log.mjs?v=115bd27e31","model.mjs?v=115bd27e31","player.mjs?v=115bd27e31","recorder.mjs?v=115bd27e31","view.mjs?v=115bd27e31","voice.mjs?v=115bd27e31","zulip.mjs?v=115bd27e31","text.mjs?v=115bd27e31","zhpinyin.mjs?v=115bd27e31","bpe.mjs?v=115bd27e31","store.mjs?v=115bd27e31","account.mjs?v=115bd27e31","chrome.mjs?v=115bd27e31","reads.mjs?v=115bd27e31","grammar.mjs?v=115bd27e31","gate.mjs?v=115bd27e31","turn.mjs?v=115bd27e31","ratecap.mjs?v=115bd27e31","voicecontrol.mjs?v=115bd27e31","vcore.mjs?v=115bd27e31","dictation.mjs?v=115bd27e31","i18n.mjs?v=115bd27e31","recent.mjs?v=115bd27e31","keywords.mjs?v=115bd27e31","photos.mjs?v=115bd27e31","voice_core.wasm?v=115bd27e31","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
