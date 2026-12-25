/**
 * Service worker (🧑 2026-12-25 "The web app should be a progressive web app"): the installed app opens without a connection, or on a very slow one, from the files of its last version.
 * It never decides which version runs: the page is asked from the network first, and the live update (`version.txt`, `index.html?t=`), Zulip, the relay, the old versions under `v/`
 * and the keyword models (kept by `kws.mjs`) go past it untouched. Files with a content hash (`?v=`) never change, so those come from the cache.
 */
const VERSION = '536747464c', FILES = ["latency.mjs?v=536747464c","playwait.mjs?v=536747464c","kws.mjs?v=536747464c","app.css?v=536747464c","boot.mjs?v=536747464c","app.mjs?v=536747464c","log.mjs?v=536747464c","model.mjs?v=536747464c","player.mjs?v=536747464c","recorder.mjs?v=536747464c","view.mjs?v=536747464c","voice.mjs?v=536747464c","zulip.mjs?v=536747464c","text.mjs?v=536747464c","zhpinyin.mjs?v=536747464c","bpe.mjs?v=536747464c","store.mjs?v=536747464c","account.mjs?v=536747464c","chrome.mjs?v=536747464c","reads.mjs?v=536747464c","grammar.mjs?v=536747464c","gate.mjs?v=536747464c","turn.mjs?v=536747464c","ratecap.mjs?v=536747464c","voicecontrol.mjs?v=536747464c","vcore.mjs?v=536747464c","dictation.mjs?v=536747464c","i18n.mjs?v=536747464c","recent.mjs?v=536747464c","keywords.mjs?v=536747464c","voice_core.wasm?v=536747464c","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];   // filled in by build.mjs
const CACHE = 'shell-' + VERSION, PAGE = './', PAGE_WAIT_MS = 4000;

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
  if (e.request.mode === 'navigate') { if (path === '' || path === 'index.html') e.respondWith(page(e.request)); return; }
  if (path.includes('/') || !(url.searchParams.has('v') || /^icon-|\.webmanifest$/.test(path))) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request)).then(hit => hit ?? fetch(e.request)));
});

/** The page from the network; its kept copy when that fails or takes too long. */
async function page(request) {
  const live = fetch(request), kept = await caches.open(CACHE).then(c => c.match(PAGE));
  if (!kept) return live;
  const ok = live.then(r => r.ok ? r : kept, () => kept);
  return Promise.race([ok, new Promise(res => setTimeout(res, PAGE_WAIT_MS, kept))]);
}
