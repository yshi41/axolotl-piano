/* Test sounds: a physical-ish piano, a room, and the game's own sounds. No recordings needed.
   The piano here is deliberately NOT built from the ear's own tables: stiffness, stretch and
   overtone strengths are randomised around independent formulas. */

export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const stiff = m => 1e-4 * (m >= 40 ? 2 ** ((m - 40) / 9.5) : 2 ** ((40 - m) / 12));
const rails = m => m < 45 ? -0.045 * (45 - m) ** 2 : m > 75 ? 0.028 * (m - 75) ** 2 : 0;
export const hz = m => 440 * 2 ** ((m - 69) / 12);

/* one struck piano key. o: amp (peak), vel 0..1 (brightness), cents (how far this piano is off),
   dur seconds, hold seconds until the damper falls, rnd */
export function pianoNote(fs, m, o = {}) {
  const rnd = o.rnd || Math.random, amp = o.amp ?? 0.2, vel = o.vel ?? 0.7, dur = o.dur ?? 1.5, hold = o.hold ?? 99;
  const n = Math.round(dur * fs), out = new Float32Array(n);
  const f1 = hz(m) * 2 ** (((o.cents || 0) + rails(m) * (0.5 + rnd() * 0.8) + (rnd() - 0.5) * 4) / 1200);
  const B = stiff(m) * (o.bscale ?? (0.6 + rnd() * 1.1));
  const p = 0.5 + (m - 21) / 87 * 1.3 + (1 - vel) * 0.9;
  const strike = 7 + rnd() * 2.5;
  const tau1 = Math.min(2.5, Math.max(0.08, 1.6 * 2 ** (-(m - 36) / 16)));
  const ta = (0.006 - 0.004 * Math.min(1, Math.max(0, (m - 36) / 48))) * fs;
  const strings = m < 40 ? 1 : 2, top = Math.min(0.45 * fs, 9000);
  for (let k = 1; k <= 48; k++) {
    const fk = k * f1 * Math.sqrt((1 + B * k * k) / (1 + B)); if (fk > top) break;
    let a = k ** -p * (0.15 + Math.abs(Math.sin(Math.PI * k / strike))) * 10 ** ((rnd() - 0.5) * 10 / 20);
    a /= Math.sqrt(1 + (75 / fk) ** 4);                                   /* the soundboard barely carries the deep bass */
    const tk = tau1 / (1 + 0.15 * (k - 1));
    for (let s = 0; s < strings; s++) {
      const f = fk * 2 ** ((s ? 0.3 + rnd() * 1.2 : 0) / 1200), w = 2 * Math.PI * f / fs, cw = Math.cos(w), sw = Math.sin(w);
      const ph = rnd() * 2 * Math.PI, d1 = Math.exp(-1 / (tk * fs)), d2 = Math.exp(-1 / (4 * tk * fs)), g = a * (s ? 0.6 : 1);
      let x = Math.cos(ph), y = Math.sin(ph), e1 = 0.7, e2 = 0.3;
      for (let i = 0; i < n; i++) {
        const at = i < 5 * ta ? 1 - Math.exp(-i / ta) : 1;
        out[i] += g * (e1 + e2) * at * y;
        const nx = x * cw - y * sw; y = x * sw + y * cw; x = nx; e1 *= d1; e2 *= d2;
      }
    }
  }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(out[i]));
  const th = (o.thump ?? 0.18) * pk; let lpz = 0;                           /* hammer thump */
  for (let i = 0; i < Math.min(n, 0.06 * fs); i++) { lpz += 0.1 * ((rnd() * 2 - 1) - lpz); out[i] += th * 3 * lpz * Math.exp(-i / (0.012 * fs)); }
  const h0 = Math.round(hold * fs);
  for (let i = h0; i < n; i++) out[i] *= Math.exp(-(i - h0) / (0.07 * fs));
  pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(out[i]));
  const sc = amp / (pk || 1); for (let i = 0; i < n; i++) out[i] *= sc;
  return out;
}

export function add(dst, src, at, gain = 1) { at = Math.round(at); for (let i = Math.max(0, -at); i < src.length && at + i < dst.length; i++) dst[at + i] += gain * src[i]; return dst; }
export function noise(dst, level, rnd, pink = 0.7) { let z = 0; for (let i = 0; i < dst.length; i++) { const w = rnd() * 2 - 1; z += 0.02 * (w - z); dst[i] += level * ((1 - pink) * w + pink * 6 * z); } return dst; }

