/* How every mode ends (README, "How every mode ends"): each mode is ended in every way it can end (finished, passed, failed,
   stopped, closed) and the test fails if Free play shows, or if what follows is not the same mode or its menu.
   A watcher in the page looks at every frame: Free play showing after a mode has started is a failure even for a moment.
   Free play stands alone (16.1): modes start from their own buttons on the map, never from Free play, so while a mode runs no
   frame may be Free play (G.picked), carry its title, or show its buttons (Record, Sustain, My recordings).

     node test/modes-e2e.mjs     (PW_HOME as for ear-e2e.mjs; SHOTS=folder saves pictures of the cards) */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mockCloud } from './mockcloud.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SHOTS = process.env.SHOTS || '';
const PW = process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright');
const { chromium } = createRequire(pathToFileURL(path.join(PW, 'x.js')))('playwright');
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev', sleep = ms => new Promise(r => setTimeout(r, ms));
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={press,get G(){return G},get P(){return P},get SCREEN(){return SCREEN},LV,endBlock,TUNES,PB,FW,LRN,RT,SM,NL,SR,SRL,RHL,CS,MD,PG,kz,rtJudge,nlJudge,srGet,srPut,CS_ORDER,modeOn,modeStop,songNext,recList,recSave,lsRhythm,lsAll,lsSkip,srWeakLeft,pgPrep,RC,FP};';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!html.includes(ANCHOR)) throw new Error('boot line changed');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(p === '/index.html' ? html.replace(ANCHOR, () => HOOK + ANCHOR) : fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let failed = 0, n = 0; const check = (t, ok, d = '') => { n++; if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${t}${ok || !d ? '' : '  (' + d + ')'}`); };

/* every mode the game knows (modeOn) must be ended here; a new one fails this until it has its own endings below */
const COVERED = ['PB', 'FW', 'LRN', 'RT', 'SM', 'NL', 'SR', 'CS'];
const known = [...html.match(/const modeOn=\(\)=>!!\((.*?)\);/)[1].matchAll(/([A-Z]+)\.\w+/g)].map(m => m[1]);
check('every mode in modeOn is ended by this test', known.length > 0 && known.every(m => COVERED.includes(m)), known.join());
const used = [...html.matchAll(/\$\('#ptitle'\)\.textContent='Free play'/g)].length;
check('no mode sets the Free play title by itself', used === 0);

