/* Songs for both hands (16.0, README "Songs for both hands"): each song whole, in Beginner, Intermediate and Expert, both
   hands at every level, made for the keyboard's size, one hand or both; the music shows each hand on its own staff, and a
   step with keys in both hands counts only when all of them are played.

     node test/hands-e2e.mjs     (PW_HOME as for ear-e2e.mjs) */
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
const HOOK = 'window.__t={press,TUNES,tFor,h2st,FP,KLO,kz,tuneEv,pgPrep,PB,NL,SM,get SPHD(){return SPHD},get SCREEN(){return SCREEN},get G(){return G},modeOn,modeStop};';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!html.includes(ANCHOR)) throw new Error('boot line changed');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(p === '/index.html' ? html.replace(ANCHOR, () => HOOK + ANCHOR) : fs.readFileSync(f)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let failed = 0, n = 0; const check = (t, ok, d = '') => { n++; if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${t}${ok || !d ? '' : '  (' + d + ')'}`); };
const GROUPS = { star: 12, ode: 16, farm: 16, jingle: 32, elise: 0, /* 20.0, made by arr3: */ buns: 4, mary: 8, rocky: 16, lightly: 16, ducks: 5,
  /* 20.1, the Fun shelf: */ row: 8, bridge: 8, frere: 8, oldman: 8, yankee: 16, saints: 15, bday: 8, boogie: 6, bubble: 5, parade: 8, weasel: 8, spider: 16, lune: 16, hickory: 8, farmer: 8, humpty: 8, cuckoo: 12, alouette: 13, chop: 16,
  /* 20.2, the Folk shelf: */ green: 31, grace: 14, bonnie: 31, sakura: 14, susanna: 24, camp: 16, clem: 8, michael: 8, jasmine: 14, arirang: 16, cuca: 24, korob: 12,
  /* 20.3, the Holiday shelf (old ids: <g>1, <g>2, <g>3): */ deck: 16, wish: 16, silent: 23, wenc: 17, faith: 20, auld: 16, joy: 20, tree: 12, manger: 16, hark: 20, angels: 21,
  /* 21.2, the Pop shelf (old ids <g>1, <g>2, <g>3): */ glow: 8, rocket: 8, starl: 8,
  /* 21.3, the Classical shelf (old id = Intermediate; Canon in D under canon1-3): */ minuet: 32, mozart: 10, lullaby: 16, morning: 4, hall: 21, cancan: 8, spring: 13, surprise: 16, swan: 8, home: 24, prelude: 19, entert: 36, fifth: 23, turkish: 24, canon: 9 };

try {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 760 } });
  const yan = { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 40, shells: 0, lv: {}, badges: [], skip: true, t: 1000 };
  await mockCloud(ctx, { base: CLOUD, saves: { yan } });
  await ctx.addInitScript(c => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); }, CLOUD);
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', e => { errs.push(e.message); console.log('     page error: ' + e.stack.slice(0, 400)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForSelector('#plist .pc'); await page.click('#plist .pc');
  const ev = (f, a) => page.evaluate(f, a), until = (f, a, ms = 8000) => page.waitForFunction(f, a, { timeout: ms, polling: 30 }).then(() => true, () => false);

  /* ---- the songs themselves ---- */
  const D = await ev(G => Object.keys(G).map(g => { const vs = __t.TUNES.filter(o => o.g === g); return { g, vs: vs.map(o => { const B = o.beats || 4, up = o.up || 0, len = o.st.reduce((a, x) => a + x.d, 0);
    const r = __t.h2st({ ...o }, { hand: 'r' }), l = __t.h2st({ ...o }, { hand: 'l' });
    return { id: o.id, lv: o.lv, hands: !!o.hands, d: o.d, B, up, len, bars: (len - up) / B, rh: o.st.filter(x => x.ms.length).length, lh: o.st.filter(x => x.lh.length).length,
      lenR: r.reduce((a, x) => a + x.d, 0), lenL: l.reduce((a, x) => a + x.d, 0), both: o.st.filter(x => x.ms.length && x.lh.length).length, min: o.min, max: o.max,
      cross: o.st.some((x, k) => { const t0 = o.st.slice(0, k).reduce((a, y) => a + y.d, 0), b = q => q < up - 1e-6 ? up : up + Math.ceil((q - up) / B - 1e-9) * B; return (x.md && t0 + x.md > b(t0 + 1e-6) + 1e-6) || (x.ld && t0 + x.ld > b(t0 + 1e-6) + 1e-6) }) } }) } }), GROUPS);
  for (const { g, vs } of D) {
    check(`${g}: Beginner, Intermediate and Expert, all for both hands`, vs.length === 3 && vs.every((v, k) => v.lv === k + 1 && v.hands && v.d && /both hands/.test(v.d)), JSON.stringify(vs.map(v => [v.id, v.lv, v.hands])));
    check(`${g}: every version has notes in both hands, some played together${g === 'prelude' ? ' (not in the Prelude in C: as Bach wrote it, the right hand comes in just after each left-hand note)' : ''}`, vs.every(v => v.rh > 4 && v.lh > 4 && (v.both > 0 || g === 'prelude')), JSON.stringify(vs.map(v => [v.id, v.rh, v.lh, v.both])));
    check(`${g}: the two hands last exactly as long as each other, in whole bars`, vs.every(v => Math.abs(v.lenR - v.lenL) < 1e-6 && Math.abs(v.len - v.lenR) < 1e-6 && (g === 'elise' || Math.abs(v.bars - Math.round(v.bars)) < 1e-6 || (v.up > 0 && Math.abs(v.len / v.B - Math.round(v.len / v.B)) < 1e-6))      /* with a pick-up the last bar is short by it */), JSON.stringify(vs.map(v => [v.id, v.lenR, v.lenL, v.bars])));
    check(`${g}: no note runs over a bar line`, vs.every(v => !v.cross), vs.filter(v => v.cross).map(v => v.id).join());
    if (GROUPS[g]) check(`${g}: the whole song at every level (${GROUPS[g]} bars)`, vs.every(v => Math.ceil(v.bars - 1e-6) === GROUPS[g]), vs.map(v => v.bars).join());
  }
  const el = D.find(x => x.g === 'elise').vs;
  check('Für Elise: Expert is the whole piece (about 125 bars), Intermediate the whole first part with its repeats, Beginner it once through', el[2].bars > 124 && el[1].bars > 43 && el[1].bars < 45 && el[0].bars > 21 && el[0].bars < 23, el.map(v => v.bars).join());
  const whole = await ev(() => { const s = id => __t.TUNES.find(o => o.id === id).st.map(x => x.ms.join('+')).join(' ');
    return { ode: /62 62 64 60/.test(s('ode')) && /62 62 64 60/.test(s('odeb')), jv: /^62 71 69 67/.test(s('jingle1')) && /71 71 71/.test(s('jingle1')), farm: (s('farm').match(/67/g) || []).length >= 28, elC: /57/.test(s('elise3')) && __t.TUNES.find(o => o.id === 'elise3').st.some(x => x.ms.length >= 4) } });
  check('Ode to Joy has its middle part; Jingle Bells its verse and chorus; Old MacDonald its moo-moos; Für Elise its chord part', whole.ode && whole.jv && whole.farm && whole.elC, JSON.stringify(whole));
  const a3 = await ev(() => { const s = id => __t.TUNES.find(o => o.id === id).st.filter(x => x.ms.length).map(x => x.ms.join('+')).join(' '), T = id => __t.TUNES.find(o => o.id === id);
    return { rocky: /74 72 69 65 74 72 69 65/.test(s('rocky')), src: ['buns', 'mary', 'rocky', 'lightly', 'ducks'].every(id => T(id).src && T(id + '1').src), beg: T('buns1').st.filter(x => x.ms.length).length < T('buns').st.filter(x => x.ms.length).length, ex: T('mary3').st.some(x => x.ms.length === 2) && T('mary3').st.filter(x => x.lh.length).length > 24, old: ['buns', 'mary', 'rocky', 'lightly', 'ducks'].every(id => T(id).lv === 2) }; });
  check('the beginner shelf (20.0): each song checked against a source; Rocky Mountain\'s second line D C A F (from 150 American Folk Songs); Beginner plainer, Expert with two-note chords and running eighths; the old ids are Intermediate', a3.rocky && a3.src && a3.beg && a3.ex && a3.old, JSON.stringify(a3));
  const old = await ev(() => ['odeb', 'farmb', 'star', 'ode', 'farm', 'jingle1', 'jingle3', 'elise1', 'elise3'].map(id => __t.TUNES.filter(o => o.id === id).length));
  check('the ids players have stars on are kept (odeb, farmb, star, ode, farm, jingle1-3, elise1-3), each once', old.every(x => x === 1), old.join());

  /* ---- made for the keyboard ---- */
  const fit = await ev(() => { const out = []; for (const kn of [32, 44, 49, 88]) { __t.FP.kn = kn; const lo = __t.KLO[kn], hi = lo + kn - 1;
      for (const o of __t.TUNES.filter(o => o.hands)) { const x = __t.tFor(o), keys = x.st.filter(s => __t.kz(s).length).length, keys0 = o.st.filter(s => __t.kz(s).length).length;
        out.push({ kn, id: o.id, ok: x.max - x.min + 1 <= kn, same: keys === keys0, moved: !!x.fitk, asis: x === o, wide: o.max - o.min + 1 > kn }) } } __t.FP.kn = 88; return out });
  check('every version fits the keyboard on the screen at 32, 44, 49 and 88 keys', fit.every(f => f.ok), fit.filter(f => !f.ok).map(f => f.kn + ':' + f.id).join());
  check('fitting a keyboard keeps every step of the song', fit.every(f => f.same), fit.filter(f => !f.same).map(f => f.kn + ':' + f.id).join());
  check('20.7: a version plays as written whenever its notes span no more keys than the keyboard has (the keyboard moves to it); only a wider one has notes moved by octaves', fit.every(f => f.wide ? f.moved : f.asis), JSON.stringify(fit.filter(f => f.wide ? !f.moved : !f.asis).map(f => f.kn + ':' + f.id)));
  const g2 = await ev(() => { __t.FP.kn = 32; const o = __t.TUNES.find(o => o.id === 'ode3'), x = __t.tFor(o); __t.FP.kn = 88; return { lo: o.st[8]?.lh, lo32: x.st[8]?.lh, min: x.min, w: o.max - o.min + 1 } });
  check('Ode to Joy Expert on 32 keys: the low G2 of the left hand stays G2 when the song fits on 32 keys (20.7), and is played as G3 only when it does not', g2.lo?.[0] === 43 && (g2.w <= 32 ? g2.lo32?.[0] === 43 : g2.lo32?.[0] === 55), JSON.stringify(g2));

  /* ---- the shelf ---- */
  await page.click('#goSongs'); await until(() => document.querySelector('#sp').open);
  const tab = async k => { await page.click(`#spb [data-a="grp"][data-k="${k}"]`); await sleep(100) };
  await tab('beg'); const beg = await ev(() => [...document.querySelectorAll('#spb .sgn b')].map(b => b.childNodes[0].textContent.trim()));
  check('First songs has Twinkle, Old MacDonald and Ode to Joy (for both hands) and no separate beginner copies', ['Twinkle, Twinkle, Little Star', 'Old MacDonald', 'Ode to Joy'].every(t => beg.includes(t)) && !beg.some(t => /\(beginner\)/.test(t)), beg.join(' | '));
  await tab('classic'); await page.click('#spb .sgn[data-id="ode"]'); await sleep(150);
  const row = await ev(() => ({ lv: [...document.querySelectorAll('#spb [data-a="lv"]')].map(b => b.textContent), h: [...document.querySelectorAll('#spb [data-a="hand"]')].map(b => b.textContent), tag: !!document.querySelector('#spb .sg2.open .nwt.bh'), kf: document.querySelector('#spb .sg2.open .kfit')?.textContent || '' }));
  check('a song for both hands offers Beginner, Intermediate, Expert and Both hands, Right hand, Left hand', row.lv.join() === 'Beginner,Intermediate,Expert' && row.h.join() === 'Both hands,Right hand,Left hand' && row.tag, JSON.stringify(row));
  check('it says it is made for the keyboard on the screen', /88 keys/.test(row.kf), row.kf);
  await page.click('#spb [data-a="lv"][data-lv="3"]'); await page.click('#spb [data-a="hand"][data-h="r"]'); await sleep(100);
  const rid = await ev(() => document.querySelector('#spb .sg2.open [data-a="listen"]').dataset.id);
  await page.click('#spb .sg2.open [data-a="listen"]'); await sleep(300);
  const rh = await ev(() => { const o = __t.PB.o || null; const evs = __t.PB.ev || []; return { on: __t.modeOn(), title: document.querySelector('#ptitle')?.textContent, n: evs.filter(e => e[1] === 'd').length, low: Math.min(...evs.filter(e => e[1] === 'd').map(e => e[2])), want: __t.TUNES.find(o => o.id === 'ode3').st.reduce((a, x) => a + x.ms.length, 0) } });
  check('Expert, right hand: Listen plays only the right hand', rid === 'ode3' && rh.on && rh.n === rh.want && rh.low >= 55, JSON.stringify({ rid, ...rh }));
  await ev(() => __t.modeStop()); await until(() => document.querySelector('#sp').open);
  if (!(await ev(() => document.querySelector('#spb .sg2.open')))) await page.click('#spb .sgn[data-id="ode"]');
  await page.click('#spb [data-a="hand"][data-h="b"]'); await page.click('#spb [data-a="lv"][data-lv="2"]'); await sleep(100);
  await page.click('#spb .sg2.open [data-a="sheet"]'); await sleep(500);
  const sh = await ev(() => { const hs = [...document.querySelectorAll('#fpsvg .nh')].map(e => +e.getAttribute('cy')); return { tr: hs.filter(y => y < 130).length, bs: hs.filter(y => y > 140).length } });
  check('Sheet music shows the right hand on the treble staff and the left hand on the bass staff', sh.tr > 4 && sh.bs > 4, JSON.stringify(sh));
  await ev(() => __t.modeStop()); await until(() => document.querySelector('#sp').open);

  /* ---- Learn: a step with keys in both hands counts only with all of them ---- */
  if (!(await ev(() => document.querySelector('#spb .sg2.open')))) await page.click('#spb .sgn[data-id="ode"]');
  await page.click('#spb .sg2.open [data-a="learn"]'); await until(() => __t.NL.o && __t.NL.st === 'notes', null, 6000);
  const first = await ev(() => { const k = __t.NL.ks[__t.NL.i], x = __t.NL.o.st[k]; return { i: __t.NL.i, ms: x.ms, lh: x.lh } });
  await sleep(700); await ev(m => __t.press(m, 'midi', { own: true }), first.ms[0]); await sleep(250);
  const mid = await ev(() => __t.NL.i);
  for (const m of first.lh) { await ev(m => __t.press(m, 'midi', { own: true }), m); await sleep(150) }
  const after = await ev(() => __t.NL.i);
  check('Learn waits for the left hand too: the right-hand key alone does not move on, all the keys do', first.lh.length > 0 && mid === first.i && after === first.i + 1, JSON.stringify({ first, mid, after }));
  await ev(() => __t.modeStop());

  /* ---- fingering (20.5, Yan 12/26: "the left hand is being annotated as if it was being played with the right hand"):
     going up the keys in one hand position the right hand counts 1 2 3 4 5 and the left hand 5 4 3 2 1 ---- */
  const fg = await ev(() => { const W = [0, -1, 1, -1, 2, 3, -1, 4, -1, 5, -1, 6], dd = m => W[m % 12] < 0 ? null : Math.floor(m / 12) * 7 + W[m % 12], bad = [], chords = [];
    for (const o of __t.TUNES.filter(o => o.hands)) for (const P_ of [__t.pgPrep({ ...o, pg: null }), __t.pgPrep({ ...__t.h2st ? { ...o, st: __t.h2st(o, { hand: 'l' }) } : o, pg: null })]) {
      /* each step between two single notes of one hand is counted as following the right hand's numbers (key and finger go up
         together) or the left hand's (one goes up as the other goes down); a hand moving to a new position can match either by
         chance, so a hand is wrong only when the other hand's numbers are the more common */
      const look = (get, fx, up) => { let p = null, rc = 0, lc = 0; P_.its.forEach(i => { const ms = get(i); if (ms.length > 1) { const f = ms.map(m => i[fx][m]); if (!f.every((x, q) => !q || (up ? x > f[q - 1] : x < f[q - 1]))) chords.push(o.id + ':' + ms.join('+') + '=' + f.join('+')); p = null; return } if (ms.length !== 1) return; const m = ms[0], f = i[fx][m];
        if (p && dd(m) != null && dd(p.m) != null && m !== p.m) { if (dd(m) - f === dd(p.m) - p.f) rc++; if (dd(m) + f === dd(p.m) + p.f) lc++ } p = { m, f } });
        if (up ? lc > rc : rc > lc) bad.push(o.id + (up ? ' right' : ' left') + ' ' + rc + '/' + lc) };
      look(i => i.ms, 'f', true); look(i => i.lh, 'fl', false) }
    const S = __t.pgPrep({ id: 'srcard', k: 'sr', t: '', bpm: 60, beats: 4, st: [53, 55, 57, 59, 60, 62, 64, 65, 67].map(m => ({ ms: [m], d: 1, lh: [] })) });
    return { bad: bad.slice(0, 8), nb: bad.length, chords: chords.slice(0, 8), nc: chords.length, sr: S.its.map(i => i.f[i.ms[0]] ?? -i.fl[i.ms[0]]).join() } });
  check('fingering: in every song, both hands and the left hand alone, the left hand counts down going up the keys and the right hand up; chords the same way', !fg.nb && !fg.nc, JSON.stringify(fg));
  check('fingering: in the sight-reading course a note under Middle C is the left hand\'s (Middle C position F G A B = 5 4 3 2, then C D E F G = 1 2 3 4 5)', fg.sr === '-5,-4,-3,-2,1,2,3,4,5', fg.sr);

  /* ---- playing: each hand's notes last their own length ---- */
  const pl = await ev(() => { const o = __t.TUNES.find(o => o.id === 'ode3'), e = __t.tuneEv(o), b = 60000 / o.bpm, d = e.find(x => x[1] === 'd' && x[2] === 64), u = e.find(x => x[1] === 'u' && x[2] === 64 && x[0] > d[0]); return (u[0] - d[0]) / b });
  check('a right-hand quarter note sounds for most of a beat while the left hand plays eighths under it', pl > .8 && pl < 1, String(pl));
  check('no page errors', errs.length === 0, errs.join(' | '));
} catch (e) { failed++; console.log('FAIL the run stopped: ' + e.stack); }
await browser.close(); srv.close();
console.log(`\n${failed ? failed + ' of ' + n + ' checks failed' : 'all ' + n + ' passed'}`);
process.exit(failed ? 1 : 0);
