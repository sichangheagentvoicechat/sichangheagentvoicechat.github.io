/**
 * Service worker: the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * For fast opening and no blank screen, the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = '75387d283b', FILES = ["latency.mjs?v=75387d283b","playwait.mjs?v=75387d283b","kws.mjs?v=75387d283b","app.css?v=75387d283b","boot.mjs?v=75387d283b","app.mjs?v=75387d283b","log.mjs?v=75387d283b","model.mjs?v=75387d283b","player.mjs?v=75387d283b","recorder.mjs?v=75387d283b","view.mjs?v=75387d283b","voice.mjs?v=75387d283b","zulip.mjs?v=75387d283b","text.mjs?v=75387d283b","zhpinyin.mjs?v=75387d283b","bpe.mjs?v=75387d283b","store.mjs?v=75387d283b","account.mjs?v=75387d283b","chrome.mjs?v=75387d283b","reads.mjs?v=75387d283b","grammar.mjs?v=75387d283b","gate.mjs?v=75387d283b","turn.mjs?v=75387d283b","ratecap.mjs?v=75387d283b","voicecontrol.mjs?v=75387d283b","vcore.mjs?v=75387d283b","dictation.mjs?v=75387d283b","i18n.mjs?v=75387d283b","recent.mjs?v=75387d283b","keywords.mjs?v=75387d283b","photos.mjs?v=75387d283b","voice_core.wasm?v=75387d283b","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
