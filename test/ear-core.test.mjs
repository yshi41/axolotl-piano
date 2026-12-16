/* The ear, tested without a browser: made-up piano sound in, key numbers out.
   node test/ear-core.test.mjs            everything, with pass or fail at the end
   node test/ear-core.test.mjs clean      only the groups whose name contains "clean"
   V=1 node test/ear-core.test.mjs hard   also list every strike that went wrong */
import { createRequire } from 'node:module';
import * as S from './synth.mjs';
const require = createRequire(import.meta.url);
const { EarCore } = require('../ear.js');

const only = (process.argv[2] || '').toLowerCase(), V = process.env.V === '1', LONG = process.env.LONG === '1';
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], nn = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
const checks = [], want = name => !only || name.toLowerCase().includes(only);
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
const q = (a, p) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))] : NaN;

const HELD = {}; let TAG = 'piano';
export function run(fs, mic, ref, o = {}) {
  const core = new EarCore(fs, Object.assign({}, process.env.OPTS ? JSON.parse(process.env.OPTS) : {}, o.core)), ev = [];
  if (o.setup) o.setup(core);
  for (let i = 0; i + 128 <= mic.length; i += 128) {
    if (o.tick) o.tick(core, i);
    for (const e of core.push(mic.subarray(i, i + 128), ref ? ref.subarray(i, i + 128) : null, i / fs)) if (e.type !== 'level') ev.push(Object.assign({ at: i + 128 }, e));
  }
  (HELD[TAG] = HELD[TAG] || []).push(...ev.filter(e => e.type === 'held'));
  return { ev, core };
}

/* every strike is right, wrong or refused; anything the ear reports that nobody played is "false" */
export function score(fs, ev, strikes, o = {}) {
  const r = { n: strikes.length, right: 0, wrong: 0, refused: 0, dup: 0, extra: 0, false: 0, pairs: 0, late: 0, lat: [], bad: [], badS: [] }, pre = Math.round(0.04 * fs);
  const per = strikes.map(() => []), best = strikes.map(() => 0);
  for (const e of ev) {
    if (e.type !== 'note' && e.type !== 'pair' && e.type !== 'strike') continue;
    let i = -1; for (let k = 0; k < strikes.length; k++) if (strikes[k].s - pre <= e.s) i = k; else break;
    if (e.type === 'strike') { if (i >= 0) best[i] = Math.max(best[i], e.best || 0); continue; }
    if (i < 0 || (o.window && e.s > strikes[i].s + o.window * fs)) { r.false++; r.bad.push(`nobody played, heard ${nn(e.midi)} conf ${e.conf.toFixed(2)} at ${(e.s / fs).toFixed(2)}s`); continue; }
    per[i].push(e);
  }
  strikes.forEach((st, i) => {
    const evs = per[i], ok = e => e.type === 'pair' ? e.keys.includes(st.m) || (st.m2 != null && e.keys.includes(st.m2)) : e.midi === st.m || e.midi === st.m2;
    if (!evs.length) { r.refused++; if (!process.env.WRONG) r.badS.push(st); r.bad.push(`${nn(st.m)} ${st.tag || ''} refused (best ${best[i].toFixed(2)})` + (i ? `   after ${nn(strikes[i - 1].m)} ${strikes[i - 1].tag} ${((st.s - strikes[i - 1].s) / fs).toFixed(2)}s before` + (i > 1 ? `, ${nn(strikes[i - 2].m)}` : '') : '')); return; }
    const f = evs[0];
    if (process.env.REL && f.rel >= 0) console.log(`      rel ${ok(f) ? 'TRUE ' : 'WRONG'} ${f.rel.toExponential(1)} ${nn(f.midi)} flux ${0}`);
    if (ok(f)) { r.right++; if (f.sure) r.sure = (r.sure || 0) + 1; r.lat.push(1000 * (f.at - st.s) / fs); if (f.type === 'pair') r.pairs++; if (f.late) r.late++; }
    else { r.wrong++; r.badS.push(st); r.bad.push(`${nn(st.m)} ${st.tag || ''} heard as ${f.type === 'pair' ? f.keys.map(nn).join('+') : nn(f.midi)} conf ${f.conf.toFixed(2)} E${f.E.toFixed(2)} H${f.H.toFixed(2)}`); }
    for (const e of evs.slice(1)) { if (process.env.REL && e.rel >= 0) console.log(`      rel ${ok(e) ? 'TWICE' : 'PHANTOM'} ${e.rel.toExponential(1)} ${nn(e.midi)}`); if (ok(e)) r.dup++; else { r.extra++; r.badS.push(st); r.bad.push(`${nn(st.m)} ${st.tag || ''} then also ${nn(e.midi)} conf ${e.conf.toFixed(2)} ${((e.s - st.s) / fs).toFixed(2)}s later${e.late ? ' (late look)' : ''}${e.weak ? ' (weak)' : ''}`); } }
  });
  return r;
}
function show(name, r) {
  console.log(`${name.padEnd(34)} n=${String(r.n).padStart(4)}  right ${pct(r.right, r.n).padStart(6)}  wrong ${pct(r.wrong + r.extra, r.n).padStart(5)}  refused ${pct(r.refused, r.n).padStart(5)}  twice ${r.dup}  false ${r.false}` + (r.pairs ? `  pairs ${r.pairs}` : '') + (r.late ? `  late ${r.late}` : '') + (r.sure ? `  sure ${pct(r.sure, r.n)}` : '') + (r.lat.length ? `  | ${q(r.lat, 0.5).toFixed(0)} / ${q(r.lat, 0.9).toFixed(0)} ms` : ''));
  if (V) for (const b of r.bad.slice(0, 40)) console.log('      ' + b);
}
function need(name, r, right, wrong, extra = {}) {
  const w = (r.wrong + r.extra) / (r.n || 1), g = r.right / (r.n || 1);
  checks.push({ name, ok: g >= right && w <= wrong && r.false <= (extra.false ?? 0) && r.dup <= (extra.dup ?? Math.ceil(0.01 * r.n)), got: `right ${pct(r.right, r.n)} (need ${(100 * right).toFixed(0)}%), wrong ${pct(r.wrong + r.extra, r.n)} (max ${(100 * wrong).toFixed(1)}%), false ${r.false}, twice ${r.dup}` });
}

