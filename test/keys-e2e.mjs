/* The piano-key shortcuts (20.4, 21.4) on every screen that has them, with a stand-in USB keyboard: each badge a different
   key, each black key clicks the button with its badge (the click is caught before it does anything), no badges behind the
   input panel, and every shortcut key is on the 32, 44, 49 and 88-key pianos. Night and Day looks, computer and phone sizes.
     node test/keys-e2e.mjs        SHOTS=folder also saves screenshots */
import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
const { chromium } = createRequire(pathToFileURL(path.join(os.homedir(), '.claude', 'playwright', 'x.js')))('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.env.SHOTS || '';
const { mockCloud } = await import(pathToFileURL(path.join(root, 'test', 'mockcloud.mjs')));
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={midiOn(){MIDI=true},press,get SCREEN(){return SCREEN},get MK(){return MK},get G(){return G},KB,MKB,MKN,KLO,KSZ,show};';
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (p == '/index.html') b = Buffer.from(b.toString().replace(ANCHOR, HOOK + ANCHOR)); r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(b); }); }).listen(0);
await new Promise(r => srv.on('listening', r));
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev';
const b = await chromium.launch();
let bad = 0; const ok = (name, c, d = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + (d ? '  ' + d : '')); };
const VPS = { pc: { width: 1366, height: 800 }, phone: { width: 820, height: 380 } };
for (const look of ['night', 'day']) for (const [vn, vp] of Object.entries(VPS)) {
  const ctx = await b.newContext({ viewport: vp });
  await mockCloud(ctx, { base: CLOUD, saves: { yan: { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 40, lv: {}, badges: [], skip: false, t: 1000 } } });
  await ctx.addInitScript(([c, look]) => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); localStorage.setItem('apond.look', look); }, [CLOUD, look]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const url = `http://localhost:${srv.address().port}/`;
  const toMap = async () => { await p.goto(url); await p.waitForFunction(() => window.__t && (__t.SCREEN === 'map' || document.querySelectorAll('#plist .pc').length >= 1)); await p.evaluate(() => __t.midiOn()); await p.waitForTimeout(300); if (await p.evaluate(() => __t.SCREEN) !== 'map') await p.click('#plist .pc'); await p.waitForFunction(() => __t.SCREEN === 'map'); await p.waitForTimeout(900); };
  const STATES = {
    prof: async () => { await toMap(); await p.click('#goProf'); await p.waitForFunction(() => __t.SCREEN === 'prof'); },
    map: toMap,
    closet: async () => { await toMap(); await p.click('#goClo'); await p.waitForFunction(() => __t.SCREEN === 'clo'); },
    songs: async () => { await toMap(); await p.click('#goSongs'); await p.waitForFunction(() => document.querySelector('#sp')?.open); },
    sight: async () => { await toMap(); await p.click('#goSR'); await p.waitForFunction(() => document.querySelector('#sp')?.open); },
    rhythm: async () => { await toMap(); await p.click('#goRh'); await p.waitForFunction(() => document.querySelector('#sp')?.open); },
    tools: async () => { await toMap(); await p.click('#s-map .ttopen, #s-map .tt'); await p.waitForFunction(() => document.querySelector('#tp')?.open); },
    usbpanel: async () => { await toMap(); await p.click('#goIn'); await p.waitForFunction(() => document.querySelector('#ip')?.open); },
  };
  for (const [sn, go] of Object.entries(STATES)) {
    await go(); await p.waitForTimeout(900);
    const bs = await p.evaluate(() => [...document.querySelectorAll('[data-mk]')].map((b, i) => { b.dataset.probe = i; return { k: b.dataset.mk, i, t: (b.getAttribute('aria-label') || b.textContent).trim().replace(/\s+/g, ' ').slice(0, 24) }; }));
    if (out) await p.screenshot({ path: `${out}/${look}-${vn}-${sn}.png` });
    if (sn === 'usbpanel') { ok(`${look} ${vn} ${sn}: the panel keeps its own keys, no badges`, bs.length === 0, JSON.stringify(bs)); continue; }
    const keys = bs.map(x => x.k);
    ok(`${look} ${vn} ${sn}: ${bs.length} badges, each a different key`, bs.length > 0 && new Set(keys).size === keys.length, bs.map(x => x.k + '=' + x.t).join(' | '));
    if (look !== 'night') continue;
    const wrong = [];
    for (const x of bs) {
      const m = await p.evaluate(k => __t.MKB[__t.MKN.indexOf(k)], x.k);
      await p.evaluate(() => { window.__hit = null; window.__cap = e => { const el = e.target.closest('[data-probe]'); window.__hit = el ? +el.dataset.probe : 'other:' + (e.target.id || e.target.className); e.stopImmediatePropagation(); e.preventDefault(); }; addEventListener('click', __cap, true); });
      await p.waitForTimeout(700); await p.evaluate(m => __t.press(m, 'midi', { own: true }), m); await p.waitForTimeout(150);
      const hit = await p.evaluate(() => { removeEventListener('click', __cap, true); return __hit; });
      if (hit !== x.i) wrong.push(`${x.k}(${m}) badge "${x.t}" -> ${hit}`);
    }
    ok(`${look} ${vn} ${sn}: every badge key clicks the button with its badge`, !wrong.length, wrong.join('; '));
  }
  ok(`${look} ${vn}: no page errors`, !errs.length, errs.join(' / '));
  await ctx.close();
}
/* every shortcut key is on every piano size */
{ const ctx = await b.newContext(); const p = await ctx.newPage(); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__t);
  const r = await p.evaluate(() => __t.KSZ.map(k => ({ k, lo: __t.KLO[k], hi: __t.KLO[k] + k - 1, miss: __t.MKB.filter(m => m < __t.KLO[k] || m > __t.KLO[k] + k - 1).concat([59, 60, 62, 64].filter(m => m < __t.KLO[k] || m > __t.KLO[k] + k - 1)) })));
  ok('every shortcut key (and B, Middle C, D, E) is on the 32, 44, 49 and 88-key pianos', r.every(x => !x.miss.length), JSON.stringify(r));
  const clash = await p.evaluate(() => __t.MKB.filter(m => [59, 60, 62, 64].includes(m)));
  ok('no black-key shortcut is also OK/back/move', !clash.length);
  await ctx.close(); }
console.log(bad ? bad + ' check(s) failed' : 'all checks passed'); process.exitCode = bad ? 1 : 0;
await b.close(); srv.close();
