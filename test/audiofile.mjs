/* Readers for the real recordings used by the tests (kept out of the repo, see test/samples/README in the test header). */
import { readFileSync } from 'node:fs';

/* AIFF, 16 or 24 bit, any channel count; a file cut short is fine. Returns { fs, ch: [Float32Array...] } */
export function readAiff(path) {
  const b = readFileSync(path); if (b.toString('latin1', 0, 4) !== 'FORM') throw new Error('not AIFF: ' + path);
  let p = 12, nch = 0, bits = 0, fs = 0, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('latin1', p, p + 4), len = b.readUInt32BE(p + 4), at = p + 8;
    if (id === 'COMM') { nch = b.readUInt16BE(at); bits = b.readUInt16BE(at + 6); const ex = b.readUInt16BE(at + 8) & 0x7fff, hi = b.readUInt32BE(at + 10); fs = hi * Math.pow(2, ex - 16383 - 31); }
    else if (id === 'SSND') { const off = b.readUInt32BE(at); data = b.subarray(at + 8 + off, Math.min(b.length, at + len)); break; }
    p = at + len + (len & 1);
  }
  if (!data || !nch) throw new Error('no sound in ' + path);
  const by = bits / 8, n = Math.floor(data.length / (by * nch)), ch = []; for (let c = 0; c < nch; c++) ch.push(new Float32Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < nch; c++) { const q = (i * nch + c) * by; ch[c][i] = by === 2 ? data.readInt16BE(q) / 32768 : data.readIntBE(q, by) / Math.pow(2, bits - 1); }
  return { fs: Math.round(fs), ch };
}

/* WAV, 16-bit PCM */
export function readWav(path) {
  const b = readFileSync(path); if (b.toString('latin1', 0, 4) !== 'RIFF') throw new Error('not WAV: ' + path);
  let p = 12, nch = 1, fs = 0, bits = 16, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('latin1', p, p + 4), len = b.readUInt32LE(p + 4), at = p + 8;
    if (id === 'fmt ') { nch = b.readUInt16LE(at + 2); fs = b.readUInt32LE(at + 4); bits = b.readUInt16LE(at + 14); }
    else if (id === 'data') { data = b.subarray(at, Math.min(b.length, at + len)); break; }
    p = at + len + (len & 1);
  }
  if (!data || bits !== 16) throw new Error('unsupported WAV: ' + path);
  const n = Math.floor(data.length / (2 * nch)), ch = []; for (let c = 0; c < nch; c++) ch.push(new Float32Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < nch; c++) ch[c][i] = data.readInt16LE((i * nch + c) * 2) / 32768;
  return { fs, ch };
}

/* change the sample rate (windowed sinc) */
export function resample(x, from, to) {
  if (from === to) return x;
  const r = to / from, n = Math.floor(x.length * r), y = new Float32Array(n), cut = Math.min(1, r) * 0.94, half = 16;
  for (let i = 0; i < n; i++) {
    const c = i / r, i0 = Math.floor(c); let s = 0;
    for (let k = i0 - half + 1; k <= i0 + half; k++) { if (k < 0 || k >= x.length) continue; const d = c - k, a = Math.PI * d * cut, w = 0.5 + 0.5 * Math.cos(Math.PI * d / half); s += x[k] * (d === 0 ? 1 : Math.sin(a) / a) * w * cut; }
    y[i] = s;
  }
  return y;
}

/* 16-bit mono WAV bytes */
export function wavBytes(x, fs) {
  const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(fs, 24); b.writeUInt32LE(fs * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  return b;
}