function biquad(x, b0, b1, b2, a1, a2) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
export function highpass(fs, x, fc, q = 0.707) { const w = 2 * Math.PI * fc / fs, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; return biquad(x, (1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - al) / a0); }
export function lowpass(fs, x, fc, q = 0.707) { const w = 2 * Math.PI * fc / fs, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; return biquad(x, (1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - al) / a0); }
function peakf(fs, x, fc, q, gainDb) { const A = 10 ** (gainDb / 40), w = 2 * Math.PI * fc / fs, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al / A; return biquad(x, (1 + al * A) / a0, -2 * c / a0, (1 - al * A) / a0, -2 * c / a0, (1 - al / A) / a0); }
export function delay(x, samples) { const y = new Float32Array(x.length); for (let i = samples; i < x.length; i++) y[i] = x[i - samples]; return y; }

/* a small room: four combs and two all-passes. wet 0..1 */
export function room(fs, x, rt60 = 0.4, wet = 0.25) {
  const y = new Float32Array(x.length), combs = [0.0297, 0.0371, 0.0411, 0.0437].map(t => Math.round(t * fs));
  for (const d of combs) { const g = 10 ** (-3 * d / fs / rt60), buf = new Float32Array(d); let p = 0; for (let i = 0; i < x.length; i++) { const o = buf[p]; buf[p] = x[i] + g * o; p = (p + 1) % d; y[i] += o * 0.25; } }
  let z = y; for (const t of [0.005, 0.0017]) { const d = Math.round(t * fs), buf = new Float32Array(d), o2 = new Float32Array(x.length); let p = 0; for (let i = 0; i < x.length; i++) { const b = buf[p], v = z[i] + 0.5 * b; buf[p] = v; p = (p + 1) % d; o2[i] = b - 0.5 * v; } z = o2; }
  const out = new Float32Array(x.length); for (let i = 0; i < x.length; i++) out[i] = (1 - wet) * x[i] + wet * 2 * z[i]; return out;
}

/* ---- the game's own sounds, as index.html makes them ---- */
export function gameTone(fs, m, dur = 1.3, vel = 0.7) {
  const n = Math.round((dur + 0.05) * fs), o = new Float32Array(n), f = hz(m);
  for (let i = 0; i < n; i++) {
    const t = i / fs, g = t < 0.006 ? vel * 0.42 * t / 0.006 : t < 0.3 ? vel * 0.42 * (0.14 / 0.42) ** ((t - 0.006) / 0.294) : vel * 0.14 * (0.0001 / (vel * 0.14)) ** ((t - 0.3) / Math.max(0.01, dur - 0.3));
    let tri = 0; for (let k = 1, s = 1; k <= 9; k += 2, s = -s) tri += s * Math.sin(2 * Math.PI * f * k * t) / (k * k);
    o[i] = g * (0.81 * tri + 0.38 * Math.sin(2 * Math.PI * 2 * f * t) + 0.12 * Math.sin(2 * Math.PI * 3 * f * t) + 0.05 * Math.sin(2 * Math.PI * 4.02 * f * t));
  }
  return o;
}
export function gameTick(fs, acc) { const n = Math.round(0.07 * fs), o = new Float32Array(n), f = acc ? 1760 : 1180; for (let i = 0; i < n; i++) { const t = i / fs; o[i] = 0.09 * (0.0001 / 0.09) ** (t / 0.05) * (Math.sin(2 * Math.PI * f * t) >= 0 ? 1 : -1); } return o; }
export function gameBell(fs, m, v = 0.3, dur = 0.9) { const n = Math.round((dur + 0.1) * fs), o = new Float32Array(n), f = hz(m); for (const [h, a] of [[1, 1], [2.76, 0.25], [5.4, 0.08]]) { const d = dur / h ** 0.3; for (let i = 0; i < n; i++) { const t = i / fs; o[i] += v * a * Math.min(1, t / 0.005) * (0.0001 / (v * a)) ** (t / d) * Math.sin(2 * Math.PI * f * h * t); } } return o; }