/* list: [{t, m, amp, vel, hold, cents, m2}] -> the microphone signal and the strikes in it */
function scene(fs, list, o = {}) {
  list = list.map(x => Object.assign({}, x)); const rnd = o.rnd || S.rng(7), end = Math.max(...list.map(x => x.t)) + (o.tail ?? 1.6), mic = new Float32Array(Math.round(end * fs)), strikes = [];
  list = list.slice().sort((a, b) => a.t - b.t);
  list.forEach((x, i) => { const again = list.slice(i + 1).find(y => y.m === x.m || y.m2 === x.m); x.again = again ? again.t - x.t : 99; });
  for (const x of list) {
    const pedal = (x.hold ?? 99) > x.again, hold = pedal ? x.hold : Math.min(x.hold ?? 99, Math.max(0.05, x.again - 0.05)), d = Math.min(o.dur ?? 2.5, (hold ?? 99) + 0.5);
    const buf = S.pianoNote(fs, x.m, { amp: x.amp ?? 0.15, vel: x.vel ?? 0.7, cents: (o.cents || 0) + (x.cents || 0), dur: d, hold, rnd });
    if (x.again < 90) { const a = Math.round(x.again * fs); for (let k = a; k < buf.length; k++) buf[k] *= 0.3 + 0.7 * Math.exp(-(k - a) / (0.003 * fs)); }
    S.add(mic, buf, x.t * fs);
    if (x.m2 != null) S.add(mic, S.pianoNote(fs, x.m2, { amp: (x.amp ?? 0.15) * (0.7 + rnd() * 0.5), vel: x.vel ?? 0.7, cents: o.cents || 0, dur: d, hold: x.hold, rnd }), (x.t + (rnd() - 0.5) * 0.008) * fs);
    strikes.push({ s: Math.round(x.t * fs), m: x.m, m2: x.m2, tag: x.tag || `amp ${(x.amp ?? 0.15).toFixed(2)}` });
  }
  strikes.sort((a, b) => a.s - b.s);
  return { mic, strikes };
}
const keysOf = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
function each(keys, amps, gap, hold, t0 = 0.6) { const l = []; let t = t0; for (const a of amps) for (const m of keys) { l.push({ t, m, amp: a[0], vel: a[1], hold }); t += gap; } return l; }
const AMPS = [[0.04, 0.4], [0.12, 0.7], [0.35, 0.95]];
function tune(fs, sc, o = {}) { const mic = S.noise(sc.mic, o.noise ?? 2e-4, S.rng(3)); const { ev, core } = run(fs, mic, o.ref || null, o); const r = Object.assign(score(fs, ev, sc.strikes, o), { core, ev });
  if (process.env.V === '2' && r.badS.length) { const pick = r.badS.slice(+process.env.SKIP || 0, (+process.env.SKIP || 0) + (+process.env.SHOW || 2)), inWin = s => pick.some(b => s >= b.s - 0.02 * fs && s <= b.s + 0.42 * fs);
    console.log('   --- a closer look at: ' + pick.map(b => nn(b.m) + ' ' + b.tag + ' @' + (b.s / fs).toFixed(2) + 's (before it: ' + sc.strikes.filter(x => x.s < b.s).slice(-2).map(x => nn(x.m) + ' ' + x.tag + ' @' + (x.s / fs).toFixed(2)).join(', ') + ')').join(', '));
    const set = o.setup; run(fs, mic, o.ref || null, Object.assign({}, o, { setup(core) { if (set) set(core); const orig = core.push.bind(core); let lf = -1; const FL = []; core.push = (a, b, t) => { const out = orig(a, b, t); if (process.env.FLUX && core.frame !== lf) { lf = core.frame; const fe = core.N1 + (lf - 1) * core.H; FL.push([fe, core.fh[(lf - 1) & 63], core.nu[(lf - 1) & 63], core.eh[(lf - 1) & 63]]); for (const b of pick) if (fe >= b.s + 0.1 * fs && !b.shown) { b.shown = 1; console.log('   flux by frame (ms from strike: flux/bins/level): ' + FL.filter(x => x[0] > b.s - 0.03 * fs).map(x => `${((x[0] - b.s) / fs * 1000).toFixed(0)}: ${x[1].toFixed(1)}/${x[2]}/${Math.sqrt(x[3]).toFixed(3)}`).join('  ')); } } for (const e of out) if (e.type !== 'level' && inWin(e.s)) console.log('   ' + e.type + ' ' + (e.midi != null ? nn(e.midi) : '') + ' s=' + (e.s / fs).toFixed(3) + (e.conf != null ? ' conf ' + e.conf.toFixed(2) : '') + (e.best != null ? ' best ' + e.best.toFixed(2) : '')); return out; };
      core.dbg = (i, j, st, res) => { if (!inWin(st)) return; if (!res) { if (process.env.NONE) { const tp = []; if (!core.why) { for (let k = 21; k <= 108; k++) if (core.conf[k] > 0.03) tp.push(k); tp.sort((a, b) => core.conf[b] - core.conf[a]); } console.log(`     win ${String(core.sizes[i]).padStart(4)} #${j} @${(st / fs).toFixed(3)}s none ${core.why || ''} ` + tp.slice(0, 4).map(k => `${nn(k)} c${core.conf[k].toFixed(2)} E${core.kE[k].toFixed(2)} H${core.kH[k].toFixed(2)} V${core.kV[k].toFixed(2)} r${core.kR[k].toFixed(0)}`).join('  ')); } return; } const top = []; for (let k = 21; k <= 108; k++) if (core.conf[k] > 0.05) top.push(k); top.sort((a, b) => core.conf[b] - core.conf[a]); console.log(`     win ${String(core.sizes[i]).padStart(4)} #${j} @${(st / fs).toFixed(3)}s -> ${res ? (res.key >= 0 ? nn(res.key) + ' ' + res.conf.toFixed(2) : 'deferred') : 'none'} | ` + (res || top.length ? top.slice(0, 4).map(k => `${nn(k)} c${core.conf[k].toFixed(2)} E${core.kE[k].toFixed(2)} H${core.kH[k].toFixed(2)} V${core.kV[k].toFixed(2)} r${core.kR[k].toFixed(0)}`).join('  ') : '')); }; } })); }
  return r; }

