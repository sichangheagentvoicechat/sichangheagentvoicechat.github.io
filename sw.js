/**
 * Service worker (🧑 2026-12-25 "The web app should be a progressive web app"): the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * 🧑 2026-12-25 "I want faster opening", "sometimes a blank screen": the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = '4939175aca', FILES = ["latency.mjs?v=4939175aca","playwait.mjs?v=4939175aca","kws.mjs?v=4939175aca","app.css?v=4939175aca","boot.mjs?v=4939175aca","app.mjs?v=4939175aca","log.mjs?v=4939175aca","model.mjs?v=4939175aca","player.mjs?v=4939175aca","recorder.mjs?v=4939175aca","view.mjs?v=4939175aca","voice.mjs?v=4939175aca","zulip.mjs?v=4939175aca","text.mjs?v=4939175aca","zhpinyin.mjs?v=4939175aca","bpe.mjs?v=4939175aca","store.mjs?v=4939175aca","account.mjs?v=4939175aca","chrome.mjs?v=4939175aca","reads.mjs?v=4939175aca","grammar.mjs?v=4939175aca","gate.mjs?v=4939175aca","turn.mjs?v=4939175aca","ratecap.mjs?v=4939175aca","voicecontrol.mjs?v=4939175aca","vcore.mjs?v=4939175aca","dictation.mjs?v=4939175aca","i18n.mjs?v=4939175aca","recent.mjs?v=4939175aca","keywords.mjs?v=4939175aca","photos.mjs?v=4939175aca","voice_core.wasm?v=4939175aca","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