/* a talking voice: a buzzing source with gliding pitch through three moving resonances, in syllables */
export function voice(fs, dur, rnd, base = 230) {
  const n = Math.round(dur * fs), src = new Float32Array(n); let ph = 0, f0 = base, tgt = base, amp = 0, aT = 0, sy = 0, hiss = 0;
  for (let i = 0; i < n; i++) {
    if (--sy <= 0) { sy = Math.round((0.09 + rnd() * 0.22) * fs); tgt = base * 2 ** ((rnd() - 0.45) * 0.7); aT = rnd() < 0.18 ? 0 : 0.5 + rnd() * 0.5; hiss = rnd() < 0.2 ? 0.25 : 0; }
    f0 += (tgt - f0) * 6 / fs * 3; amp += (aT - amp) * 60 / fs; ph += f0 / fs; if (ph >= 1) ph -= 1;
    src[i] = amp * ((2 * ph - 1) * 0.6 + (ph < 0.12 ? 0.8 : -0.1)) + hiss * amp * (rnd() * 2 - 1) * 0.3;
  }
  let y = new Float32Array(n);
  const F = [[500 + rnd() * 500, 8, 14], [1300 + rnd() * 900, 9, 12], [2700 + rnd() * 500, 8, 9]];
  const seg = Math.round(0.5 * fs);
  for (let s0 = 0; s0 < n; s0 += seg) { let part = src.subarray(s0, Math.min(n, s0 + seg)); for (const [fc, q, g] of F) part = peakf(fs, part, fc * (0.75 + rnd() * 0.5), q, g); y.set(part, s0); }
  y = lowpass(fs, y, 6000); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(y[i])); for (let i = 0; i < n; i++) y[i] *= 0.4 / (pk || 1);
  return y;
}

/* what the game's output sounds like by the time the microphone hears it */
export function speakerToMic(fs, ref, o = {}) {
  const gain = o.gain ?? 0.2, d = Math.round((o.delay ?? 0.06) * fs), drive = o.drive ?? 1.5;
  let y = new Float32Array(ref.length); for (let i = 0; i < ref.length; i++) y[i] = Math.tanh(ref[i] * drive) / drive;
  y = highpass(fs, y, o.lo ?? 280); y = lowpass(fs, y, o.hi ?? 7000); y = peakf(fs, y, 1800, 2, 5);
  y = room(fs, y, o.rt60 ?? 0.3, o.wet ?? 0.2); y = delay(y, d);
  for (let i = 0; i < y.length; i++) y[i] *= gain; return y;
}

/* a stretch of the game being itself: demo notes, ticks, jingles and talk. Returns the game's output signal. */
export function gameSession(fs, dur, rnd) {
  const out = new Float32Array(Math.round(dur * fs)); let t = 0.3;
  while (t < dur - 3) {
    const r = rnd();
    if (r < 0.3) { const k = 1 + Math.floor(rnd() * 5); for (let i = 0; i < k; i++) add(out, gameTone(fs, 48 + Math.floor(rnd() * 37), 0.5 + rnd() * 0.8, 0.5 + rnd() * 0.3), (t + i * (0.3 + rnd() * 0.3)) * fs); t += k * 0.45 + 0.8; }
    else if (r < 0.45) { [84, 88, 91].forEach((m, i) => add(out, gameBell(fs, m, 0.2 + rnd() * 0.2), (t + 0.04 + i * 0.07) * fs)); t += 1.2; }
    else if (r < 0.6) { for (let i = 0; i < 8; i++) add(out, gameTick(fs, i % 4 === 0), (t + i * 0.5) * fs); t += 4.3; }
    else { const d = 1 + rnd() * 3; add(out, voice(fs, d, rnd, 200 + rnd() * 120), t * fs, 1.15); t += d + 0.3 + rnd(); }
    t += rnd() * 1.5;
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i] * 0.9));
  return out;
}

export function clap(fs, rnd, amp = 0.4) { const n = Math.round(0.08 * fs), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = amp * (rnd() * 2 - 1) * Math.exp(-i / (0.008 * fs)); return highpass(fs, o, 600); }
export function knock(fs, rnd, amp = 0.4) { const n = Math.round(0.12 * fs), o = new Float32Array(n), f = 90 + rnd() * 120; for (let i = 0; i < n; i++) o[i] = amp * Math.exp(-i / (0.015 * fs)) * (Math.sin(2 * Math.PI * f * i / fs) + 0.5 * (rnd() * 2 - 1)); return o; }
