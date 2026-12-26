/* 21.0 day look: the switch, what it changes and what it keeps. Run: node test/look-e2e.mjs (Playwright from ~/.claude/playwright) */
import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
const { chromium } = createRequire(pathToFileURL(path.join(os.homedir(), '.claude', 'playwright', 'x.js')))('playwright');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__l={srLesson,get LITE(){return LITE}};';
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (p === '/index.html') b = Buffer.from(b.toString().replace(ANCHOR, () => HOOK + ANCHOR)); r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.json') ? 'application/json' : 'text/javascript' }); r.end(b); }); }).listen(0);
await new Promise(r => srv.on('listening', r));
let fails = 0; const check = (t, ok, d = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok ? '' : '  (' + d + ')')); if (!ok) fails++; };
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1180, height: 760 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
const look = () => p.evaluate(() => ({ lite: document.documentElement.classList.contains('lite'), sheet: !!document.getElementById('litecss'), rules: document.getElementById('litecss')?.sheet.cssRules.length || 0, ls: localStorage.getItem('apond.look'), card: getComputedStyle(document.querySelector('.card') || document.body).backgroundColor, ink: getComputedStyle(document.body).color, tc: document.querySelector('meta[name=theme-color]').content }));
try {
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(1000);
  let l = await look(); check('a new device starts on the night pond: no day sheet', !l.lite && !l.sheet && lum(l.card) < .3, JSON.stringify(l));
  await p.fill('#nm', 'Tester'); await p.click('#newf button:has-text("Hatch my egg")'); await p.waitForTimeout(1200);
  for (let i = 0; i < 12 && !(await p.isVisible('#goSongs')); i++) { await p.keyboard.press('Escape'); const x = await p.$('dialog[open] button'); if (x) await x.click().catch(() => {}); await p.waitForTimeout(400); }
  await p.click('#goIn'); await p.waitForTimeout(300);
  const btn = await p.evaluate(() => [...document.querySelectorAll('#ipb [data-a="look"]')].map(b => b.textContent + ':' + b.getAttribute('aria-pressed')));
  check('How do you play? starts with the Look: Night pond chosen, Day pond not', btn.join() === 'Night pond (glowing):true,Day pond (light):false', btn.join());
  await p.click('#ipb [data-a="look"][data-v="day"]'); await p.waitForTimeout(300); l = await look();
  check('Day pond: the page turns light (a white card, dark ink), its sheet made from the night rules, kept on this device', l.lite && l.sheet && l.rules > 150 && lum(l.card) > .9 && lum(l.ink) < .2 && l.ls === 'day' && l.tc === '#c4f1f1', JSON.stringify(l));
  check('and the switch shows it', await p.evaluate(() => document.querySelector('#ipb [data-a="look"][data-v="day"]').getAttribute('aria-pressed') === 'true'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(1200); l = await look();
  check('it stays day after the page is opened again (set before anything shows)', l.lite && l.sheet && lum(l.card) > .9, JSON.stringify(l));
  for (let i = 0; i < 12 && !(await p.isVisible('#goSongs')); i++) { await p.keyboard.press('Escape'); const x = await p.$('#who button'); if (x) await x.click().catch(() => {}); await p.waitForTimeout(400); }
  await p.click('#goJam'); await p.waitForTimeout(1200); await p.keyboard.press('Escape'); await p.evaluate(() => __l.srLesson('1.1', true)); await p.waitForTimeout(1200);
  const k = await p.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)); const wk = c('#kb .wk'), bk = c('#kb .bk'); return { wk: wk.backgroundImage, bk: bk.backgroundImage, paper: c('body.fp .stf.fpst').backgroundColor, nh: getComputedStyle(document.querySelector('#fpsvg .nh')).fill }; });
  const first = s => s.match(/rgba?\([^)]*\)/)?.[0] || 'rgb(0,0,0)';
  check('the keys: white keys light, black keys still black; the music still dark ink on the same cream paper', lum(first(k.wk)) > .8 && lum(first(k.bk)) < .1 && k.paper === 'rgb(255, 250, 240)' && lum(k.nh) < .3, JSON.stringify(k));
  await p.click('#back').catch(() => {}); await p.waitForTimeout(500); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  for (let i = 0; i < 4 && !(await p.isVisible('#goClo')); i++) { const x = await p.$('#back:visible, #rmap:visible'); if (x) await x.click().catch(() => {}); await p.waitForTimeout(400); }
  await p.click('#goClo'); await p.waitForTimeout(400);
  check('the closet has it too, under For grown-ups', /Look: day \(light\)/.test(await p.textContent('#look')));
  await p.click('#look'); await p.waitForTimeout(300); l = await look();
  check('and switches back to the night pond: the day sheet is gone', !l.lite && !l.sheet && l.ls === 'night' && lum(l.card) < .3 && /night/.test(await p.textContent('#look')), JSON.stringify(l));
  check('no page errors', !errs.length, errs.join(' | '));
} catch (e) { check('the run stopped: ' + e.message.split('\n')[0], false); }
await b.close(); srv.close(); console.log(fails ? fails + ' check(s) failed' : 'all checks passed'); process.exit(fails ? 1 : 0);
