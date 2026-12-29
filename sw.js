/**
 * Service worker: the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * For fast opening and no blank screen, the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = 'b196195976', FILES = ["latency.mjs?v=b196195976","playwait.mjs?v=b196195976","kws.mjs?v=b196195976","app.css?v=b196195976","boot.mjs?v=b196195976","app.mjs?v=b196195976","log.mjs?v=b196195976","model.mjs?v=b196195976","player.mjs?v=b196195976","recorder.mjs?v=b196195976","view.mjs?v=b196195976","voice.mjs?v=b196195976","zulip.mjs?v=b196195976","text.mjs?v=b196195976","zhpinyin.mjs?v=b196195976","bpe.mjs?v=b196195976","store.mjs?v=b196195976","account.mjs?v=b196195976","chrome.mjs?v=b196195976","reads.mjs?v=b196195976","grammar.mjs?v=b196195976","gate.mjs?v=b196195976","turn.mjs?v=b196195976","ratecap.mjs?v=b196195976","voicecontrol.mjs?v=b196195976","vcore.mjs?v=b196195976","dictation.mjs?v=b196195976","i18n.mjs?v=b196195976","recent.mjs?v=b196195976","keywords.mjs?v=b196195976","photos.mjs?v=b196195976","voice_core.wasm?v=b196195976","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