/* ---------- A. one key at a time, quiet room ---------- */
for (const fs of [48000, 44100]) {
  const name = `clean C2-C6 @${fs}`; if (!want(name)) continue;
  const r = tune(fs, scene(fs, each(keysOf(36, 84), AMPS, 1.0, 0.7), { rnd: S.rng(fs) })); show(name, r); need(name, r, 0.99, 0.003);
}
if (want('clean lowest A0-B1')) { const r = tune(48000, scene(48000, each(keysOf(21, 35), AMPS, 1.2, 0.9), { rnd: S.rng(11) })); show('clean lowest A0-B1', r); need('clean lowest A0-B1', r, 0.85, 0.04); }
if (want('clean top C#6-C8')) { const r = tune(48000, scene(48000, each(keysOf(85, 108), AMPS, 0.8, 0.5), { rnd: S.rng(12) })); show('clean top C#6-C8', r); need('clean top C#6-C8', r, 0.95, 0.02); }
if (want('clean 16 kHz')) { const r = tune(16000, scene(16000, each(keysOf(36, 84), AMPS.slice(1), 1.0, 0.7), { rnd: S.rng(13) })); show('clean 16 kHz', r); need('clean 16 kHz', r, 0.95, 0.015); }

/* ---------- B. harder ---------- */
const FS = 48000, MID = [[0.1, 0.6], [0.25, 0.85]];
function melody(rnd, count, gap, hold, lo = 36, hi = 84, amp) { const l = []; let t = 0.6, m = 60; for (let i = 0; i < count; i++) { const step = [-12, -7, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 7, 12][Math.floor(rnd() * 15)]; m = Math.max(lo, Math.min(hi, m + step)); l.push({ t, m, amp: amp ?? 0.08 + rnd() * 0.2, vel: 0.5 + rnd() * 0.45, hold: typeof hold === 'function' ? hold(rnd) : hold }); t += typeof gap === 'function' ? gap(rnd) : gap; } return l; }
const hard = {
  'hard piano 18 cents flat': () => tune(FS, scene(FS, each(keysOf(36, 84), MID, 0.9, 0.7), { rnd: S.rng(21), cents: -18 })),
  'hard piano 14 cents sharp': () => tune(FS, scene(FS, each(keysOf(36, 84), MID, 0.9, 0.7), { rnd: S.rng(22), cents: 14 })),
  'hard 38 flat after sound check': () => { const sc = scene(FS, [{ t: 0.6, m: 60 }, { t: 1.6, m: 60 }, { t: 2.6, m: 60 }].concat(each(keysOf(36, 84), MID, 0.9, 0.7, 3.8)), { rnd: S.rng(23), cents: -38 }); let done = false; const cents = [];
    const r = tune(FS, sc, { tick(core, i) { if (!done && i > 3.5 * FS) { done = true; core.setTuning({ delta: -38 }); } } }); return r; },
  'hard echoing room': () => { const sc = scene(FS, each(keysOf(36, 84), MID, 0.9, 0.7), { rnd: S.rng(24) }); sc.mic = S.room(FS, sc.mic, 0.55, 0.4); return tune(FS, sc); },
  'hard noisy room': () => tune(FS, scene(FS, each(keysOf(36, 84), MID, 0.9, 0.7), { rnd: S.rng(25) }), { noise: 4e-3 }),
  'hard phone microphone, low notes': () => { const sc = scene(FS, each(keysOf(36, 62), AMPS, 0.9, 0.7), { rnd: S.rng(26) }); sc.mic = S.lowpass(FS, S.highpass(FS, sc.mic, 200), 7000); return tune(FS, sc); },
  'hard tune, notes joined': () => tune(FS, scene(FS, melody(S.rng(27), 150, r => 0.33 + r() * 0.25, r => 0.45 + r() * 0.3), { rnd: S.rng(27) })),
  'hard tune, pedal held': () => tune(FS, scene(FS, melody(S.rng(28), 120, r => 0.4 + r() * 0.3, 99, 43, 84), { rnd: S.rng(28), pedal: true })),
  'hard short soft taps': () => tune(FS, scene(FS, each(keysOf(36, 84), [[0.03, 0.4], [0.07, 0.6]], 0.7, 0.1), { rnd: S.rng(29) })),
  'hard fast run': () => tune(FS, scene(FS, melody(S.rng(30), 150, 0.2, 0.24, 48, 84), { rnd: S.rng(30) })),
  'hard same key again and again': () => { const l = []; let t = 0.6; for (const m of [40, 48, 55, 60, 64, 72, 79, 84]) for (let i = 0; i < 6; i++) { l.push({ t, m, amp: 0.15, vel: 0.7, hold: 0.5 }); t += 0.3; } return tune(FS, scene(FS, l, { rnd: S.rng(31) })); },
  'hard octave leaps': () => { const l = []; let t = 0.6; const rnd = S.rng(32); for (let i = 0; i < 40; i++) { const m = 48 + Math.floor(rnd() * 25); for (const d of [0, 12, 0, -12]) { l.push({ t, m: m + d, amp: 0.1 + rnd() * 0.15, vel: 0.7, hold: 0.6 }); t += 0.4; } } return tune(FS, scene(FS, l, { rnd })); }
};
const hardAll = { n: 0, right: 0, wrong: 0, extra: 0, refused: 0, dup: 0, false: 0, pairs: 0, late: 0, lat: [], bad: [] };
for (const [name, f] of Object.entries(hard)) { if (!want(name)) continue; const r = f(); show(name, r); for (const k of ['n', 'right', 'wrong', 'extra', 'refused', 'dup', 'false']) hardAll[k] += r[k]; need(name, r, 0.9, 0.03, { false: 1, dup: Math.ceil(0.03 * r.n) }); }
if (hardAll.n && !only) { show('hard, all together', hardAll); need('hard, all together', hardAll, 0.95, 0.015, { false: 2, dup: Math.ceil(0.01 * hardAll.n) }); }

