/* The listening engine on real recordings.
   Piano: University of Iowa Musical Instrument Samples (a Steinway, every key, soft/medium/loud; free for any use).
   Speech: Open Speech Repository (Harvard sentences, American English).
   The recordings are not kept in the repo: fetch them once with  node test/get-samples.mjs
   Run:  node test/ear-real.test.mjs [group]      V=1 lists what went wrong */
import { createRequire } from 'node:module';
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readAiff, readWav, resample } from './audiofile.mjs';
const require = createRequire(import.meta.url), { EarCore } = require('../ear.js');
const here = fileURLToPath(new URL('.', import.meta.url)), IOWA = here + 'samples/iowa/', OSR = here + 'samples/osr/';
const V = process.env.V, only = process.argv[2], want = g => !only || g.includes(only);
const OPTS = JSON.parse(process.env.OPTS || '{}');
const NAMES = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const nn = m => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12] + (Math.floor(m / 12) - 1);
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
if (!existsSync(IOWA) || !existsSync(OSR)) { console.log('No recordings here yet: run  node test/get-samples.mjs  first. Skipped.'); process.exit(0); }

/* one note per file: where it really starts = the first loud 5 ms block that is followed by 50 ms of sound (soft notes have a click of key noise well before the hammer lands) */
const cache = new Map();
function note(dyn, midi) {
  const key = dyn + midi; if (cache.has(key)) return cache.get(key);
  const nm = Object.keys(NAMES).find(k => NAMES[k] === midi % 12), f = `${IOWA}Piano.${dyn}.${nm}${Math.floor(midi / 12) - 1}.aiff`;
  if (!existsSync(f)) { cache.set(key, null); return null; }
  const a = readAiff(f), x = a.ch[0], fs = a.fs, b = Math.round(0.005 * fs), nbk = Math.floor(x.length / b), en = new Float64Array(nbk);
  let mx = 0; for (let i = 0; i < nbk; i++) { let s = 0; for (let k = 0; k < b; k++) s += x[i * b + k] ** 2; en[i] = s; if (s > mx) mx = s; }
  let st = 0; for (let i = 0; i + 10 < nbk; i++) { if (en[i] < 0.1 * mx) continue; let sum = 0; for (let k = 0; k < 10; k++) sum += en[i + k]; if (sum >= 0.5 * mx) { st = i * b; break; } }
  const lead = Math.round(0.05 * fs), from = Math.max(0, st - lead), r = { fs, x: x.subarray(from), at: st - from, peak: Math.sqrt(mx / b) };
  cache.set(key, r); return r;
}
const FS = 44100, HELD = {}; let TAG = 'piano';
function run(mic, opts, tick) {
  const core = new EarCore(FS, Object.assign({}, OPTS, opts || {})), ev = [];
  for (let i = 0; i + 128 <= mic.length; i += 128) { if (tick) tick(core, i); for (const e of core.push(mic.subarray(i, i + 128), null, i / FS)) if (e.type !== 'level') ev.push({ ...e }); }
  (HELD[TAG] = HELD[TAG] || []).push(...ev.filter(e => e.type === 'held'));
  if (process.env.HELD === '2' && TAG === 'piano') for (const e of ev) if (e.type === 'held' && e.ok !== null && (Math.abs(e.drift) > 9 || e.grow > 1.3)) { const nt = ev.find(x => x.type === 'note' && x.s === e.s); console.log(`      ${nn(e.midi)} @${(e.s / FS).toFixed(2)} drift ${e.drift.toFixed(1)} grow ${e.grow.toFixed(2)} conf ${nt ? nt.conf.toFixed(2) : '?'} lag ${nt ? (nt.lag * 1000).toFixed(0) : '?'}${nt && nt.weak ? ' weak' : ''}`); }
  return ev;
}
/* strikes: [{ s (sample), midi }] against what the ear said */
function score(ev, strikes) {
  const notes = ev.filter(e => e.type === 'note' || e.type === 'pair'), used = new Set(), r = { n: strikes.length, right: 0, wrong: 0, refused: 0, extra: 0, lag: [], bad: [] };
  for (const k of strikes) {
    const m = notes.find(e => !used.has(e) && Math.abs(e.s - k.s) < 0.08 * FS);
    if (!m) { r.refused++; const on = ev.find(e => e.type === 'onset' && Math.abs(e.s - k.s) < 0.08 * FS), st = ev.find(e => e.type === 'strike' && Math.abs(e.s - k.s) < 0.08 * FS); r.bad.push(`${k.tag || nn(k.midi)} refused (${on ? 'strike heard, flux ' + on.flux.toFixed(0) + (st ? ', best ' + st.best.toFixed(2) : ', dropped') : 'no strike heard'})`); continue; }
    used.add(m); r.lag.push(m.lag * 1000); if (m.sure) r.sure = (r.sure || 0) + 1; if (process.env.REL && m.rel >= 0) console.log(`      rel ${m.midi === k.midi ? 'TRUE ' : 'WRONG'} ${m.rel.toExponential(1)} ${k.tag}`);
    if (m.type === 'note' ? m.midi === k.midi : m.keys.includes(k.midi)) r.right++; else { r.wrong++; r.bad.push(`${k.tag || nn(k.midi)} heard as ${nn(m.midi)} c${m.conf.toFixed(2)}`); }
  }
  for (const e of notes) if (!used.has(e)) { if (process.env.REL && e.rel >= 0) console.log(`      rel PHANTOM ${e.rel.toExponential(1)} ${nn(e.midi)}`); r.extra++; if (e.sure && e.conf >= 0.8) r.extraSure = (r.extraSure || 0) + 1; r.bad.push(`extra ${nn(e.midi)} c${e.conf.toFixed(2)}${e.weak ? 'w' : ''}${e.sure ? '!' : ''} @${(e.s / FS).toFixed(2)}s`); }
  r.strikes = ev.filter(e => e.type === 'strike').length; r.talks = ev.filter(e => e.type === 'talk' && e.on).length;
  r.lag.sort((a, b) => a - b); return r;
}
const checks = [];
function line(name, r, need, maxWrong, maxExtra) {
  const pc = v => (100 * v / r.n).toFixed(1).padStart(5) + '%';
  console.log(`${name.padEnd(34)} n=${String(r.n).padStart(4)}  right ${pc(r.right)}  wrong ${pc(r.wrong)}  refused ${pc(r.refused)}  extra ${r.extra}${r.sureOnly ? ' (sure ' + (r.extraSure || 0) + ')' : ''}${r.talks ? '  "talking" ' + r.talks : ''}  | ${r.lag[r.lag.length >> 1]?.toFixed(0)} / ${r.lag[Math.floor(r.lag.length * 0.9)]?.toFixed(0)} ms` + (V && r.bad.length ? '\n     ' + r.bad.join('; ') : ''));
  if (need != null) checks.push({ name, ok: 100 * r.right / r.n >= need && 100 * r.wrong / r.n <= maxWrong && (r.sureOnly ? (r.extraSure || 0) : r.extra) <= maxExtra, got: `right ${pc(r.right).trim()} (need ${need}%), wrong ${pc(r.wrong).trim()} (max ${maxWrong}%), extra ${r.extra} (max ${maxExtra})` });
}
function singles(name, dyn, lo, hi, gain, noise, need, maxWrong, maxExtra) {
  const rnd = rng(11), tot = { n: 0, right: 0, wrong: 0, refused: 0, extra: 0, lag: [], bad: [] };
  for (let m = lo; m <= hi; m++) {
    const nt = note(dyn, m); if (!nt) continue;
    const pad = Math.round(1.2 * FS), mic = new Float32Array(pad + nt.x.length); for (let i = 0; i < mic.length; i++) mic[i] = noise * 1.7 * (rnd() * 2 - 1); for (let i = 0; i < nt.x.length; i++) mic[pad + i] += gain * nt.x[i];
    const ev = run(mic), r = score(ev, [{ s: pad + nt.at, midi: m, tag: `${dyn} ${nn(m)}` }]);
    if (process.env.DUMP === `${dyn} ${nn(m)}`) console.log(`     ${dyn} ${nn(m)} starts ${((pad + nt.at) / FS).toFixed(3)}s peak ${nt.peak.toFixed(4)}\n` + ev.map(e => `       ${e.type} ${(e.s / FS).toFixed(3)}s ` + (e.type === 'onset' ? `flux ${e.flux.toFixed(1)} up ${e.up}` : e.type === 'strike' ? `best ${e.best.toFixed(2)}` : e.midi != null ? `${nn(e.midi)} c${(e.conf || 0).toFixed(2)}${e.weak ? ' weak' : ''} lag ${((e.lag || 0) * 1000).toFixed(0)}` : '')).join('\n'));
    for (const k of ['n', 'right', 'wrong', 'refused', 'extra']) tot[k] += r[k]; tot.lag.push(...r.lag); tot.bad.push(...r.bad);
  }
  tot.lag.sort((a, b) => a - b); line(name, tot, need, maxWrong, maxExtra);
}
/* a tune from real notes; each rings on under the next (pedal) or is let go as the next begins (fingers) */
function tune(name, seed, count, lo, hi, gapLo, gapHi, pedal, dyns, need, maxWrong, maxExtra, off) {
  const rnd = rng(seed), mic = new Float32Array(Math.round((2 + count * gapHi + 4) * FS)), strikes = []; let t = 1.2, prev = null;
  for (let i = 0; i < count; i++) {
    let m, nt, dyn; do { m = lo + Math.floor(rnd() * (hi - lo + 1)); dyn = dyns[Math.floor(rnd() * dyns.length)]; nt = note(dyn, m); } while (!nt || (prev && prev.m === m));
    const s = Math.round(t * FS), x = new Float32Array(nt.x);
    if (prev && !pedal) { const rel = s + nt.at - prev.s0, x0 = prev.x; for (let k = Math.max(0, rel); k < x0.length && prev.s0 + k < mic.length; k++) { const g = Math.exp(-(k - rel) / (0.03 * FS)); mic[prev.s0 + k] -= x0[k] * (1 - g); } }
    for (let k = 0; k < x.length && s + k < mic.length; k++) mic[s + k] += x[k];
    strikes.push({ s: s + nt.at, midi: m, tag: `${dyn} ${nn(m)}@${((s + nt.at) / FS).toFixed(2)}` }); prev = { m, x, s0: s, s: s + nt.at };
    t += gapLo + rnd() * (gapHi - gapLo);
  }
  for (let i = 0; i < mic.length; i++) mic[i] += 3e-4 * 1.7 * (rnd() * 2 - 1);
  const tick = off == null ? null : (core, i) => { let k = 0; while (k + 1 < strikes.length && strikes[k + 1].s <= i + 0.1 * FS) k++; core.setExpected([strikes[k].midi + off]); };
  const r = score(run(mic, null, tick), strikes); r.sureOnly = off != null; line(name, r, need, maxWrong, maxExtra); return r;      /* with a wanted key, only extras the ear is sure of (and confident about) could be marked wrong */
}

