import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
/* 22.2: the Night pond / Day pond button on the map and on the play bar (node test/lookbtn-e2e.mjs; SHOTS=folder saves screenshots) */
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(pathToFileURL(path.join(process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright'), 'x.js')))('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.env.SHOTS || '', shot = (p, f) => out ? p.screenshot({ path: path.join(out, f) }) : null;
const { mockCloud } = await import(pathToFileURL(path.join(root, 'test', 'mockcloud.mjs')));
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={midiOn(){MIDI=true},get SCREEN(){return SCREEN},get CS(){return CS},get LITE(){return LITE}};';
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (p == '/index.html') b = Buffer.from(b.toString().replace(ANCHOR, HOOK + ANCHOR)); r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(b); }); }).listen(0);
await new Promise(r => srv.on('listening', r));
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev';
const b = await chromium.launch(); const errs = []; let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (d ? '  ' + d : '')); };
for (const [vn, vp] of Object.entries({ pc: { width: 1366, height: 800 }, phone: { width: 820, height: 380 } })) {
  const ctx = await b.newContext({ viewport: vp });
  await mockCloud(ctx, { base: CLOUD, saves: { yan: { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 40, lv: {}, badges: [], skip: false, t: 1000 } } });
  await ctx.addInitScript(c => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); }, CLOUD);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(vn + ': ' + e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => window.__t && (__t.SCREEN === 'map' || document.querySelectorAll('#plist .pc').length >= 1));
  if (await p.evaluate(() => __t.SCREEN) !== 'map') await p.click('#plist .pc');
  await p.waitForFunction(() => __t.SCREEN === 'map'); await p.evaluate(() => __t.midiOn()); await p.waitForTimeout(900);
  const keys0 = await p.evaluate(() => [...document.querySelectorAll('#s-map [data-mk]')].map(e => e.dataset.mk + '=' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 14)).join(' | '));
  await shot(p, `${vn}-map-night.png`);
  await p.click('#s-map .lkb'); await p.waitForTimeout(400);
  const st1 = await p.evaluate(() => ({ lite: __t.LITE, cls: document.documentElement.classList.contains('lite'), saved: localStorage.getItem('apond.look'), lab: document.querySelector('#s-map .lkb').getAttribute('aria-label'), badge: document.querySelector('#s-map .lkb').dataset.mk || null }));
  const keys1 = await p.evaluate(() => [...document.querySelectorAll('#s-map [data-mk]')].map(e => e.dataset.mk + '=' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 14)).join(' | '));
  await shot(p, `${vn}-map-day.png`);
  ok(`${vn}: the map's sun button turns Day pond on at once and saves it; it carries no key badge; the map keys are unchanged`, st1.lite && st1.cls && st1.saved === 'day' && st1.lab === 'Night pond' && !st1.badge && keys0 === keys1, JSON.stringify([st1, keys0]));
  /* in a mode: Cascade, mid-round */
  await p.click('#goSR'); await p.waitForFunction(() => document.querySelector('#sp')?.open); await p.click('#sp [data-a="cascade"]'); await p.waitForFunction(() => __t.CS.on); await p.waitForTimeout(3500);
  const c0 = await p.evaluate(() => ({ n: __t.CS.notes.length, sp: __t.CS.sp, t: __t.CS.t }));
  const vis = await p.evaluate(() => { const b = [...document.querySelectorAll('.lkb')].find(x => x.offsetParent); const r = b?.getBoundingClientRect(); return b ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) } : null; });
  await shot(p, `${vn}-cascade-day.png`);
  await p.evaluate(() => [...document.querySelectorAll('.lkb')].find(x => x.offsetParent).click()); await p.waitForTimeout(500);
  const c1 = await p.evaluate(() => ({ on: __t.CS.on, n: __t.CS.notes.length, t: __t.CS.t, lite: __t.LITE, saved: localStorage.getItem('apond.look') }));
  await shot(p, `${vn}-cascade-night.png`);
  ok(`${vn}: in Cascade the button is on the play bar and flips back to Night pond without stopping the round`, vis && c1.on && !c1.lite && c1.saved === 'night' && c1.t > c0.t, JSON.stringify([vis, c0, c1]));
  await ctx.close();
}
ok('no page errors', !errs.length, errs.join(' / '));
console.log(bad ? bad + ' FAILED' : 'all checks passed'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