if (want('two neighbours together')) {
  const l = []; let t = 0.6; for (const m of keysOf(40, 82)) { l.push({ t, m, m2: m + 1 + (m & 1), amp: 0.15, hold: 0.6 }); t += 0.9; }
  const r = tune(FS, scene(FS, l, { rnd: S.rng(33) })); show('two neighbours together', r); need('two neighbours together', r, 0.6, 0.1, { dup: 99 });
}

/* ---------- C. the game's own sound ---------- */
const ROOMS = [['laptop', { gain: 0.15, delay: 0.04 }], ['loud phone', { gain: 0.5, delay: 0.09, drive: 2.5 }], ['far speaker', { gain: 0.05, delay: 0.16, rt60: 0.5, wet: 0.4 }]];
for (const [label, room] of ROOMS) {
  const name = `game alone, ${label}`; if (!want(name)) continue;
  const secs = LONG ? 600 : 150, ref = S.gameSession(FS, secs, S.rng(41)), mic = S.noise(S.speakerToMic(FS, ref, room), 3e-4, S.rng(42));
  const { ev } = run(FS, mic, ref), notes = ev.filter(e => e.type === 'note' || e.type === 'pair'), ducks = ev.filter(e => e.type === 'duck').length;
  console.log(`${name.padEnd(34)} ${secs}s  answers ${notes.length}  dips ${ducks}` + (V ? '  ' + notes.slice(0, 12).map(e => `${nn(e.midi)}@${(e.s / FS).toFixed(1)}s c${e.conf.toFixed(2)}${e.late ? 'L' : ''}`).join(' ') : ''));
  checks.push({ name, ok: notes.length === 0 && ducks <= secs / 10, got: `${notes.length} answers, ${ducks} dips in ${secs}s` });
}
if (want('game sound with no reference')) {
  const ref = S.gameSession(FS, 150, S.rng(41)), mic = S.noise(S.speakerToMic(FS, ref, ROOMS[0][1]), 3e-4, S.rng(42));
  const { ev } = run(FS, mic, null), notes = ev.filter(e => e.type === 'note' || e.type === 'pair');
  console.log(`${'game sound with no reference'.padEnd(34)} (for comparison: what the ear would hear of the game without the mask)  answers ${notes.length}`);
}
function overGame(label, room, o = {}) {
  const rnd = S.rng(51), secs = 230, ref = S.gameSession(FS, secs, S.rng(52)), list = [];
  for (let t = 50; t < secs - 4; t += 1.3 + rnd() * 0.6) list.push({ t, m: 48 + Math.floor(rnd() * 37), amp: o.amp ?? 0.1 + rnd() * 0.15, vel: 0.7, hold: 0.9 });
  const sc = scene(FS, list, { rnd, tail: 4 }), mic = new Float32Array(ref.length); S.add(mic, sc.mic, 0);
  let cur = ref, r;
  for (let pass = 0; pass < (o.duck === false ? 1 : 2); pass++) {
    const full = S.noise(S.add(S.speakerToMic(FS, cur, room), mic, 0), 3e-4, S.rng(53));
    const out = run(FS, full, cur); r = score(FS, out.ev, sc.strikes, { window: 2.5 });
    r.ducks = out.ev.filter(e => e.type === 'duck').length;
    if (pass === 0 && o.duck !== false) { cur = Float32Array.from(ref); for (const e of out.ev) if (e.type === 'duck') { const a = e.at + Math.round(0.012 * FS), b = a + Math.round(0.25 * FS), ramp = Math.round(0.01 * FS); for (let i = a; i < b + ramp && i < cur.length; i++) { const g = i < a + ramp ? 1 - 0.85 * (i - a) / ramp : i > b ? 0.15 + 0.85 * (i - b) / ramp : 0.15; cur[i] = ref[i] * g; } } }
  }
  return r;
}
for (const [label, room] of ROOMS) {
  const name = `playing over the game, ${label}`; if (!want(name)) continue;
  const r = overGame(label, room, { duck: process.env.NODUCK ? false : undefined }); show(name, r); console.log(`${''.padEnd(34)} dips ${r.ducks}`);
  need(name, r, label === 'loud phone' ? 0.6 : 0.85, 0.02, { false: 1, dup: 3 });
}
if (want('headphones')) {
  const rnd = S.rng(61), ref = S.gameSession(FS, 120, S.rng(62)), list = []; for (let t = 5; t < 116; t += 1.2 + rnd() * 0.5) list.push({ t, m: 48 + Math.floor(rnd() * 37), amp: 0.1 + rnd() * 0.15, hold: 0.9 });
  const sc = scene(FS, list, { rnd, tail: 4 }), mic = new Float32Array(ref.length); S.add(mic, sc.mic, 0); S.noise(mic, 3e-4, S.rng(63));
  const out = run(FS, mic, ref), r = score(FS, out.ev, sc.strikes, { window: 2.5 }); show('headphones (game heard by nobody)', r); need('headphones', r, 0.9, 0.01);
}

