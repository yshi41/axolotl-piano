/* XP from the modes (24.0, Yan 12/31 "Make Piano Pond pay"): Recital, Learn, the sight-reading and rhythm lessons, Weak notes
   and Cascade add XP to the player, as the old levels do, so Crystal Points pays for them. 1 XP for every 3 notes right, 5 more
   for a piece played through, a passed lesson or a round done; nothing for Listen, Sheet music or Free play. The XP shows on the
   end card only, and the save sent to the save service carries it. Only the test player (yan) is used, with a stand-in service.

     node test/xp-e2e.mjs     (PW_HOME as for ear-e2e.mjs) */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mockCloud } from './mockcloud.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright');
const { chromium } = createRequire(pathToFileURL(path.join(PW, 'x.js')))('playwright');
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev', sleep = ms => new Promise(r => setTimeout(r, ms));
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={press,get G(){return G},get P(){return P},get SCREEN(){return SCREEN},TUNES,PB,RT,SM,NL,SR,CS,MD,PG,kz,rtJudge,nlJudge,srGet,srPut,CS_ORDER,modeOn,pgPrep,ppEarn,XP_PER,XP_DONE};';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!html.includes(ANCHOR)) throw new Error('boot line changed');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(p === '/index.html' ? html.replace(ANCHOR, () => HOOK + ANCHOR) : fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let failed = 0, n = 0; const check = (t, ok, d = '') => { n++; if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${t}${ok || !d ? '' : '  (' + d + ')'}`); };