try {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 760 } });
  const yan = { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 40, shells: 0, lv: {}, badges: [], skip: true, t: 1000 };
  await mockCloud(ctx, { base: CLOUD, saves: { yan } });
  await ctx.addInitScript(c => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); }, CLOUD);
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', e => { errs.push(e.message); console.log('     page error: ' + e.stack.slice(0, 400)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForSelector('#plist .pc'); await page.click('#plist .pc');
  /* Free play, or any of it: the Free play screen, its title or its own buttons on the play screen. Two frames in a row count */
  await page.evaluate(() => { window.__free = 0; window.__watch = false; let k = 0;
    window.__isFree = () => __t.SCREEN === 'play' && !!__t.G?.free && (__t.G.picked || document.querySelector('#ptitle').textContent === 'Free play' || [...document.querySelectorAll('#frec,#fped,#fmine,#flsn')].some(e => e.offsetParent));
    const f = () => { k = __isFree() ? k + 1 : 0; if (k >= 2 && window.__watch) window.__free++; requestAnimationFrame(f); }; f(); });
  const ev = (f, a) => page.evaluate(f, a), until = (f, a, ms = 9000) => page.waitForFunction(f, a, { timeout: ms, polling: 30 }).then(() => true, () => false);
  const watch = on => ev(on => { window.__free = 0; window.__watch = on; }, on), leaks = () => ev(() => window.__free);
  const map = async () => { await watch(false); if (await ev(() => __t.SCREEN !== 'map')) { await ev(() => document.querySelector(__t.SCREEN === 'res' ? '#rmap' : '#back').click()); await until(() => __t.SCREEN === 'map'); } };
  const st = () => ev(() => ({ scr: __t.SCREEN, on: __t.modeOn(), menu: document.querySelector('#sp').open ? document.querySelector('#spt').textContent : null, tp: document.querySelector('#tp').open, title: document.querySelector('#ptitle').textContent, card: document.querySelector('#mend')?.textContent || document.querySelector('#csend')?.textContent || null, free: __isFree() }));
  const go = () => ev(() => { if (__t.MD.card) __t.MD.card.left = .15; });      /* the wait before the next block, cut short */
  const shot = async t => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, t + '.png') }); };
  /* open a menu from the map, press one of its buttons */
  const open = async (from, sel) => { await map(); await page.click(from);
    await until(() => document.querySelector('#sp').open); if (!sel) return; await watch(true);
    await ev(sel => { const [k, a, id] = sel.split(':'), b = document.createElement('button');      /* the shelf's own click handler, without opening the song's row first */
      const real = k === 'song' ? null : document.querySelector(sel); if (real) { real.disabled = false; return real.click(); } b.dataset.a = a; b.dataset.id = id; document.querySelector('#spb').append(b); b.click(); }, sel); };
  const card = (re, ms = 9000) => until(s => new RegExp(s).test(document.querySelector('#mend')?.textContent || document.querySelector('#csend')?.textContent || ''), re.source, ms);
  const ended = async (t, re, ms) => { const c = await card(re, ms), s = await st(); check(`${t}: a result card, not Free play`, c && !s.free && s.title !== 'Free play' && await leaks() === 0, JSON.stringify([s, await leaks()])); await shot(t.replace(/\W+/g, '-')); };
  const follows = async (t, f, a) => { await go(); const o = await until(f, a); await sleep(120); check(`${t}: goes on in the same mode by itself`, o && await leaks() === 0, JSON.stringify([await st(), await leaks()])); };
  const stopped = async (t, menu, home) => { await page.click('#fsong'); await until(() => document.querySelector('#sp').open); await sleep(120); let s = await st(); check(`${t}, stopped: back to its menu (${menu})`, s.menu === menu && !s.on && !s.card && await leaks() === 0, JSON.stringify(s));
    if (home === 'map') { await page.click('#spx'); await sleep(150); s = await st(); check(`${t}, menu closed: the map`, s.scr === 'map' && await leaks() === 0, JSON.stringify(s)); } };
  const seed = (key, v) => ev(([k, v]) => v == null ? localStorage.removeItem('apond.' + k + '.yan') : localStorage.setItem('apond.' + k + '.yan', JSON.stringify(v)), [key, v]);
  const flash = wrong => ev(wrong => { for (let k = 0; k < 400 && __t.SR.st === 'card'; k++) { const w = __t.SR.cards[__t.SR.ci]; if (wrong) __t.press(w === 60 ? 62 : 60, 'midi', { own: true }); __t.press(w, 'midi', { own: true }); } }, wrong);

  /* the course menus, opened from the map and closed */
  for (const [b, m] of [['#goSR', 'Sight reading'], ['#goRh', 'Rhythm']]) { await map(); await watch(true); await page.click(b); await sleep(150); const s = await st(); await page.click('#spx'); await sleep(150); const s2 = await st();
    check(`${m} opened from the map and closed: the map, never Free play`, s.menu === m && s.title === m && s2.scr === 'map' && await leaks() === 0, JSON.stringify([s, s2])); }

  /* Cascade */
  const CA = '#spb [data-a="cascade"]', csFin = (ok, all) => ev(([ok, all]) => { const C = __t.CS; if (all) C.known = __t.CS_ORDER.slice(); C.notes.forEach(n => n.el?.remove()); C.notes.length = 0; C.t = C.lead + 5; C.lastAdd = C.t - 5; C.sp = 30; C.n = C.r0n + 30; C.ok = C.r0ok + ok; C.hold = 16; }, [ok, all]);
  await open('#goSR', CA); await until(() => __t.CS.on); await csFin(30); await ended('Cascade round passed', /Round done/);
  await sleep(5200); check('Cascade round passed: the card waits, no timer (22.1)', await ev(() => __t.CS.on && __t.CS.end && !!document.querySelector('#csend'))); await page.click('#csend [data-a="again"]');
  check('Cascade, Play again: the next round, uncut', await until(() => __t.CS.on && !__t.CS.end && !document.querySelector('#csend'), null, 3000) && await leaks() === 0);
  await csFin(10); await ended('Cascade round not passed', /same notes again/); const kn = await ev(() => __t.CS.known.length); await page.click('#csend [data-a="again"]'); await until(() => !__t.CS.end, null, 3000); check('Cascade not passed: another round with the same notes', await ev(k => __t.CS.on && __t.CS.known.length === k, kn) && await leaks() === 0);
  await csFin(30, true); await ended('Cascade finished', /Cascade finished/); await sleep(5200); check('Cascade finished: it waits for a choice', await ev(() => __t.CS.on && __t.CS.end)); await page.click('#csend [data-a="again"]'); check('Cascade finished, Play again: another round', await ev(() => __t.CS.on && !__t.CS.end));
  await csFin(30); await card(/Round done/); await page.click('#csend [data-a="done"]'); await sleep(150); { const s = await st(); check('Cascade, Pick another: its menu', s.menu === 'Sight reading' && await leaks() === 0, JSON.stringify(s)); }
  await open('#goSR', CA); await until(() => __t.CS.on); await stopped('Cascade', 'Sight reading', 'map');

  /* note lessons */
  await seed('sight', null); const L = id => `#spb [data-a="srl"][data-id="${id}"]`, run = id => until(id => __t.SR.L?.id === id && __t.SR.st !== 'done' && __t.modeOn(), id);
  await open('#goSR', L('1.1')); await run('1.1'); await flash(true); await ended('Lesson not passed', /Not passed/); await go(); check('Lesson not passed: the same lesson again', await run('1.1') && await leaks() === 0);
  await flash(false); await ended('Lesson passed', /Passed/); await go(); check('Lesson passed once: its second run', await run('1.1') && await leaks() === 0);
  await flash(false); await ended('Lesson mastered', /mastered.*Next: 1\.2/); await go(); check('Lesson mastered: the next lesson', await run('1.2') && await leaks() === 0);
  await stopped('Lesson', 'Sight reading', 'map');
  /* the kinds played on the Learn engine: the engine's own result is handed in, so nobody waits for 12 bars */
  const engine = pass => ev(pass => __t.NL.sr.done(__t.SR.L.kind === 'wait' ? { N: 10, bad: pass ? 0 : 5, missed: [] } : { nE: 10, ok: pass ? 10 : 3, on: pass ? 10 : 3, miss: 0, tempo: '', missed: [] }), pass);
  const lastOf = (list, id) => ev(([list, id]) => { const S = __t.srGet(); __t[list].forEach(L => S.les[L.id] = { runs: 2, pass: L.id === id ? 1 : 2, best: 95 }); __t.srPut(S); }, [list, id]);
  for (const [id, nx, list, home, m] of [['4.1', '4.2', 'SRL', '#goSR', 'Sight reading'], ['5.1', '5.2', 'SRL', '#goSR', 'Sight reading'], ['6.1', '6.2', 'SRL', '#goSR', 'Sight reading'], ['7.1', '7.2', 'SRL', '#goSR', 'Sight reading'], ['r1.1', 'r1.2', 'RHL', '#goRh', 'Rhythm']]) {
    await seed('sight', null); await ev(([list, id, nx]) => { const S = __t.srGet(), i = __t[list].findIndex(L => L.id === id); __t[list].slice(0, i).forEach(L => S.les[L.id] = { runs: 2, pass: 2, best: 95 }); S.les[id] = { runs: 1, pass: 1, best: 92 }; __t.srPut(S); }, [list, id, nx]);
    await open(home, L(id)); await run(id); await engine(false); await ended(`${m} ${id} not passed`, /Not passed/); await go(); check(`${m} ${id} not passed: the same again`, await run(id) && await leaks() === 0);
    await engine(true); await ended(`${m} ${id} passed`, /mastered/); await go(); check(`${m} ${id} mastered: ${nx} follows`, await run(nx) && await leaks() === 0); await stopped(`${m} ${nx}`, m, 'map'); }
  for (const [list, id, home, m] of [['SRL', '7.3', '#goSR', 'Sight reading'], ['RHL', 'r8.2', '#goRh', 'Rhythm']]) { await seed('sight', null); await lastOf(list, id); await open(home, L(id)); await run(id); await engine(true); await ended(`${m}, last lesson`, new RegExp(`finished the ${m} course`));
    await sleep(600); check(`${m} finished: offers to repeat or pick another`, await ev(() => /Repeat/.test(document.querySelector('#mend .mdgo').textContent) && /Pick another/.test(document.querySelector('#mend [data-a="done"]').textContent) && !__t.MD.card.auto)); await page.click('#mend [data-a="done"]'); await sleep(120); const s = await st(); check(`${m} finished, Pick another: its menu`, s.menu === m && await leaks() === 0, JSON.stringify(s)); }
  /* a rhythm lesson for real: nobody taps, so it is judged and comes again */
  await seed('sight', null); await open('#goRh', L('r1.1')); await run('r1.1'); await ended('Rhythm lesson, not tapped', /Not passed/, 40000); await go(); check('Rhythm not passed: the same again', await run('r1.1') && await leaks() === 0);

  /* Weak notes, the warm-up and the placement check */
  const weak = b => ({ les: { '1.1': { runs: 1, pass: 0, best: 50 } }, miss: {}, notes: { 60: { n: 20, b, k: 20 - b, t: 20 }, 67: { n: 20, b, k: 20 - b, t: 20 } } });
  await seed('sight', weak(15)); await open('#goSR', '#spb [data-a="srweak"]'); await run('W'); await flash(false); await ended('Weak notes round', /Round done/); await go(); check('Weak notes: another round, not the lessons', await run('W') && await leaks() === 0);
  await flash(true); await ended('Weak notes not passed', /Once more/); await go(); check('Weak notes not passed: again', await run('W') && await leaks() === 0); await stopped('Weak notes', 'Sight reading', 'map');
  await seed('sight', weak(0)); await open('#goSR', '#spb [data-a="srweak"]'); await run('W'); await flash(false); await ended('Weak notes, none left', /No weak notes left/);
  await seed('sight', weak(15)); await open('#goSR', '#spb [data-a="sr"]'); await run('R'); await flash(false); check('Warm-up: the lesson follows', await run('1.1') && await leaks() === 0);
  await seed('sight', null); await open('#goSR', '#spb [data-a="srplace"]'); await run('P'); await flash(false); await ended('Placement check', /Placement check done/); await go(); check('Placement check: the lesson it found follows', await until(() => __t.SR.L?.u > 0) && await leaks() === 0);

  /* songs: Hot Cross Buns (its next song is Mary), and the last of a group */
  const next = await ev(() => __t.songNext(__t.TUNES.find(o => o.id === 'buns')).id), last = await ev(() => __t.TUNES.filter(o => o.k === 'beg').at(-1).id);
  const songOn = (k, id) => until(([k, id]) => k === 'PB' ? __t.PB.ev && __t.PG.o?.id === id : __t[k].o?.id === id, [k, id]);
  const finish = { listen: () => ev(() => { __t.PB.t0 -= 1e6; }), 
    recital: async () => { for (let k = 0; k < 20 && await ev(() => !!__t.RT.o); k++) { await ev(() => __t.rtJudge()); await page.click('#fnext'); } },
    sheet: async () => { for (let p = 0; p < 12; p++) { const r = await ev(() => { dispatchEvent(new Event('resize')); const o = __t.SM.o, y = __t.SM.lay, a = y.lines[__t.SM.L][0], z = Math.min(y.lines.length, __t.SM.L + y.n), b = y.lines[z - 1][1]; __t.pgPrep(o).its.filter(i => i.b >= a - 1e-6 && i.b < b - 1e-6).forEach(i => __t.kz(o.st[i.k]).forEach(m => __t.press(m, 'midi', { own: true }))); return { last: z >= y.lines.length, L: __t.SM.L }; }); if (r.last) return; const t = await until(L => __t.SM.L !== L, r.L); if (!t) console.log('     page did not turn: ' + JSON.stringify(await ev(() => ({ L: __t.SM.L, n: __t.SM.n, lines: __t.SM.lay.lines, ln: __t.SM.lay.n })))); await sleep(50); } },
    along: () => ev(() => { for (let k = 0; k < 500 && __t.FW.o; k++) __t.kz(__t.FW.st[__t.FW.i]).forEach(m => __t.press(m, 'midi', { own: true })); }) };
  await ev(() => { window.PP_OLDMODES = true; });
  for (const [a, k, fin, title] of [['listen', 'PB', finish.listen, 'Listen'], ['recital', 'RT', finish.recital, 'Recital'], ['sheet', 'SM', finish.sheet, 'Sheet music'], ['along', 'FW', finish.along, 'Play along']]) {
    await open('#goSongs', `song:${a}:buns`); check(`${title} starts`, await songOn(k, 'buns')); await fin(); await ended(title, /Next song: Mary/);
    await page.click('#mend button:has-text("Play again")'); check(`${title}, Play again: the same song`, await songOn(k, 'buns') && await leaks() === 0);
    await fin(); await card(/Next song/); await page.click('#mend button:has-text("Next song")'); check(`${title}, Next song: in the same mode`, await songOn(k, next) && await leaks() === 0); await stopped(title, 'Songs', title === 'Listen' ? 'map' : null);
    await open('#goSongs', `song:${a}:${last}`); await songOn(k, last); await fin(); await ended(`${title}, last song of the group`, /last song in First songs/); await page.click('#mend [data-a="done"]'); await sleep(120); const s = await st(); check(`${title}, Pick another: Songs`, s.menu === 'Songs' && await leaks() === 0, JSON.stringify(s)); }

  /* Learn: the notes, then the tempo */
  await seed('learn2', null); await open('#goSongs', 'song:learn:buns'); await songOn('NL', 'buns');
  const notes = wrong => ev(wrong => { for (let k = 0; k < 500 && __t.NL.st === 'notes'; k++) { const w = __t.kz(__t.NL.o.st[__t.NL.ks[__t.NL.i]]); if (wrong) __t.press(w[0] + 1, 'midi', { own: true }); w.forEach(m => __t.press(m, 'midi', { own: true })); } }, wrong);
  await notes(true); await ended('Learn, notes not passed', /notes once more/); await follows('Learn, notes not passed', () => __t.NL.st === 'notes');
  await notes(false); await ended('Learn, notes passed', /Notes mastered/); await follows('Learn, notes passed (the tempo)', () => __t.NL.st === 'tplay');
  const tempo = right => ev(right => { for (let k = 0; k < 30 && ['tplay', 'trep'].includes(__t.NL.st); k++) { if (__t.NL.st === 'tplay') { const w = __t.NL.win, its = __t.pgPrep(__t.NL.o).its; __t.NL.notes = right ? w.ks.flatMap(k => __t.kz(__t.NL.o.st[k]).map(m => ({ m, t: w.start + (its[k].b - w.s0) * w.spb }))) : []; __t.nlJudge(); } document.querySelector('#fnext').click(); } }, right);
  await tempo(false); await ended('Learn, tempo not passed', /tempo once more/); await follows('Learn, tempo not passed', () => __t.NL.st === 'tplay');
  await tempo(true); await ended('Learn, song learned', /You learned Hot Cross Buns.*Next song/); await page.click('#mend button:has-text("Next song")'); check('Learn, Next song', await songOn('NL', next) && await leaks() === 0); await stopped('Learn', 'Songs');

  /* the old modes in Test tools */
  await open('#goSongs', 'song:learnc:buns'); await songOn('LRN', 'buns'); await stopped('Cascading learn', 'Songs');
  await open('#goSongs', 'song:learnc:buns'); await songOn('LRN', 'buns'); await ev(() => { __t.LRN.tries = 0; __t.lsRhythm(); __t.lsSkip(); }); await ended('Cascading learn, last step skipped', /You learned/);
  for (const [hit, re, t] of [[true, /You learned/, 'finished'], [false, /one more time/, 'not kept going']]) { await open('#goSongs', 'song:learnc:buns'); await songOn('LRN', 'buns'); await page.evaluate(() => { __t.LRN.tries = 1; __t.lsRhythm(); });
    await ev(hit => { const w = __t.LRN.win, P = __t.pgPrep(__t.LRN.o); __t.LRN.taps = hit ? w.ks.map(k => ({ m: P.its[k].ms[0], t: w.t0 + P.its[k].b * w.spb })) : []; }, hit); await ended(`Cascading learn, ${t}`, re, 40000); }
  const drill = async () => { await map(); await page.evaluate(() => document.querySelector('.ttopen').click()); await watch(true); await page.click('#tpb [data-a="drill"]'); return until(() => !!__t.LRN.drill); };
  const tap = hit => ev(hit => { const w = __t.LRN.win, P = __t.pgPrep(__t.LRN.o); __t.LRN.taps = hit ? w.ks.map(k => ({ m: P.its[k].ms[0], t: w.t0 + P.its[k].b * w.spb })) : []; return __t.LRN.o.st.map(x => x.ms[0]).join(); }, hit);
  await drill(); const d1 = await tap(false); await ended('Drill not passed', /same drill again/i, 30000); await go(); await until(() => !!__t.LRN.drill); const d2 = await tap(true); check('Drill not passed: the same drill again', d1 === d2 && await leaks() === 0);
  await ended('Drill done', /Drill done/, 30000); await follows('Drill done (the next one)', () => !!__t.LRN.drill); await ev(() => __t.lsSkip()); await ended('Drill skipped', /Drill skipped/);
  await page.click('#fsong'); await sleep(150); { const s = await st(); check('Drill, stopped: back to Test tools', s.tp && s.scr === 'map' && await leaks() === 0, JSON.stringify(s)); } await page.evaluate(() => document.querySelector('#tpx').click());

  /* the Map button in the middle of a mode */
  await open('#goSR', CA); await until(() => __t.CS.on); await page.click('#back'); await sleep(150); { const s = await st(); check('Cascade, Map button: the map', s.scr === 'map' && !s.on && await leaks() === 0); }

  /* the pond levels */
  await map(); await watch(true); for (const stars of [3, 1]) { await ev(() => document.querySelector('.pad[data-l="0"]').click()); await until(() => __t.G?.i === 0); await ev(s => __t.endBlock(s), stars); await until(() => __t.SCREEN === 'res'); await sleep(300); await shot('level-' + stars); check(`Level finished (${stars} star): the result, with the next level coming`, await ev(() => /next level starts by itself/i.test(document.querySelector('#resc').textContent)));
    await go(); check(`Level finished (${stars} star): the next level follows`, await until(() => __t.SCREEN === 'play' && __t.G?.i === 1) && await leaks() === 0); await ev(() => document.querySelector('#back').click()); await until(() => __t.SCREEN === 'map'); check('Level left with Map: the map', await leaks() === 0); }
  await ev(() => document.querySelector(`.pad[data-l="${__t.LV.length - 1}"]`).click()); await until(() => __t.G?.i === __t.LV.length - 1); await ev(() => __t.endBlock(3)); await sleep(600); check('Last level: says so, and waits for a choice', await ev(() => __t.SCREEN === 'res' && /last level/i.test(document.querySelector('#resc').textContent) && !__t.MD.card && !!document.querySelector('#ragain') && !!document.querySelector('#rmap')));

  /* Free play stands alone (16.1, Yan 12/26): opened only from the map, with its own things and nothing else */
  const shown = sel => ev(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => e.id), sel), fp = () => ev(() => ({ picked: __t.G?.picked, studio: document.body.classList.contains('studio'), title: document.querySelector('#ptitle').textContent, rec: __t.RC.on, ped: __t.FP.ped.tog, menu: document.querySelector('#sp').open ? document.querySelector('#spt').textContent : null, on: __t.modeOn(), card: !!document.querySelector('#mend') }));
  await map(); check('the map has a Songs button of its own', await ev(() => !!document.querySelector('#goSongs')?.offsetParent));
  await page.click('#goJam'); await sleep(200); { const s = await fp(), b = await shown('#ans button'); check('Free play opens when it is picked: its title, Record, Sustain and My recordings, and no Songs, Lessons or menu', s.picked && !s.studio && s.title === 'Free play' && !s.menu && ['frec', 'fped', 'fmine'].every(x => b.includes(x)) && !b.includes('fsong') && !b.includes('flsn'), JSON.stringify([s, b])); }
  await page.click('#fped'); await page.click('#frec'); await ev(() => __t.press(60, 'midi', { own: true })); await page.click('#frec'); await sleep(150); check('Free play: recording stays in Free play', (await fp()).picked && (await fp()).title === 'Free play');
  await page.click('#frec'); { const s0 = await fp(); await map(); await watch(true); await page.click('#goSongs'); await until(() => document.querySelector('#sp').open); await sleep(150); const s = await fp(), b = await shown('#ans button,#ans span button');
    check('Free play\'s state stays behind: Sustain on and a recording running, then Songs from the map: neither carries over, and Songs has none of Free play\'s buttons', s0.rec && s0.ped && !s.rec && !s.ped && !s.picked && s.studio && s.title === 'Songs' && s.menu === 'Songs' && !b.some(x => ['frec', 'fped', 'fmine', 'flsn'].includes(x)) && await leaks() === 0, JSON.stringify([s0, s, b]));
    check('the Songs shelf has songs only (My recordings is Free play\'s)', await ev(() => ![...document.querySelectorAll('#spb [data-a="grp"]')].some(t => t.dataset.k === 'mine')));
    await page.click('#spx'); await sleep(150); check('Songs, menu closed: the map, not Free play', (await st()).scr === 'map' && await leaks() === 0); }
  for (const [b, m] of [['#goSR', 'Sight reading'], ['#goRh', 'Rhythm']]) { await map(); await watch(true); await page.click(b); await sleep(150); const s = await fp(), t = await ev(() => document.querySelector('#fsong').textContent);
    check(`${m}: its own screen, its menu button says ${m}, none of Free play's buttons`, !s.picked && s.studio && s.title === m && t === '☰ ' + m && !(await shown('#frec,#fped,#fmine')).length && await leaks() === 0, JSON.stringify([s, t])); await page.click('#spx'); await sleep(120); }
  /* My recordings: Free play's own list; a recording plays in Free play, and what follows stays there */
  await ev(() => __t.recSave([{ id: 'a', n: 'My song 1', at: 1, ev: [[0, 'd', 60, .7], [200, 'u', 60]] }, { id: 'b', n: 'My song 2', at: 2, ev: [[0, 'd', 62, .7], [200, 'u', 62]] }]));
  await map(); await page.click('#goJam'); await sleep(150); await page.click('#fmine'); await sleep(120); { const s = await fp(); check('Free play → My recordings: the list of the player\'s songs', s.menu === 'My recordings' && s.picked && await ev(() => document.querySelectorAll('#spb [data-a="mine"]').length === 2), JSON.stringify(s)); }
  await page.click('#spb [data-a="mine"][data-id="a"]'); await card(/Next: My song 2/); { const s = await fp(); check('a recording plays in Free play: its card, still Free play, no Free play title on top of it', s.picked && s.card && s.title === 'My song 1' && await ev(() => /Stop/.test(document.querySelector('#fsong').textContent) && !!document.querySelector('#fsong').offsetParent), JSON.stringify(s)); }
  await page.click('#mend .mdgo'); await card(/That was My song 2.*last recording/); await page.click('#mend [data-a="done"]'); await sleep(120); { const s = await fp(); check('the last recording, Pick another: My recordings', s.menu === 'My recordings' && s.picked && !s.card, JSON.stringify(s)); }
  await page.click('#spx'); await sleep(150); { const s = await fp(), b = await shown('#ans button'); check('My recordings closed: back in Free play, as it was', s.picked && s.title === 'Free play' && !s.menu && !b.includes('fsong') && b.includes('frec'), JSON.stringify([s, b])); }
  await page.click('#fmine'); await page.click('#spb [data-a="mine"][data-id="a"]'); await until(() => !!__t.PB.ev); await page.click('#fsong'); await sleep(150); { const s = await fp(); check('a recording stopped: My recordings, in Free play', s.menu === 'My recordings' && s.picked && !s.on, JSON.stringify(s)); } await page.click('#spx');
  /* if a mode starts while Free play is up anyway, it gets its own screen at once */
  await sleep(100); await page.click('#fped'); await ev(() => { __t.MD.open = 'songs'; const b = document.createElement('button'); b.dataset.a = 'listen'; b.dataset.id = 'buns'; document.querySelector('#spb').append(b); b.click(); }); await until(() => !!__t.PB.ev); await sleep(100);
  { const s = await fp(); check('a song started inside Free play: it becomes the song\'s own screen, without Free play\'s title, Sustain or buttons', !s.picked && s.studio && s.title !== 'Free play' && !s.ped && !(await shown('#frec,#fped,#fmine')).length, JSON.stringify(s)); }
  await page.click('#fsong'); await sleep(150); { const s = await st(); check('and stopped: the Songs menu, not Free play', s.menu === 'Songs' && !s.free, JSON.stringify(s)); }
  /* the piano keys work the card (15.3): Middle C goes on, the B below goes back to the menu */
  await seed('sight', null); await open('#goSR', L('1.1')); await run('1.1'); await flash(false); await card(/Passed/); await sleep(900); await ev(() => __t.press(60, 'midi', { own: true })); check('Middle C on the card: the next run at once', await run('1.1') && await leaks() === 0);
  await flash(false); await card(/mastered/); await sleep(900); await ev(() => __t.press(59, 'midi', { own: true })); await sleep(150); { const s = await st(); check('B on the card: back to the menu', s.menu === 'Sight reading' && await leaks() === 0, JSON.stringify(s)); }
  /* a phone on its side: the card's buttons can be reached */
  await page.setViewportSize({ width: 740, height: 340 }); await open('#goSR', L('1.1')); await run('1.1'); await flash(false); await ended('Lesson passed on a phone', /Passed|mastered/); check('Phone: the card\'s buttons are on the screen', await ev(() => [...document.querySelectorAll('#mend button')].every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })));
  check('no errors in the page', !errs.length, errs.join(' | '));
  } catch (e) { check('the test ran to its end', false, e.message.slice(0, 600)); }
await browser.close(); srv.close(); console.log(failed ? `\n${failed} of ${n} FAILED` : `\nall ${n} passed`); process.exit(failed ? 1 : 0);
