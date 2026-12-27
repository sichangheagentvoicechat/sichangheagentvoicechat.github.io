/**
 * Service worker (🧑 2026-12-25 "The web app should be a progressive web app"): the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * 🧑 2026-12-25 "I want faster opening", "sometimes a blank screen": the page opens from its kept copy at once. A newer version arrives as in any open page, through the live update; this worker
 * is itself fetched anew at each opening, so also a version that cannot start is replaced by the next opening. The live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = 'c80445f33d', FILES = ["latency.mjs?v=c80445f33d","playwait.mjs?v=c80445f33d","kws.mjs?v=c80445f33d","app.css?v=c80445f33d","boot.mjs?v=c80445f33d","app.mjs?v=c80445f33d","log.mjs?v=c80445f33d","model.mjs?v=c80445f33d","player.mjs?v=c80445f33d","recorder.mjs?v=c80445f33d","view.mjs?v=c80445f33d","voice.mjs?v=c80445f33d","zulip.mjs?v=c80445f33d","text.mjs?v=c80445f33d","zhpinyin.mjs?v=c80445f33d","bpe.mjs?v=c80445f33d","store.mjs?v=c80445f33d","account.mjs?v=c80445f33d","chrome.mjs?v=c80445f33d","reads.mjs?v=c80445f33d","grammar.mjs?v=c80445f33d","gate.mjs?v=c80445f33d","turn.mjs?v=c80445f33d","ratecap.mjs?v=c80445f33d","voicecontrol.mjs?v=c80445f33d","vcore.mjs?v=c80445f33d","dictation.mjs?v=c80445f33d","i18n.mjs?v=c80445f33d","recent.mjs?v=c80445f33d","keywords.mjs?v=c80445f33d","voice_core.wasm?v=c80445f33d","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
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
