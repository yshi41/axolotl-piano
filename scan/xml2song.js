/* Piano Pond, sheet music from paper: what the reader found (MusicXML, one document a page) as bars, and bars as a song in
   the game's note text. Part of the scanner (scan/), AGPL-3.0 like the reader it works with.

   A bar holds each hand's steps in order: a step is a chord (or one note, or a rest when ms is empty) and how long it
   lasts in beats (a beat is a quarter note). The top staff is the right hand, the next one down the left. Every bar is
   kept in its place, so a bar read wrong cannot push the bars after it out of line: a bar that does not add up to the
   time signature is marked odd for the player to check, and when the song is made it is filled with a rest or cut at
   the bar line. */
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], NAMES_B = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const E = 1e-3;

export function readXml(pages, parse = s => new DOMParser().parseFromString(s, 'application/xml')) {
  const bars = []; let beats = null, ts = null, fifths = null, title = '', changes = false;
  for (const xml of [].concat(pages)) {
    const doc = parse(xml); if (doc.querySelector('parsererror')) throw Error('not MusicXML');
    if (!title) title = (doc.querySelector('work-title')?.textContent || doc.querySelector('movement-title')?.textContent || '').trim();
    const parts = [...doc.querySelectorAll('part')]; if (!parts.length) continue;
    const ms = parts.map(p => [...p.children].filter(e => e.tagName == 'measure'));
    const staves = parts.map(p => +(p.querySelector('staves')?.textContent || 1));
    const clef1 = parts[0].querySelector('clef sign')?.textContent || 'G';
    const hand = (pi, s) => { if (parts.length == 1 && staves[0] == 1) return clef1 == 'F' ? 'l' : 'r'; let k = 0; for (let i = 0; i < pi; i++) k += staves[i]; return k + s - 1 == 0 ? 'r' : 'l'; };
    const div = parts.map(() => 1), n = Math.max(...ms.map(m => m.length));
    for (let mi = 0; mi < n; mi++) {
      const notes = []; let len = 0;
      parts.forEach((p, pi) => {
        /* each voice's notes follow one another: a note starts where the voice's last one ended (homr's own backups
           now and then leave the cursor in the wrong place, which would push a note past the bar line) */
        const m = ms[pi][mi]; if (!m) return; const vt = {}, vl = {}; let fw = 0;
        for (const e of m.children) {
          if (e.tagName == 'attributes') {
            const d = e.querySelector('divisions'); if (d) div[pi] = +d.textContent;
            const tb = e.querySelector('time beats'), tt = e.querySelector('time beat-type');
            if (tb && tt) { const b = +tb.textContent * 4 / +tt.textContent; if (beats == null) { beats = b; ts = tb.textContent + '/' + tt.textContent; } else if (Math.abs(b - beats) > E) changes = true; }
            const f = e.querySelector('key fifths'); if (f && fifths == null) fifths = +f.textContent;
          } else if (e.tagName == 'forward') fw += +e.querySelector('duration').textContent / div[pi];
          else if (e.tagName == 'note') {
            if (e.querySelector('grace') || e.querySelector('cue')) continue;
            const chord = !!e.querySelector('chord'), d = +(e.querySelector('duration')?.textContent || 0) / div[pi], st0 = +(e.querySelector('staff')?.textContent || 1);
            const vk = st0 + '/' + (e.querySelector('voice')?.textContent || 1); if (!chord) { vt[vk] = (vt[vk] || 0) + fw; fw = 0; }
            const at = chord ? (vl[vk] ?? 0) : (vt[vk] || 0), h = hand(pi, st0), pitch = e.querySelector('pitch');
            if (pitch) { const st = pitch.querySelector('step').textContent, al = +(pitch.querySelector('alter')?.textContent || 0), oc = +pitch.querySelector('octave').textContent;
              const ties = [...e.querySelectorAll('tie')].map(x => x.getAttribute('type'));
              notes.push({ h, t: at, d, m: 12 * (oc + 1) + STEP[st] + al, nm: al >= -1 && al <= 1 ? st + (al == 1 ? '#' : al == -1 ? 'b' : '') + oc : null, tie: ties.includes('start') }); }
            if (!chord) { vl[vk] = at; vt[vk] = at + d; }
            len = Math.max(len, vt[vk] || 0);
          }
        }
      });
      bars.push({ len, r: steps(notes.filter(x => x.h == 'r'), len), l: steps(notes.filter(x => x.h == 'l'), len) });
    }
  }
  if (beats == null) { beats = 4; ts = '4/4'; }
  const up = bars.length > 1 && bars[0].len > E && bars[0].len < beats - E ? +bars[0].len.toFixed(4) : 0;
  bars.forEach(b => delete b.len);
  return { title, beats, ts, up, fifths: fifths ?? 0, bars, changes };
}
/* one hand's notes in a bar as steps: notes that start together are a step, a step lasts until the next starts (or its
   longest note ends), and a gap is a rest */
