/* What each listening window thought. Notes are midi:amp@seconds/hold, e.g.
   node test/dbg.mjs "49:0.24@0.6/0.5 37:0.2@1.0"      env: SEED, CENTS, ROOM=1, FS, FROM (seconds; print windows after this) */
import { createRequire } from 'node:module'; import * as S from './synth.mjs';
const { EarCore } = createRequire(import.meta.url)('../ear.js');
const N = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], nn = m => N[m % 12] + (Math.floor(m / 12) - 1);
const fs = +process.env.FS || 48000, rnd = S.rng(+process.env.SEED || 5), from = +process.env.FROM || 0;
const list = (process.argv[2] || '60:0.15@0.6').split(/\s+/).map(x => { const [a, b] = x.split('@'), [m, amp] = a.split(':'), [t, hold] = (b || '0.6').split('/'); return { m: +m, amp: +amp || 0.15, t: +t, hold: hold ? +hold : 0.7 }; });
let mic = new Float32Array(Math.round(fs * (Math.max(...list.map(x => x.t)) + 1.5)));
for (const x of list) S.add(mic, S.pianoNote(fs, x.m, { amp: x.amp, vel: +process.env.VEL || 0.7, rnd, dur: 2.5, hold: x.hold, cents: +process.env.CENTS || 0 }), x.t * fs);
if (process.env.ROOM) mic = S.room(fs, mic, 0.55, 0.4);
S.noise(mic, 2e-4, S.rng(3));
const core = new EarCore(fs);
core.dbg = (i, j, st, res) => { if (st / fs < from) return; const top = []; for (let k = 21; k <= 108; k++) if (core.conf[k] > 0.05) top.push(k); top.sort((a, b) => core.conf[b] - core.conf[a]);
  console.log(`  win ${String(core.sizes[i]).padStart(4)} #${j} @${(st / fs).toFixed(3)}s -> ${res ? (res.key >= 0 ? nn(res.key) + ' ' + res.conf.toFixed(2) : 'deferred') : 'none'} | ` + top.slice(0, 5).map(k => `${nn(k)} c${core.conf[k].toFixed(2)} E${core.kE[k].toFixed(2)} H${core.kH[k].toFixed(2)} V${core.kV[k].toFixed(2)} r${core.kR[k].toFixed(0)}`).join('  ')); };
for (let i = 0; i + 128 <= mic.length; i += 128) for (const e of core.push(mic.subarray(i, i + 128), null, i / fs)) if (e.type !== 'level') console.log(e.type, e.midi != null ? nn(e.midi) : '', 'at', (e.s / fs).toFixed(3) + 's', e.conf != null ? 'conf ' + e.conf.toFixed(2) + ' lag ' + (e.lag * 1000).toFixed(0) + 'ms' : '', e.best != null ? 'best ' + e.best.toFixed(2) : '');