try {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 760 } });
  const yan = { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 40, shells: 0, lv: {}, badges: [], skip: true, t: 1000 };
  const { store, calls } = await mockCloud(ctx, { base: CLOUD, saves: { yan } });
  await ctx.addInitScript(c => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); }, CLOUD);
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', e => { errs.push(e.message); console.log('     page error: ' + e.stack.slice(0, 400)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForSelector('#plist .pc'); await page.click('#plist .pc');
  const ev = (f, a) => page.evaluate(f, a), until = (f, a, ms = 9000) => page.waitForFunction(f, a, { timeout: ms, polling: 30 }).then(() => true, () => false);
  const xp = () => ev(() => __t.P.xp), cardText = () => ev(() => document.querySelector('#mend')?.textContent || document.querySelector('#csend')?.textContent || '');
  const card = re => until(s => new RegExp(s).test(document.querySelector('#mend')?.textContent || document.querySelector('#csend')?.textContent || ''), re.source);
  const map = async () => { if (await ev(() => __t.SCREEN !== 'map')) { await ev(() => document.querySelector(__t.SCREEN === 'res' ? '#rmap' : '#back').click()); await until(() => __t.SCREEN === 'map'); } };
  const open = async (from, sel) => { await map(); await page.click(from); await until(() => document.querySelector('#sp').open);
    await ev(sel => { const [k, a, id] = sel.split(':'), b = document.createElement('button'); const real = k === 'song' ? null : document.querySelector(sel); if (real) { real.disabled = false; return real.click(); } b.dataset.a = a; b.dataset.id = id; document.querySelector('#spb').append(b); b.click(); }, sel); };
  const seed = (key, v) => ev(([k, v]) => v == null ? localStorage.removeItem('apond.' + k + '.yan') : localStorage.setItem('apond.' + k + '.yan', JSON.stringify(v)), [key, v]);
  const gained = async (t, f, want, re) => { const a = await xp(); await f(); const ok = await card(re); await sleep(150); const b = await xp(), c = await cardText();
    check(`${t}: +${want} XP, shown on the card`, ok && b - a === want && (want ? c.includes(`+${want} XP`) : !/XP/.test(c)), JSON.stringify({ before: a, after: b, card: c.slice(0, 200) })); };

  check('the rule: 1 XP for every 3 notes right, 5 for a piece, lesson or round done', await ev(() => __t.XP_PER === 3 && __t.XP_DONE === 5));

  /* Cascade: a round of 30 bubbles */
  const CA = '#spb [data-a="cascade"]', csFin = ok => ev(ok => { const C = __t.CS; C.notes.forEach(n => n.el?.remove()); C.notes.length = 0; C.t = C.lead + 5; C.lastAdd = C.t - 5; C.sp = 30; C.n = C.r0n + 30; C.ok = C.r0ok + ok; C.hold = 16; }, ok);
  await open('#goSR', CA); await until(() => __t.CS.on);
  await gained('Cascade round done, 30 of 30', () => csFin(30), 15, /Round done/);
  await page.click('#csend [data-a="again"]'); await until(() => __t.CS.on && !__t.CS.end);
  await gained('Cascade round not passed, 10 of 30 (no round bonus)', () => csFin(10), 3, /same notes again/);
  await page.click('#csend [data-a="done"]'); await sleep(150);

  /* a note lesson: 1.1 flash cards */
  await seed('sight', null); const L = id => `#spb [data-a="srl"][data-id="${id}"]`, run = id => until(id => __t.SR.L?.id === id && __t.SR.st !== 'done' && __t.modeOn(), id);
  const flash = wrong => ev(wrong => { for (let k = 0; k < 400 && __t.SR.st === 'card'; k++) { const w = __t.SR.cards[__t.SR.ci]; if (wrong) __t.press(w === 60 ? 62 : 60, 'midi', { own: true }); __t.press(w, 'midi', { own: true }); } }, wrong);
  await open('#goSR', L('1.1')); await run('1.1');
  const cards = await ev(() => __t.SR.cards.length);
  await gained(`Lesson 1.1 passed (${cards} cards right)`, () => flash(false), Math.floor(cards / 3) + 5, /Passed/);
  await ev(() => { if (__t.MD.card) __t.MD.card.left = .15; }); await run('1.1');
  await gained('Lesson 1.1 not passed (all wrong first): no XP for misses', () => flash(true), 0, /Not passed|mastered|Passed/);

  /* Rhythm lesson results handed in by the engine, as modes-e2e does */
  await seed('sight', null); await open('#goRh', L('r1.1')); await run('r1.1');
  await gained('Rhythm lesson passed, 12 of 12 taps on time', () => ev(() => __t.NL.sr.done({ nE: 12, ok: 12, on: 12, miss: 0, tempo: '', missed: [] })), 9, /Passed|mastered/);
  await map();

  /* songs: Recital and Learn on Hot Cross Buns; Listen and Sheet music pay nothing */
  const songOn = (k, id) => until(([k, id]) => k === 'PB' ? __t.PB.ev && __t.PG.o?.id === id : __t[k].o?.id === id, [k, id]);
  const buns = await ev(() => { const o = __t.TUNES.find(o => o.id === 'buns'); return __t.pgPrep(o).its.filter(i => i.ms.length || i.lh.length).length; });
  await open('#goSongs', 'song:recital:buns'); await songOn('RT', 'buns');
  await gained('Recital played with no notes: nothing', async () => { for (let k = 0; k < 20 && await ev(() => !!__t.RT.o); k++) { await ev(() => __t.rtJudge()); await page.click('#fnext'); } }, 0, /Recital done/);
  await page.click('#mend [data-a="done"]'); await sleep(150);
  await open('#goSongs', 'song:recital:buns'); await songOn('RT', 'buns'); await until(() => __t.RT.t0 > 0 && __t.RT.spb > 0);
  { const a0 = await xp(); const r = await ev(() => { const o = __t.RT.o, R = __t.RT, its = __t.pgPrep(o).its; R.notes = its.filter(i => i.ms.length || i.lh.length).flatMap(i => __t.kz(o.st[i.k]).map(m => ({ m, t: R.t0 + i.b * R.spb, off: R.t0 + (i.b + (i.d || 1) * .9) * R.spb })));
      for (let k = 0; k < 20 && __t.RT.o; k++) { __t.rtJudge(); document.querySelector('#fnext').click(); } return { n: R.notes.length }; });
    await card(/Recital done/); await sleep(150); const a1 = await xp(), c = await cardText(), m = c.match(/(\d+) of (\d+) notes right/);
    check('Recital played right: XP for the notes right and 5 for the piece', m && +m[1] > 0 && a1 - a0 === Math.floor(+m[1] / 3) + (+m[1] / +m[2] >= .5 ? 5 : 0) && c.includes(`+${a1 - a0} XP`), JSON.stringify({ r, gain: a1 - a0, card: c.slice(0, 160) })); }
  await page.click('#mend [data-a="done"]'); await sleep(150);

  await seed('learn2', null); await open('#goSongs', 'song:learn:buns'); await songOn('NL', 'buns');
  const notes = () => ev(() => { for (let k = 0; k < 500 && __t.NL.st === 'notes'; k++) { const w = __t.kz(__t.NL.o.st[__t.NL.ks[__t.NL.i]]); w.forEach(m => __t.press(m, 'midi', { own: true })); } });
  const nks = await ev(() => __t.NL.ks.length);
  await gained(`Learn, notes step all right first time (${nks} notes)`, notes, Math.floor(nks / 3) + 5, /Notes mastered/);
  await ev(() => { if (__t.MD.card) __t.MD.card.left = .15; }); await until(() => __t.NL.st === 'tplay');
  const tempo = () => ev(() => { for (let k = 0; k < 30 && ['tplay', 'trep'].includes(__t.NL.st); k++) { if (__t.NL.st === 'tplay') { const w = __t.NL.win, its = __t.pgPrep(__t.NL.o).its; __t.NL.notes = w.ks.flatMap(k => __t.kz(__t.NL.o.st[k]).map(m => ({ m, t: w.start + (its[k].b - w.s0) * w.spb }))); __t.nlJudge(); } document.querySelector('#fnext').click(); } });
  const a0 = await xp(); await tempo(); await card(/You learned/); await sleep(150); const a1 = await xp(), tc = await cardText();
  check('Learn, tempo step all on time: XP for the notes on time and 5 for the song', a1 - a0 >= 5 + Math.floor(buns / 3) - 1 && tc.includes(`+${a1 - a0} XP`), JSON.stringify({ gain: a1 - a0, buns, card: tc.slice(0, 160) }));
  await page.click('#mend [data-a="done"]'); await sleep(150);

  for (const [a, k, t] of [['listen', 'PB', 'Listen'], ['sheet', 'SM', 'Sheet music']]) { await open('#goSongs', `song:${a}:buns`); await songOn(k, 'buns'); const b0 = await xp(); await sleep(400); await page.click('#fsong'); await sleep(200); check(`${t}: no XP`, await xp() === b0); await ev(() => document.querySelector('#spx').click()); await sleep(150); }

  await map(); await page.click('#goJam'); await sleep(200); { const b0 = await xp(); for (const m of [60, 62, 64, 65, 67, 69, 71, 72]) await ev(m => __t.press(m, 'midi', { own: true }), m); await sleep(300); check('Free play: no XP for playing', await xp() === b0); }

  /* the save service gets it */
  await map(); await sleep(2500);
  const mine = await xp(), sent = calls.filter(c => c.method === 'POST' && c.path.endsWith('/saves/yan')).map(c => c.body?.data?.xp), kept = store.get('yan')?.data?.xp;
  check('the XP is saved: the save service holds the new total', kept === mine && sent.includes(mine), JSON.stringify({ mine, kept, sent: sent.slice(-4) }));
  check('nothing but the test player was saved', calls.every(c => !/\/saves\/(charlie|riley)/.test(c.path)));
  check('no errors in the page', !errs.length, errs.join(' | '));
} catch (e) { check('the test ran to its end', false, e.message.slice(0, 600)); }
await browser.close(); srv.close(); console.log(failed ? `\n${failed} of ${n} FAILED` : `\nall ${n} passed`); process.exit(failed ? 1 : 0);