function steps(xs, len) {
  const on = [...new Set(xs.map(x => +x.t.toFixed(4)))].sort((a, b) => a - b), out = []; let t = 0;
  on.forEach((s, k) => {
    if (s > t + E) out.push({ d: +(s - t).toFixed(4), ms: [] });
    const here = xs.filter(x => Math.abs(x.t - s) < E), nx = on[k + 1] ?? Math.max(len, s + Math.max(...here.map(x => x.d)));
    const d = Math.min(nx - s, Math.max(...here.map(x => x.d))), seen = new Map(); here.forEach(x => { if (!seen.has(x.m)) seen.set(x.m, x.nm); });
    const ms = [...seen.keys()].sort((a, b) => a - b);
    out.push({ d: +d.toFixed(4), ms, nm: ms.map(m => seen.get(m) || spell(m)), ...(here.some(x => x.tie) ? { tie: true } : {}) });
    t = s + d;
  });
  return out;
}
export const want = (i, sc) => i == 0 && sc.up ? sc.up : sc.beats;
export const sum = st => st.reduce((a, x) => a + x.d, 0);
/* the bars that do not add up: a hand with more or fewer beats than the bar holds (an empty hand is a whole-bar rest;
   the last bar may be short) */
export function oddBars(sc) {
  const o = [];
  sc.bars.forEach((b, i) => { const w = want(i, sc), last = i == sc.bars.length - 1;
    if (['r', 'l'].some(h => { const s = sum(b[h]); return b[h].length && (s > w + E || (s < w - E && !last)); })) o.push(i); });
  return o;
}
/* the bars as the game's song: each hand's steps one after another, a short bar filled with a rest, a long one cut at the
   bar line, and a note tied to the next one in the same bar joined to it (the game's sheet music cannot draw a note
   over a bar line, so a tie over one is played as two notes) */
