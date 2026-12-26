/* Offline check (12/24): the game opened once online keeps working with the server gone, and a new version is
   picked up when the server is back. Serves the folder under /axolotl-piano/ (like GitHub Pages), with the
   offline worker switched on by window.PP_SW, saves kept off (no PP_CLOUD), and a test player only.
   Run:  PW_HOME=~/.claude/playwright node test/offline-e2e.mjs */
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
const home = process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright');
const { chromium } = createRequire(pathToFileURL(path.join(home, 'x.js')))('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
let fails = 0; const check = (name, ok, info = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + info)); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let build2 = null;                                  /* when set, the server hands out a newer version */
const types = { html: 'text/html', js: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', png: 'image/png', svg: 'image/svg+xml', webmanifest: 'application/manifest+json' };
function serve(port) {
  const socks = new Set();
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (!p.startsWith('/axolotl-piano/')) { r.writeHead(404); return r.end(); }
    p = p.slice('/axolotl-piano/'.length) || 'index.html';
    fs.readFile(path.join(root, p), (e, b) => {
      if (e) { r.writeHead(404); return r.end(); }
      if (build2 && p === 'index.html') b = Buffer.from(b.toString().replace(/window\.PP_BUILD='[^']*';/, `window.PP_BUILD='${build2}';`));
      if (build2 && p === 'version.json') b = Buffer.from(JSON.stringify({ build: build2 }));
      if (build2 && p === 'sw.js') b = Buffer.from(b.toString().replace(/^const BUILD = .*;$/m, `const BUILD = '${build2}';`));
      r.writeHead(200, { 'Content-Type': types[p.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(b);
    });
  });
  srv.on('connection', s => { socks.add(s); s.on('close', () => socks.delete(s)); });
  return new Promise(ok => srv.listen(port, () => ok({ port: srv.address().port, stop: () => new Promise(d => { socks.forEach(s => s.destroy()); srv.close(d); }) })));
}
let S = await serve(0); const port = S.port, url = `http://localhost:${port}/axolotl-piano/`;
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(() => { window.PP_SW = true; try { localStorage.setItem('apond.voice', 'off'); localStorage.setItem('apond.v1', JSON.stringify({ p: { qaoff: { id: 'qaoff', name: 'Tester', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 0, lv: {}, badges: [], skip: false, t: 1 } }, cur: 'qaoff' })); } catch {} });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.goto(url);
const until = async (f, ms = 60000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(f, arg).catch(() => false)) return true; await sleep(300); } return false; };
check('online: the offline worker starts and the map says how much is kept', await until(() => !!navigator.serviceWorker.controller && !document.querySelector('#offl').hidden, 30000), await page.evaluate(() => document.querySelector('#offl')?.outerHTML));
const ready = await until(() => /Ready to play offline/.test(document.querySelector('#offl').textContent), 120000);
const st = await page.evaluate(async () => { const ks = await caches.keys(); const n = {}; for (const k of ks) n[k] = (await (await caches.open(k)).keys()).length; return { ks: n, badge: document.querySelector('#offl').textContent }; });
check('everything is kept (the game, 59 recordings, the fonts) and the map says "Ready to play offline"', ready && Object.entries(st.ks).some(([k, v]) => k.startsWith('apond-media-') && v >= 59) && Object.entries(st.ks).some(([k, v]) => k.startsWith('apond-fonts-') && v >= 2), JSON.stringify(st));

/* the server goes away: the game must still load and play */
await S.stop();
await page.reload();
check('offline: the game loads with the server gone, and the player is there', await until(() => !!document.querySelector('#plist .pc, #s-map.on'), 20000), errs.join(' | '));
const fontOk = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check("16px 'Baloo 2'") && [...document.fonts].some(f => f.family.includes('Baloo') && f.status === 'loaded'); });
check('offline: the fonts come from the device', fontOk);
if (await page.$('#plist .pc')) await page.click('#plist .pc');
await until(() => document.querySelector('#s-map.on'), 10000);
check('offline: the map still shows "Ready to play offline"', await until(() => /Ready to play offline/.test(document.querySelector('#offl').textContent) && !document.querySelector('#offl').hidden, 15000));
await page.click('#goSongs'); await sleep(600);      /* Songs has its own button on the map (16.1) */
await page.evaluate(() => { localStorage.setItem('apond.sound', 'piano'); });
const snd = await page.evaluate(async () => { const r = await fetch('piano/C4.mp3').catch(() => null); const v = await fetch('voice/index.json').catch(() => null); return { piano: r?.ok && (await r.arrayBuffer()).byteLength > 1000, voice: v?.ok }; });
check('offline: the grand piano and voice recordings are there', snd.piano && snd.voice, JSON.stringify(snd));
await until(() => document.querySelector('#sp').open);
await page.click('#spb .sgn[data-id="rocky"]'); await page.click('#spb [data-a="listen"][data-id="rocky"]'); await sleep(1500);
check('offline: a song from the shelf plays', await page.evaluate(() => /Stop song/.test(document.querySelector('#fsong').textContent)));
await page.click('#fsong'); await sleep(200);
check('offline: no script errors', !errs.length, errs.join(' | '));

/* back online with a newer version: the device takes it */
build2 = '2099-01-01 00:00';
S = await serve(port);
await page.reload(); await sleep(1500);
check('back online, a reload brings the new version (the page is not stuck on the kept copy)', await until(() => window.PP_BUILD === '2099-01-01 00:00', 20000), await page.evaluate(() => window.PP_BUILD));
check('and the worker is replaced by the new one, with the old copy of the game cleared away', await until(async () => { const ks = await caches.keys(); return ks.includes('apond-core-2099-01-01 00:00') && ks.filter(k => k.startsWith('apond-core-')).length === 1; }, 30000), JSON.stringify(await page.evaluate(() => caches.keys())));
await b.close(); await S.stop();
console.log(fails ? fails + ' check(s) failed' : 'all checks passed'); process.exit(fails ? 1 : 0);