if (want('single')) {
  singles('real piano, loud, C2-C6', 'ff', 36, 84, 1, 3e-4, 97, 1, 1);
  singles('real piano, medium, C2-C6', 'mf', 36, 84, 1, 3e-4, 97, 1, 1);
  singles('real piano, soft, C2-C6', 'pp', 36, 84, 1, 3e-4, 90, 2, 1);
  singles('real piano, medium, far and noisy', 'mf', 36, 84, 0.25, 1e-3, 90, 2, 1);
  singles('real piano, lowest A0-B1', 'mf', 21, 35, 1, 3e-4, 70, 8, 2);
  singles('real piano, top C#6-F#7', 'mf', 85, 102, 1, 3e-4, 85, 4, 2);      /* this recording's last six keys (G7-C8) are themselves 60 cents flat */
}
if (want('tune')) {
  tune('real tune, fingers', 3, 120, 48, 84, 0.35, 0.8, false, ['mf', 'ff'], 93, 2, 3);
  tune('real tune, soft', 6, 80, 48, 84, 0.4, 0.8, false, ['pp'], 85, 2, 3);
  tune('real tune, pedal down', 4, 120, 48, 84, 0.45, 0.9, true, ['mf', 'mf', 'ff'], 88, 3, 4);
  tune('real tune, low notes', 5, 80, 36, 60, 0.5, 0.9, false, ['mf', 'ff'], 88, 3, 3);
  tune('real tune, quick', 7, 120, 55, 84, 0.16, 0.3, false, ['mf', 'ff'], 88, 3, 4);
  let r = tune('real tune, the key the game wants', 8, 120, 48, 84, 0.45, 0.9, false, ['mf', 'ff'], 93, 2, 3, 0);
  checks.push({ name: 'real tune, wanted key told fast', ok: r.lag[r.lag.length >> 1] <= 80, got: `${r.lag[r.lag.length >> 1].toFixed(0)} ms typical (max 80)` });
  r = tune('real tune, another key', 8, 120, 48, 84, 0.45, 0.9, false, ['mf', 'ff'], 88, 2, 3, 5);
  checks.push({ name: 'real tune, another key told once sure', ok: (r.sure || 0) / r.n >= 0.6, got: `sure ${(100 * (r.sure || 0) / r.n).toFixed(0)}% (need 60%), ${r.lag[r.lag.length >> 1].toFixed(0)} ms typical, ${r.lag[Math.floor(r.lag.length * 0.9)].toFixed(0)} ms for 9 in 10` });
}
if (want('speech')) {
  TAG = 'voice';
  /* worst case: the game is waiting for the very key each speaker lands on most often */
  const files = readdirSync(OSR).filter(f => f.endsWith('.wav')).sort(); let secs = 0, free = 0, right = 0, wrong = 0, talks = 0;
  for (const f of files) {
    const w = readWav(OSR + f), x = resample(w.ch[0], w.fs, FS); let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
    const rnd = rng(9), mic = new Float32Array(x.length + FS); for (let i = 0; i < mic.length; i++) mic[i] = 3e-4 * 1.7 * (rnd() * 2 - 1); for (let i = 0; i < x.length; i++) mic[FS + i] += x[i] * 0.3 / pk;
    const n0 = run(mic).filter(e => e.type === 'note'), count = {}; for (const e of n0) count[e.midi] = (count[e.midi] || 0) + 1;
    const top = +Object.keys(count).sort((p, q) => count[q] - count[p])[0] || 60;
    const ev = run(mic, null, core => core.setExpected([top])), n = ev.filter(e => e.type === 'note' || e.type === 'pair');
    const r = n.filter(e => e.midi === top).length, wr = n.filter(e => e.midi !== top && e.sure && e.conf >= 0.8).length;
    secs += x.length / FS; free += n0.length; right += r; wrong += wr; talks += ev.filter(e => e.type === 'talk' && e.on).length;
    if (V) console.log(`     ${f}  ${(x.length / FS).toFixed(0)}s  free ${n0.length}; waiting for ${nn(top)}: right ${r}, sure wrong ${wr} | ` + n.map(e => nn(e.midi) + ' c' + e.conf.toFixed(2) + (e.sure ? '!' : '')).join(' '));
  }
  const pm = v => (60 * v / secs).toFixed(1);
  console.log(`${'real speech'.padEnd(34)} ${secs.toFixed(0)}s in ${files.length} clips: heard with no question asked ${pm(free)} a minute; waiting for the speaker's commonest key: taken as right ${pm(right)} a minute, sure enough to mark wrong ${pm(wrong)} a minute; said "somebody is talking" ${talks} times`);
  checks.push({ name: 'real speech', ok: 60 * right / secs <= 3 && 60 * wrong / secs <= 0.5, got: `taken as right ${pm(right)} a minute (max 3), sure wrong ${pm(wrong)} a minute (max 0.5)` });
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