/* ---------- D. things that are not a piano ---------- */
if (want('claps and knocks')) {
  TAG = 'claps';
  const rnd = S.rng(71), mic = new Float32Array(FS * 50); for (let i = 0; i < 30; i++) { S.add(mic, S.clap(FS, rnd, 0.2 + rnd() * 0.5), (1 + i * 1.5) * FS); S.add(mic, S.knock(FS, rnd, 0.2 + rnd() * 0.5), (1.7 + i * 1.5) * FS); }
  S.noise(mic, 3e-4, rnd); const { ev } = run(FS, mic, null), n = ev.filter(e => e.type === 'note' || e.type === 'pair');
  console.log(`${'claps and knocks'.padEnd(34)} 60 of them  answers ${n.length}  heard as strikes ${ev.filter(e => e.type === 'onset').length}` + (V ? ' ' + n.map(e => nn(e.midi) + ' c' + e.conf.toFixed(2)).join(' ') : ''));
  checks.push({ name: 'claps and knocks', ok: n.length === 0, got: `${n.length} answers` });
}
if (want('someone talking')) {
  TAG = 'voice';
  /* worst case: the game is waiting for the very key this voice lands on most often */
  const rnd = S.rng(72), mic = new Float32Array(FS * 120); for (let t = 1; t < 115; t += 4) S.add(mic, S.voice(FS, 2.5, rnd, 180 + rnd() * 160), t * FS, 0.6);
  S.noise(mic, 3e-4, rnd);
  const free = run(FS, mic, null).ev.filter(e => e.type === 'note'), count = {}; for (const e of free) count[e.midi] = (count[e.midi] || 0) + 1;
  const top = +Object.keys(count).sort((x, y) => count[y] - count[x])[0] || 60;
  const { ev } = run(FS, mic, null, { setup: core => core.setExpected([top]) }), n = ev.filter(e => e.type === 'note' || e.type === 'pair'), right = n.filter(e => e.midi === top), wrong = n.filter(e => e.midi !== top && e.sure && e.conf >= 0.8);
  console.log(`${'someone talking (2 minutes)'.padEnd(34)} heard with no question asked ${free.length}; waiting for ${nn(top)}: taken as right ${right.length}, sure enough to mark wrong ${wrong.length}, said "somebody is talking" ${ev.filter(e => e.type === 'talk' && e.on).length} times` + (V ? ' ' + n.map(e => nn(e.midi) + ' c' + e.conf.toFixed(2) + (e.sure ? '!' : '')).join(' ') : ''));
  checks.push({ name: 'someone talking', ok: right.length <= 3 && wrong.length <= 1, got: `${right.length} taken as right (max 3), ${wrong.length} sure wrong (max 1), in 2 minutes with 75 s of talk` });
}
TAG = 'piano';
/* ---------- E. the game says which key it is waiting for ---------- */
if (want('waiting for')) {
  const rnd = S.rng(81), list = []; let tt = 0.8; for (let i = 0; i < 150; i++) { list.push({ t: tt, m: 48 + Math.floor(rnd() * 37), amp: 0.05 + rnd() * 0.25, vel: 0.4 + rnd() * 0.5, hold: 0.25 + rnd() * 0.5 }); tt += 0.45 + rnd() * 0.5; }
  const sc = scene(FS, list), want2 = off => (core, i) => { let k = 0; while (k + 1 < sc.strikes.length && sc.strikes[k + 1].s <= i + 0.1 * FS) k++; core.setExpected([sc.strikes[k].m + off]); };
  let r = tune(FS, sc, { tick: want2(0) }); show('the key the game is waiting for', r); need('the key the game is waiting for', r, 0.95, 0.015);
  checks.push({ name: 'the key the game is waiting for is told fast', ok: q(r.lat, 0.5) <= 75, got: `${q(r.lat, 0.5).toFixed(0)} ms typical (max 75)` });
  r = tune(FS, sc, { tick: want2(5) }); show('another key than the game wants', r); need('another key than the game wants', r, 0.93, 0.015);
  checks.push({ name: 'another key is told once the ear is sure', ok: (r.sure || 0) / r.n >= 0.85 && q(r.lat, 0.9) <= 330, got: `sure ${pct(r.sure || 0, r.n)} (need 85%), ${q(r.lat, 0.5).toFixed(0)} ms typical, ${q(r.lat, 0.9).toFixed(0)} ms at most for 9 in 10 (max 330)` });
}

