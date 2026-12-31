/**
 * Service worker: the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * For fast opening and no blank screen, the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = 'fa8d383750', FILES = ["latency.mjs?v=fa8d383750","playwait.mjs?v=fa8d383750","kws.mjs?v=fa8d383750","app.css?v=fa8d383750","boot.mjs?v=fa8d383750","app.mjs?v=fa8d383750","log.mjs?v=fa8d383750","model.mjs?v=fa8d383750","player.mjs?v=fa8d383750","recorder.mjs?v=fa8d383750","view.mjs?v=fa8d383750","voice.mjs?v=fa8d383750","zulip.mjs?v=fa8d383750","text.mjs?v=fa8d383750","zhpinyin.mjs?v=fa8d383750","bpe.mjs?v=fa8d383750","store.mjs?v=fa8d383750","account.mjs?v=fa8d383750","chrome.mjs?v=fa8d383750","reads.mjs?v=fa8d383750","grammar.mjs?v=fa8d383750","gate.mjs?v=fa8d383750","turn.mjs?v=fa8d383750","ratecap.mjs?v=fa8d383750","voicecontrol.mjs?v=fa8d383750","vcore.mjs?v=fa8d383750","dictation.mjs?v=fa8d383750","i18n.mjs?v=fa8d383750","recent.mjs?v=fa8d383750","keywords.mjs?v=fa8d383750","photos.mjs?v=fa8d383750","voice_core.wasm?v=fa8d383750","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