export function toSong(sc) {
  const line = h => {
    const st = [];
    sc.bars.forEach((b, i) => { const w = want(i, sc); let t = 0;
      for (const x of b[h]) { if (t >= w - E) break; const d = Math.min(x.d, w - t); st.push({ ...x, d, bar: i }); t += d; }
      if (t < w - E && !(i == sc.bars.length - 1 && b[h].length)) { const p = st.at(-1); if (p && !p.ms.length && t > E) p.d += w - t; else st.push({ d: w - t, ms: [], bar: i }); } });
    for (let i = st.length - 2; i >= 0; i--) { const a = st[i], b = st[i + 1]; if (a.tie && a.bar == b.bar && a.ms.length && a.ms.length == b.ms.length && a.ms.every((m, k) => m == b.ms[k])) { a.d += b.d; a.tie = b.tie; st.splice(i + 1, 1); } }
    for (let i = st.length - 2; i >= 0; i--) if (!st[i].ms.length && !st[i + 1].ms.length) { st[i].d += st[i + 1].d; st.splice(i + 1, 1); }
    return st.map(x => tok(x.ms.length ? x.ms.map((m, k) => x.nm?.[k] && nameOk(x.nm[k], m) ? x.nm[k] : spell(m, sc.fifths)).join('+') : 'R', x.d)).join(' ');
  };
  return { r: line('r'), l: line('l'), beats: sc.beats, ts: sc.ts && sc.ts != sc.beats + '/4' ? sc.ts : undefined, up: sc.up || 0 };
}
/* the game's song text back as bars (to check a saved song again) */
export function fromSong(song) {
  const sc = { title: song.t || '', beats: song.beats || 4, ts: song.ts || (song.beats || 4) + '/4', up: song.up || 0, fifths: song.fifths || 0, bars: [] };
  const DUR = { '': 1, ',': .5, ';': .25, '-': .75, '.': 1.5, '_': 2, '~': 3, '=': 4 };
  for (const h of ['r', 'l']) {
    let t = 0, bi = 0, bt = 0;
    const at = () => { while (t >= bt + want(bi, sc) - E) { bt += want(bi, sc); bi++; } };
    for (const tk of (song[h] || '').trim().split(/\s+/).filter(Boolean)) {
      if (/^(pp|p|mp|mf|f|ff|<|>)$/.test(tk)) continue;
      const r = /^([A-G][#b]?\d(?:\+[A-G][#b]?\d)*|R)([,;\-._~=]|@\d+(?:\/\d+)?)?([!*]*)$/.exec(tk); if (!r) throw Error('bad note ' + tk);
      let d = r[2]?.[0] == '@' ? r[2].slice(1).split('/').map(Number).reduce((a, b) => a / b) : DUR[r[2] || ''];
      const nm = r[1] == 'R' ? [] : r[1].split('+'), ms = nm.map(midi);
      while (d > E) { at(); while (sc.bars.length <= bi) sc.bars.push({ r: [], l: [] }); const room = bt + want(bi, sc) - t, q = Math.min(d, room);
        sc.bars[bi][h].push({ d: +q.toFixed(4), ms, nm, ...(q < d - E && ms.length ? { tie: true } : {}) }); t += q; d -= q; }
    }
  }
  return sc;
}
export function midi(n) { const r = /^([A-G])(#|b)?(-?\d)$/.exec(n); return 12 * (+r[3] + 1) + STEP[r[1]] + (r[2] == '#' ? 1 : r[2] == 'b' ? -1 : 0); }
const nameOk = (n, m) => /^[A-G][#b]?\d$/.test(n) && midi(n) == m;
/* a key's name: sharps in sharp keys, flats in flat keys */
export function spell(m, fifths = 0) { return (fifths < 0 ? NAMES_B : NAMES)[m % 12] + (Math.floor(m / 12) - 1); }
/* a step's length in the game's marks: 1 a beat, ',' half, ';' quarter, '-' 3/4, '.' 1.5, '_' 2, '~' 3, '=' 4, else @a/b */
export function tok(n, d) {
  const S = { 1: '', .5: ',', .25: ';', .75: '-', 1.5: '.', 2: '_', 3: '~', 4: '=' }, k = +d.toFixed(4);
  if (S[k] != null) return n + S[k];
  for (let q = 1; q <= 48; q++) { const p = Math.round(d * q); if (p > 0 && Math.abs(p / q - d) < E) { const g = gcd(p, q); return n + '@' + p / g + '/' + q / g; } }
  return n + '@' + Math.max(1, Math.round(d * 48)) + '/48';
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
/* the old one-call form, for the measurements */
export function xml2song(pages, parse) { const sc = readXml(pages, parse); return { title: sc.title, ...toSong(sc), fifths: sc.fifths, bars: sc.bars.length, odd: oddBars(sc) }; }
/* two readings of the same page (at two sizes) as one: the reader now and then drops a note of a chord, and a dropped
   note does not upset the bar's beats. Where both readings have the same steps, a chord gets the notes of both; where
   they read a bar differently in any other way, the bar is marked unsure for the player to check (the first reading is
   kept, or the second when only it adds up). Readings with different numbers of bars cannot be matched: the first is
   used as it is */
export function mergeReads(a, b) {
  const unsure = new Set(a.unsure || []);
  if (!b || a.bars.length != b.bars.length) return { ...a, unsure: [...unsure] };
  const bars = a.bars.map((ba, i) => {
    const bb = b.bars[i], w = want(i, a), out = {};
    for (const h of ['r', 'l']) {
      const x = ba[h], y = bb[h];
      const same = x.length == y.length && x.every((s, k) => Math.abs(s.d - y[k].d) < E && !!s.ms.length == !!y[k].ms.length);
      if (same) {
        out[h] = x.map((s, k) => { const t = y[k], sa = new Set(s.ms), sb = new Set(t.ms);
          if (s.ms.length == t.ms.length && s.ms.every(m => sb.has(m))) return s;
          if (s.ms.every(m => sb.has(m)) || t.ms.every(m => sa.has(m))) { const big = s.ms.length >= t.ms.length ? s : t; return { ...big, ms: [...big.ms], nm: [...(big.nm || [])], tie: s.tie || t.tie }; }
          unsure.add(i); return s; });
      } else {
        const okA = !x.length || Math.abs(sum(x) - w) < E, okB = !y.length || Math.abs(sum(y) - w) < E;
        out[h] = !okA && okB ? y : x; unsure.add(i);
      }
    }
    return out;
  });
  return { ...a, bars, unsure: [...unsure].sort((p, q) => p - q) };
}
/* pages read one at a time, joined into one song (the first page's time signature, key and pick-up) */
export function joinPages(scs) {
  const first = scs[0], bars = [], unsure = [];
  scs.forEach(sc => { (sc.unsure || []).forEach(i => unsure.push(i + bars.length)); bars.push(...sc.bars); });
  return { ...first, bars, unsure, changes: scs.some(s => s.changes) || scs.some(s => Math.abs(s.beats - first.beats) > E) };
}
