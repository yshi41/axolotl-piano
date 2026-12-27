/* Piano Pond offline: keeps the game, its piano and voice recordings and its fonts on the device, so it plays
   with no internet once it has been opened online. tools/stamp.mjs writes BUILD, MEDIA_V and MEDIA below.
   - the page itself (index.html) comes from the network first, so a new version shows up as soon as there is a
     connection; with none (or a very slow one) the saved copy is used
   - recordings and fonts come from the saved copy first; they are fetched in the background after the first visit
   - the save service and version.json are never kept: they always go to the network
   - the scanner (scan/) is never kept either; its pages get the cross-origin isolation headers GitHub Pages cannot send,
     so its music reader may use every core (17.0) */
const BUILD = '2026-12-27 17:05';
const MEDIA_V = '1dd2245f103b';
const MEDIA = ["piano/A0.mp3","piano/A1.mp3","piano/A2.mp3","piano/A3.mp3","piano/A4.mp3","piano/A5.mp3","piano/A6.mp3","piano/A7.mp3","piano/C1.mp3","piano/C2.mp3","piano/C3.mp3","piano/C4.mp3","piano/C5.mp3","piano/C6.mp3","piano/C7.mp3","piano/C8.mp3","piano/Ds1.mp3","piano/Ds2.mp3","piano/Ds3.mp3","piano/Ds4.mp3","piano/Ds5.mp3","piano/Ds6.mp3","piano/Ds7.mp3","piano/Fs1.mp3","piano/Fs2.mp3","piano/Fs3.mp3","piano/Fs4.mp3","piano/Fs5.mp3","piano/Fs6.mp3","piano/Fs7.mp3","voice/abc.mp3","voice/bass1.mp3","voice/beats.mp3","voice/bswim.mp3","voice/buns.mp3","voice/c.mp3","voice/catch1.mp3","voice/chord.mp3","voice/cmaj.mp3","voice/de.mp3","voice/dyn.mp3","voice/fam.mp3","voice/fgab.mp3","voice/free.mp3","voice/gfmaj.mp3","voice/half.mp3","voice/hilo.mp3","voice/index.json","voice/mary.mp3","voice/mood.mp3","voice/n-a.mp3","voice/n-as.mp3","voice/n-b.mp3","voice/n-c.mp3","voice/n-cs.mp3","voice/n-d.mp3","voice/n-ds.mp3","voice/n-e.mp3","voice/n-f.mp3","voice/n-fs.mp3","voice/n-g.mp3","voice/n-gs.mp3","voice/ode.mp3","voice/sharp.mp3","voice/staff.mp3","voice/star.mp3","voice/step.mp3","voice/tap.mp3","voice/treb1.mp3","voice/treb2.mp3","voice/tswim.mp3"];
const CORE = ['./', 'index.html', 'ear.js', 'midi.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Luckiest+Guy&family=Nunito:wght@500;700;800&family=Noto+Music&display=swap';
const CC = 'apond-core-' + BUILD, MC = 'apond-media-' + MEDIA_V, FC = 'apond-fonts-1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CC).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('apond-') && ![CC, MC, FC].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()).then(() => { fill(); }));
});

/* how much is kept, told to every open page */
let filling = null;
async function status() {
  const m = await caches.open(MC), f = await caches.open(FC);
  let have = 0; for (const u of MEDIA) if (await m.match(u)) have++;
  const fonts = !!(await f.match(FONTS));
  return { t: 'offline', have: have + (fonts ? 1 : 0), total: MEDIA.length + 1, ready: have === MEDIA.length && fonts, build: BUILD };
}
async function tell(s) { s = s || await status(); (await self.clients.matchAll({ includeUncontrolled: true })).forEach(c => c.postMessage(s)); return s; }
function fill() {
  return filling ||= (async () => {
    const m = await caches.open(MC), f = await caches.open(FC);
    let n = 0;
    for (const u of MEDIA) {
      if (!(await m.match(u))) { try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await m.put(u, r); } catch {} }
      if (++n % 4 === 0) await tell();
    }
    if (!(await f.match(FONTS))) {
      try {
        const r = await fetch(FONTS, { mode: 'cors' });
        if (r.ok) {
          const css = await r.clone().text();
          const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(x => x[1]);
          for (const u of urls) { if (!(await f.match(u))) { const q = await fetch(u, { mode: 'cors' }); if (q.ok) await f.put(u, q); } }
          await f.put(FONTS, r);
        }
      } catch {}
    }
    return tell();
  })().finally(() => { filling = null; });
}
self.addEventListener('message', e => {
  if (e.data?.t !== 'status') return;
  e.waitUntil(status().then(s => { e.source?.postMessage(s); if (!s.ready) return fill(); }));
});

function isolate(r) {
  if (!r || r.type === 'opaque' || r.status === 0) return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
const timeout = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('slow')), ms))]);
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (u.origin === location.origin) {
    const p = u.pathname.slice(new URL(self.registration.scope).pathname.length);
    if (p === 'version.json' || p === 'sw.js') return;
    if (/^scan\//.test(p)) {                    /* the scanner (17.0): always the network, never kept here (its music reader */
      e.respondWith(fetch(q).then(isolate));    /* keeps its own models); sent cross-origin isolated, which GitHub Pages */
      return;                                   /* cannot do, so the reader may use every core */
    }
    if (/^(piano|voice)\//.test(p)) {           /* recordings: the saved copy first */
      e.respondWith(caches.open(MC).then(async c => (await c.match(p)) || fetch(q).then(r => { if (r.ok) c.put(p, r.clone()); return r; })));
      return;
    }
    const key = q.mode === 'navigate' || p === '' || p === 'index.html' ? 'index.html' : p;
    e.respondWith((async () => {                /* the game: the network first, the saved copy without one */
      const c = await caches.open(CC);
      try { const r = await timeout(fetch(q, { cache: 'no-cache' }), q.mode === 'navigate' ? 6000 : 8000); if (r.ok && (CORE.includes(key))) c.put(key, r.clone()); return r; }
      catch (err) { const r = (await c.match(key)) || (await caches.match(key)); if (r) return r; throw err; }
    })());
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FC).then(async c => (await c.match(q.url)) || fetch(q).then(r => { if (r.ok || r.type === 'opaque') c.put(q.url, r.clone()); return r; })));
  }
});