/* HELD=1: how the second look ("did it hold still?") came out, by kind of sound */
function heldSummary(H) {
  for (const tag of Object.keys(H)) {
    const a = H[tag], v = a.filter(e => e.drift || e.stiff != null), nul = a.filter(e => e.ok === null).length, dr = v.map(e => Math.abs(e.drift)).sort((x, y) => x - y), gr = v.map(e => e.grow).sort((x, y) => x - y), p = (s, q) => s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN;
    console.log(`held ${tag.padEnd(8)} n=${a.length} yes ${a.filter(e => e.ok === true).length} no ${a.filter(e => e.ok === false).length} cannot tell ${nul} | drift cents 10/25/50/75/90/95/99%: ${[0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99].map(q => p(dr, q).toFixed(1)).join(' ')} | grow 5/25/50/75/90/95/99%: ${[0.05, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99].map(q => p(gr, q).toFixed(2)).join(' ')}`);
    const rv = v.filter(e => e.rough !== null).map(e => e.rough).sort((x, y) => x - y); console.log(`     roughness cents n=${rv.length} of ${v.length} | 1/5/10/25/50/75/90/95/99%: ${[0.01, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99].map(q => p(rv, q).toFixed(1)).join(' ')}`);
    const sv = v.filter(e => e.stiff !== null).map(e => e.stiff).sort((x, y) => x - y); console.log(`     stiffness (share of the key's usual) n=${sv.length} of ${v.length} | 1/5/10/25/50/75/90/95/99%: ${[0.01, 0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99].map(q => p(sv, q).toFixed(2)).join(' ')}`);
  }
}
if (process.env.HELD) heldSummary(HELD);
if (checks.length) {
  console.log('\n' + checks.map(c => `${c.ok ? 'PASS' : 'FAIL'}  ${c.name}: ${c.got}`).join('\n'));
  const bad = checks.filter(c => !c.ok).length; console.log(bad ? `\n${bad} of ${checks.length} failed` : `\nall ${checks.length} passed`); process.exitCode = bad ? 1 : 0;
}
