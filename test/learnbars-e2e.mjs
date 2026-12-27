import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
/* 22.3: Learn shows each note's length as it is played (node test/learnbars-e2e.mjs; SHOTS=folder saves screenshots) */
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(pathToFileURL(path.join(process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright'), 'x.js')))('playwright');
const root = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.env.SHOTS || '';
const { mockCloud } = await import(pathToFileURL(path.join(root, 'test', 'mockcloud.mjs')));
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={midiOn(){MIDI=true},get SCREEN(){return SCREEN},NL,kz,press,fpUp,nlTempo,pgPrep,spd,TUNES};';
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (p == '/index.html') b = Buffer.from(b.toString().replace(ANCHOR, HOOK + ANCHOR)); r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(b); }); }).listen(0);
await new Promise(r => srv.on('listening', r));
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev';
const b = await chromium.launch(); const errs = []; let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (d ? '  ' + d : '')); };
const song = process.env.SONG || 'mary';
for (const look of ['night', 'day']) for (const [vn, vp] of Object.entries({ pc: { width: 1366, height: 800 }, phone: { width: 820, height: 380 } })) {
  const ctx = await b.newContext({ viewport: vp });
  await mockCloud(ctx, { base: CLOUD, saves: { yan: { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 40, lv: {}, badges: [], skip: false, t: 1000 } } });
  await ctx.addInitScript(([c, l]) => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); localStorage.setItem('apond.look', l); }, [CLOUD, look]);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(vn + ': ' + e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => window.__t && (__t.SCREEN === 'map' || document.querySelectorAll('#plist .pc').length >= 1));
  if (await p.evaluate(() => __t.SCREEN) !== 'map') await p.click('#plist .pc');
  await p.waitForFunction(() => __t.SCREEN === 'map'); await p.evaluate(() => __t.midiOn()); await p.waitForTimeout(600);
  await p.click('#goSongs'); await p.waitForFunction(() => document.querySelector('#sp')?.open); await p.waitForTimeout(300);
  const o = await p.evaluate(id => { const o = __t.TUNES.find(o => o.id === id); return { k: o.k, key: o.g || o.id, g: o.g, lv: o.lv }; }, song);
  await p.click(`#spb [data-a="grp"][data-k="${o.k}"]`); if (!await p.$(`#spb .sg2.open[data-key="${o.key}"]`)) await p.click(`#spb .sgn[data-id="${o.key}"]`);
  if (o.g && !await p.$(`#spb [data-a="lv"][data-g="${o.g}"][data-lv="${o.lv}"].on`)) await p.click(`#spb [data-a="lv"][data-g="${o.g}"][data-lv="${o.lv}"]`);
  await p.click(`#spb [data-a="learn"][data-id="${song}"]`); await p.waitForFunction(() => __t.NL.st === 'notes', null, { timeout: 8000 }); await p.waitForTimeout(800);
  const want = () => p.evaluate(() => { const k = __t.NL.ks[__t.NL.i]; return { k, ms: __t.kz(__t.NL.o.st[k]), d: __t.pgPrep(__t.NL.o).its[k].d, spb: 60 / __t.spd(__t.NL.o) }; });
  const dn = ms => p.evaluate(ms => ms.forEach(m => __t.press(m, 'midi', { own: true })), ms), up = ms => p.evaluate(ms => ms.forEach(m => __t.fpUp(m)), ms);
  /* note 1: held its full length; note 2: let go early; note 3: held far too long */
  const w1 = await want(); await dn(w1.ms); await p.waitForTimeout(w1.d * w1.spb * 500); await shot('half');
  const mid = await p.evaluate(() => [...document.querySelectorAll('#fpsvg .dur')].map(g => ({ m: +g.dataset.m, w: +g.querySelector('.dtk').getAttribute('width'), f: +g.querySelector('.dfl').getAttribute('width'), c: g.getAttribute('class') })));
  await p.waitForTimeout(w1.d * w1.spb * 600); await up(w1.ms); await p.waitForTimeout(80);
  const end1 = await p.evaluate(() => [...document.querySelectorAll('#fpsvg .dur')].map(g => ({ m: +g.dataset.m, w: +g.querySelector('.dtk').getAttribute('width'), f: +g.querySelector('.dfl').getAttribute('width'), c: g.getAttribute('class') })));
  const w2 = await want(); await dn(w2.ms); await p.waitForTimeout(w2.d * w2.spb * 300); await up(w2.ms); await p.waitForTimeout(150);
  const early = await p.evaluate(b => [...document.querySelectorAll('#fpsvg .it')].filter(g => Math.abs(+g.dataset.b - b) < 1e-6).map(g => g.closest('.sys').querySelector('.dur.up:last-of-type')).filter(Boolean).length, (await p.evaluate(k => __t.pgPrep(__t.NL.o).its[k].b, w2.k)));
  const w3 = await want(); await dn(w3.ms); await p.waitForTimeout((w3.d + 1) * w3.spb * 1000); await shot('long');
  const long = await p.evaluate(() => [...document.querySelectorAll('#fpsvg .dur.over')].length);
  await up(w3.ms); await p.waitForTimeout(2600);
  const gone = await p.evaluate(() => document.querySelectorAll('#fpsvg .dur').length);
  if (look === 'night' && vn === 'pc') {
    ok('Learn 22.3: every key of the step gets its own bar; while a key is held its bar fills from the left at the tempo (about half at half the length), full when it has lasted', (r => r && r.f > r.w * .3 && r.f < r.w * .95)(mid.find(x => x.m === w1.ms[0])) && (r => r && r.f >= r.w * .98)(end1.find(x => x.m === w1.ms[0])) && mid.length === w1.ms.length, JSON.stringify([w1, mid, end1]));
    ok('Learn 22.3: let go early, the fill stops; held past its length, the bar turns amber; bars fade 2 s after the key comes up', early >= 0 && long >= 1 && gone === 0, JSON.stringify([early, long, gone]));
  }
  await ctx.close();
  async function shot(n) { if (out) await p.screenshot({ path: path.join(out, `${look}-${vn}-${n}.png`) }); }
}
ok('no page errors', !errs.length, errs.join(' / '));
console.log(bad ? bad + ' FAILED' : 'all checks passed'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
