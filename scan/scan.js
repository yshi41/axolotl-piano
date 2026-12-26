/* Piano Pond, add a song from paper (Yan 12/26: "Give an option to take a picture and upload the song to the game. Or
   import a PDF."). A picture or a PDF of sheet music is read on this device by homr (homr-web, the browser port of homr's
   optical music recognition; nothing is sent anywhere), shown as music next to the picture with the bars that do not add
   up marked, played back, fixed by hand, and saved on this device only, under Songs > My sheet music. The scanner is
   AGPL-3.0, like homr (see LICENSE here); the game only reads the songs it saves. */
import { readXml, toSong, fromSong, oddBars, mergeReads, joinPages, want, sum, spell, midi, E } from './xml2song.js';

const $ = s => document.querySelector(s), KEY = 'apond.paper', VERSION = 'scan-1';
const S = { pages: [], sc: null, sel: null, rec: null, busy: false, fixId: null, playing: null };
const say = (t, cls = '') => { const p = $('#msg'); p.textContent = t; p.className = 'msg ' + cls; };
const list = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

/* ---- the service worker makes this page cross-origin isolated (GitHub Pages sends no such headers), which lets the
   reader use every core; the first visit reloads once when it takes over ---- */
(async () => {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || !(window.PP_SW || /\.github\.io$/i.test(location.hostname))) return;
  try { await navigator.serviceWorker.register('../sw.js', { scope: '../' }); } catch { return; }
  if (!crossOriginIsolated && !sessionStorage.getItem('pp-scan-coi')) {
    const go = () => { sessionStorage.setItem('pp-scan-coi', '1'); location.reload(); };
    if (navigator.serviceWorker.controller) go(); else navigator.serviceWorker.addEventListener('controllerchange', go, { once: true });
  }
})();

/* ---------- 1. the pages ---------- */
async function addFiles(files) {
  for (const f of files) {
    try {
      if (f.type == 'application/pdf' || /\.pdf$/i.test(f.name)) await addPdf(f);
      else await addImage(f, f.name);
    } catch (e) { say(`Could not open ${f.name}: ${e.message || e}`, 'bad'); }
  }
  drawPages();
}
/* a photo straight from a phone is big: kept at most 2400 pixels on its long side, turned the right way up */
async function addImage(blob, name) {
  const bm = await createImageBitmap(blob, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(bm.width, bm.height));
  const c = new OffscreenCanvas(Math.round(bm.width * k), Math.round(bm.height * k)), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height);
  const out = await c.convertToBlob({ type: 'image/jpeg', quality: .92 });
  S.pages.push({ name, blob: out, url: URL.createObjectURL(out) });
}
let PDF = null;
async function addPdf(file) {
  if (!PDF) { PDF = await import('./vendor/pdf.min.mjs'); PDF.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href; }
  const doc = await PDF.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  if (doc.numPages > 12) say(`That PDF has ${doc.numPages} pages; the first 12 are added.`);
  for (let i = 1; i <= Math.min(12, doc.numPages); i++) {
    const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 1600 / v0.width });
    const c = new OffscreenCanvas(Math.round(v.width), Math.round(v.height)), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: g, viewport: v }).promise;
    const out = await c.convertToBlob({ type: 'image/png' });
    S.pages.push({ name: `${file.name}, page ${i}`, blob: out, url: URL.createObjectURL(out) });
  }
  await doc.destroy();
}
function drawPages() {
  $('#pages').innerHTML = S.pages.map((p, i) => `<figure><img src="${p.url}" alt="page ${i + 1}"><figcaption>Page ${i + 1}
    <span>${i ? `<button class="mini" data-up="${i}" title="Move up">↑</button>` : ''}<button class="mini" data-rm="${i}" title="Take this page out">✕</button></span></figcaption></figure>`).join('');
  $('#read').hidden = !S.pages.length; $('#pick').classList.toggle('some', S.pages.length > 0);
  $('#addmore').hidden = !S.pages.length;
}
$('#pages').onclick = e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rm != null) { S.pages.splice(+b.dataset.rm, 1); drawPages(); }
  if (b.dataset.up != null) { const i = +b.dataset.up; [S.pages[i - 1], S.pages[i]] = [S.pages[i], S.pages[i - 1]]; drawPages(); } };
for (const id of ['#fcam', '#fimg', '#fpdf']) $(id).onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };

/* ---------- 2. reading ---------- */
async function recognizer(prefer) {
  if (S.rec && !prefer) return S.rec;
  if (S.rec) { try { S.rec.dispose(); } catch { } }
  const { createRecognizer } = await import('./vendor/homr.js');
  S.rec = await createRecognizer({ baseUrl: new URL('./models', location.href).href, prefer: prefer || window.PP_SCAN_PREFER || 'webgpu',
    createWorker: () => new Worker(new URL('./vendor/homr-worker.js', import.meta.url), { type: 'module' }) });
  return S.rec;
}
const MB = b => Math.round(b / 1e6);
async function second(blob) {
  const bm = await createImageBitmap(blob), f = bm.width < 2000 ? Math.min(1.6, 2600 / bm.width) : .65, c = new OffscreenCanvas(Math.round(bm.width * f), Math.round(bm.height * f)), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, c.width, c.height); return c.convertToBlob({ type: 'image/jpeg', quality: .92 });
}
$('#read').onclick = async () => {
  if (S.busy || !S.pages.length) return; S.busy = true; $('#read').disabled = true; const bar = $('#prog'); bar.hidden = false;
  const scs = [], skipped = [];
  try {
    say('Getting the music reader ready…');
    let rec = await recognizer();
    for (let i = 0; i < S.pages.length; i++) {
      const lead = S.pages.length > 1 ? `Page ${i + 1} of ${S.pages.length}: ` : '';
      /* a graphics chip the reader cannot use properly reads nothing: the page is read again without it */
      const look = async (blob, what) => { let r = await look1(blob, what); if (!r.ok && S.rec.backend == 'webgpu' && ['not_music', 'engine_failed', 'worker_lost'].includes(r.error)) { rec = await recognizer('wasm-threads'); r = await look1(blob, what); } return r; };
      const look1 = async (blob, what) => rec.recognizePage(blob, { ocr: false, onProgress: p => {
        if (p.stage == 'models') { say(`Getting the music reader ready (only the first time): ${MB(p.done)} of ${MB(p.total)} MB…`); bar.value = p.total ? p.done / p.total : 0; }
        else { say(lead + what); bar.removeAttribute('value'); } } });
      const r = await look(S.pages[i].blob, 'reading the music…');
      /* a page with no music on it (a cover, words) is left out when there are other pages */
      if (!r.ok && r.error == 'not_music' && S.pages.length > 1) { skipped.push(i + 1); continue; }
      if (!r.ok) throw Error(r.error == 'not_music' ? `I could not find music on page ${i + 1}. Take the picture again: flat, in good light, with the music filling it.`
        : r.error == 'engine_missing' ? 'The music reader did not download. Check the internet connection and try again.'
        : r.error == 'tablature_only' ? `Page ${i + 1} is guitar tab, not piano music.` : `The reader stopped on page ${i + 1} (${r.error}). Try again, or try a sharper picture.`);
      /* a second look at the page, larger (or smaller when it is big): the two readings are matched bar by bar */
      const r2 = await look(await second(S.pages[i].blob), 'reading it a second time, to check…');
      scs.push(mergeReads(readXml(r.musicXml), r2.ok ? readXml(r2.musicXml) : null));
    }
    if (!scs.length) throw Error('I could not find music on these pages. Take the pictures again: flat, in good light, with the music filling them.');
    const sc = joinPages(scs); sc.skipped = skipped;
    if (!sc.bars.length || !sc.bars.some(b => b.r.length || b.l.length)) throw Error('I could not read any notes. Take the picture again: flat, in good light, with the music filling it.');
    S.sc = sc; S.sel = null; review();
  } catch (e) { say(e.message || String(e), 'bad'); }
  finally { S.busy = false; $('#read').disabled = false; bar.hidden = true; }
};

/* ---------- 3. checking and fixing ---------- */
function review() {
  const sc = S.sc; $('#step1').hidden = true; $('#step2').hidden = false;
  $('#title').value = $('#title').value || sc.title || ''; $('#ts').value = sc.ts && [...$('#ts').options].some(o => o.value == sc.ts) ? sc.ts : 'other';
  if ($('#ts').value == 'other') { const o = document.createElement('option'); o.value = sc.ts; o.textContent = sc.ts; $('#ts').prepend(o); $('#ts').value = sc.ts; }
  $('#pics').innerHTML = S.pages.map((p, i) => `<img src="${p.url}" alt="page ${i + 1}">`).join('') || '<p class="note">No picture: this song was saved before, and its picture was not kept.</p>';
  draw();
}
let VT = null;
async function vrv() {
  if (VT) return VT;
  const [{ default: mod }, { VerovioToolkit }] = await Promise.all([import('./vendor/verovio-module.mjs'), import('./vendor/verovio.mjs')]);
  VT = new VerovioToolkit(await mod()); return VT;
}
/* the bars to check: those that do not add up, and those the two readings disagreed on (until the player has looked) */
const check = () => { const odd = oddBars(S.sc), uns = (S.sc.unsure || []).filter(i => !odd.includes(i) && i < S.sc.bars.length); return { odd, uns, all: [...odd, ...uns].sort((a, b) => a - b) }; };
function summary() {
  const sc = S.sc, { odd, uns, all } = check(), n = sc.bars.reduce((a, b) => a + b.r.reduce((x, s) => x + s.ms.length, 0) + b.l.reduce((x, s) => x + s.ms.length, 0), 0);
  $('#sum').innerHTML = `I read <b>${n}</b> notes in <b>${sc.bars.length}</b> bars.` + (odd.length
    ? ` <span class="warn">⚠ ${odd.length == 1 ? '1 bar does' : odd.length + ' bars do'} not add up: bar${odd.length > 1 ? 's' : ''} ${odd.map(i => i + 1).join(', ')}, in orange. Compare ${odd.length > 1 ? 'them' : 'it'} with the picture, then tap a note to fix it.</span>`
    : '') + (uns.length ? ` <span class="warn">⚠ The reader was not sure about bar${uns.length > 1 ? 's' : ''} ${uns.map(i => i + 1).join(', ')} (orange too): check ${uns.length > 1 ? 'them' : 'it'} against the picture, fix anything wrong, then tap ✓ This bar is right.</span>` : '')
    + (sc.skipped?.length ? ` <span class="warn">Page${sc.skipped.length > 1 ? 's' : ''} ${sc.skipped.join(', ')} had no music I could read and ${sc.skipped.length > 1 ? 'were' : 'was'} left out.</span>` : '')
    + (!all.length ? ' Every bar adds up. Play it, and compare it with the picture: the reader can still get a note wrong.' : '') + (sc.changes ? ' <span class="warn">The time signature changes in this music; the song uses the first one.</span>' : '');
  return all;
}
async function draw() {
  const odd = summary(), tk = await vrv(), box = $('#music');
  tk.setOptions({ pageWidth: Math.max(600, Math.round(box.clientWidth / .4)), scale: 40, adjustPageHeight: true, breaks: 'auto', footer: 'none', header: 'none', svgViewBox: true, pageMarginTop: 30, pageMarginBottom: 30 });
  tk.loadData(barsXml(S.sc, odd));
  let svg = ''; for (let p = 1; p <= tk.getPageCount(); p++) svg += tk.renderToSVG(p);
  box.innerHTML = svg; selDraw();
}
/* the bars as MusicXML for the music shown: each step's notes carry its place (s-bar-hand-step-note), the odd bars are
   orange and the picked step blue */
const TYPES = [[192, 'whole', 0], [144, 'half', 1], [96, 'half', 0], [72, 'quarter', 1], [48, 'quarter', 0], [36, 'eighth', 1], [24, 'eighth', 0], [18, '16th', 1], [12, '16th', 0], [6, '32nd', 0], [3, '64th', 0]];
function pieces(q) { const out = []; let n = 0; while (q > 0 && n++ < 12) { const p = TYPES.find(x => x[0] <= q) || TYPES.at(-1); out.push(p); q -= p[0]; } return out; }
const keyAlter = f => { const o = {}; 'FCGDAEB'.slice(0, Math.max(0, f)).split('').forEach(s => o[s] = 1); 'BEADGCF'.slice(0, Math.max(0, -f)).split('').forEach(s => o[s] = -1); return o; };
function barsXml(sc, odd) {
  const D = 48, [tb, tt] = (sc.ts || sc.beats + '/4').split('/').map(Number), ks = keyAlter(sc.fifths || 0);
  let x = `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name></part-name></score-part></part-list><part id="P1">`;
  sc.bars.forEach((b, bi) => {
    const w = want(bi, sc), col = odd.includes(bi) ? ' color="#E67E22"' : '';
    x += `<measure number="${bi + 1}" id="m-${bi}"${bi == 0 && sc.up ? ' implicit="yes"' : ''}>`;
    if (bi == 0) x += `<attributes><divisions>${D}</divisions><key><fifths>${sc.fifths || 0}</fifths></key><time><beats>${tb}</beats><beat-type>${tt}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>`;
    let longest = 0;
    ['r', 'l'].forEach((h, hi) => {
      const st = b[h]; let t = 0; const state = {};
      if (hi) x += `<backup><duration>${Math.round(longest)}</duration></backup>`;
      if (!st.length) { x += `<note id="s-${bi}-${h}-e"${col}><rest measure="yes"/><duration>${Math.round(w * D)}</duration><voice>${hi ? 5 : 1}</voice><staff>${hi + 1}</staff></note>`; t = w * D; }
      st.forEach((s, k) => {
        const ps = pieces(Math.round(s.d * D)), picked = S.sel && S.sel.b == bi && S.sel.h == h && S.sel.k == k, c = picked ? ' color="#1E7BFF"' : col;
        ps.forEach((p, pi) => {
          const more = pi < ps.length - 1, tieIn = pi > 0, tieOut = more || (s.tie && pi == ps.length - 1);
          if (!s.ms.length) { x += `<note id="s-${bi}-${h}-${k}-r${pi}"${c}><rest/><duration>${p[0]}</duration><voice>${hi ? 5 : 1}</voice><type>${p[1]}</type>${p[2] ? '<dot/>' : ''}<staff>${hi + 1}</staff></note>`; return; }
          s.ms.forEach((m, j) => {
            const nm = s.nm?.[j] && midi(s.nm[j]) == m ? s.nm[j] : spell(m, sc.fifths), st0 = nm[0], al = nm.includes('#') ? 1 : nm[1] == 'b' ? -1 : 0, oc = nm.at(-1), key = st0 + oc;
            let acc = ''; if (pi == 0) { const cur = state[key] ?? (ks[st0] || 0); if (al != cur) { acc = `<accidental>${al == 1 ? 'sharp' : al == -1 ? 'flat' : 'natural'}</accidental>`; state[key] = al; } }
            x += `<note id="s-${bi}-${h}-${k}-${j}-${pi}"${c}>${j ? '<chord/>' : ''}<pitch><step>${st0}</step>${al ? `<alter>${al}</alter>` : ''}<octave>${oc}</octave></pitch><duration>${p[0]}</duration>${tieIn ? '<tie type="stop"/>' : ''}${tieOut ? '<tie type="start"/>' : ''}<voice>${hi ? 5 : 1}</voice><type>${p[1]}</type>${p[2] ? '<dot/>' : ''}${acc}<staff>${hi + 1}</staff>${tieIn || tieOut ? `<notations>${tieIn ? '<tied type="stop"/>' : ''}${tieOut ? '<tied type="start"/>' : ''}</notations>` : ''}</note>`;
          });
        });
        t += s.d * D;
      });
      longest = Math.max(longest, t);
    });
    x += '</measure>';
  });
  return x + '</part></score-partwise>';
}
/* tap a note (or a rest): it is picked, and the buttons under the music change it */
$('#music').onclick = e => {
  /* a finger is bigger than a note head: a tap near a note (within 28 pixels) picks the nearest one */
  let g = e.target.closest('g[id^="s-"]'); const m = e.target.closest('g[id^="m-"]');
  if (!g) { let best = 28; for (const n of $('#music').querySelectorAll('g.note[id^="s-"],g.rest[id^="s-"]')) { const r = n.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = Math.hypot(dx, dy); if (d < best) { best = d; g = n; } } }
  if (g) { const [, b, h, k] = g.id.split('-'); S.sel = { b: +b, h, k: k == 'e' ? -1 : +k }; }
  else if (m) { S.sel = { b: +m.id.slice(2), h: 'r', k: -1 }; }
  else return;
  draw(); if (S.sel.k >= 0) { const s = S.sc.bars[S.sel.b][S.sel.h][S.sel.k]; if (s.ms.length) playSteps([{ ms: s.ms, d: Math.min(s.d, 1.5) }], 100); }
};
const LENS = [.25, .5, .75, 1, 1.5, 2, 3, 4], LENN = { .25: 'sixteenth', .5: 'eighth', .75: 'dotted eighth', 1: 'quarter', 1.5: 'dotted quarter', 2: 'half', 3: 'dotted half', 4: 'whole' };
function selDraw() {
  const p = $('#edit'), s = S.sel; p.hidden = !s; if (!s) return;
  $('#eok').hidden = !(S.sc.unsure || []).includes(s.b);
  const bar = S.sc.bars[s.b], st = s.k >= 0 ? bar[s.h][s.k] : null, w = want(s.b, S.sc), f = sum(bar[s.h]);
  const what = st ? (st.ms.length ? (st.nm?.length ? st.nm : st.ms.map(m => spell(m, S.sc.fifths))).join(' + ').replace(/(\d)/g, '$1') : 'a rest') + `, ${LENN[st.d] || st.d + ' beats'}${st.tie && st.ms.length ? ', tied to the next note' : ''}` : 'no note picked';
  $('#ewhat').innerHTML = `<b>Bar ${s.b + 1}, ${s.h == 'r' ? 'right hand (top)' : 'left hand (bottom)'}:</b> ${what}. <span class="${Math.abs(f - w) > E && bar[s.h].length ? 'warn' : ''}">This hand has ${+f.toFixed(3)} of the bar's ${w} beats.</span>`;
  p.querySelectorAll('[data-e]').forEach(b => { const need = b.dataset.need; b.disabled = need == 'step' ? !st : need == 'note' ? !(st && st.ms.length) : false; });
}
$('#edit').onclick = e => {
  const b = e.target.closest('[data-e]'); if (!b || b.disabled) return; const s = S.sel, bar = S.sc.bars[s.b], arr = bar[s.h], st = arr[s.k], a = b.dataset.e;
  const set = (ms) => { st.ms = [...new Set(ms)].filter(m => m >= 21 && m <= 108).sort((x, y) => x - y); st.nm = st.ms.map(m => spell(m, S.sc.fifths)); };
  if (a == 'up' || a == 'down') set(st.ms.map(m => m + (a == 'up' ? 1 : -1)));
  else if (a == 'oup' || a == 'odown') set(st.ms.map(m => m + (a == 'oup' ? 12 : -12)));
  else if (a == 'long' || a == 'short') { const i = LENS.findIndex(x => x >= st.d - E), j = a == 'long' ? (LENS[i] > st.d + E ? i : i + 1) : (i < 0 ? LENS.length - 1 : i - 1); if (j >= 0 && j < LENS.length) st.d = LENS[j]; }
  else if (a == 'tie') st.tie = !st.tie;
  else if (a == 'rest') { if (st.ms.length) { st.was = st.ms; st.ms = []; st.nm = []; } else { set(st.was || [s.h == 'r' ? 72 : 48]); } }
  else if (a == 'del') { arr.splice(s.k, 1); S.sel = arr.length ? { ...s, k: Math.min(s.k, arr.length - 1) } : { ...s, k: -1 }; }
  else if (a == 'add') { const w = want(s.b, S.sc), left = +(w - sum(arr)).toFixed(4), d = left > E ? Math.min(left, 1) : 1, nw = st ? { d, ms: [...st.ms], nm: [...(st.nm || [])] } : { d: left > E ? left : w, ms: [s.h == 'r' ? 72 : 48], nm: [s.h == 'r' ? 'C5' : 'C3'] };
    arr.splice(s.k + 1, 0, nw); S.sel = { ...s, k: s.k + 1 }; }
  else if (a == 'hand') { S.sel = { b: s.b, h: s.h == 'r' ? 'l' : 'r', k: -1 }; }
  else if (a == 'barplay') { playBars(s.b, s.b + 1); return; }
  else if (a == 'bardel') { if (S.sc.bars.length < 2) return; S.sc.bars.splice(s.b, 1); S.sel = null; }
  else if (a == 'done') { S.sel = null; }
  if (a == 'bardel') S.sc.unsure = (S.sc.unsure || []).filter(i => i != s.b).map(i => i > s.b ? i - 1 : i);
  else if (!['hand', 'done'].includes(a)) S.sc.unsure = (S.sc.unsure || []).filter(i => i != s.b);
  draw();
};
$('#ts').onchange = () => { const v = $('#ts').value, [n, d] = v.split('/').map(Number); S.sc.ts = v; S.sc.beats = n * 4 / d; draw(); };
$('#bpm').oninput = () => { $('#bpmv').textContent = $('#bpm').value; };

/* ---------- playing it: the game's own piano recordings, a little faster or slower for the keys between them ---------- */
let AC = null; const BUF = new Map();
const SAMP = []; for (let o = 0; o <= 8; o++) for (const [n, s] of [['C', 0], ['Ds', 3], ['Fs', 6], ['A', 9]]) { const m = 12 * (o + 1) + s; if (m >= 21 && m <= 108) SAMP.push([m, n + o]); }
async function sample(m) {
  const [sm, name] = SAMP.reduce((a, b) => Math.abs(b[0] - m) < Math.abs(a[0] - m) ? b : a);
  if (!BUF.has(name)) BUF.set(name, fetch(`../piano/${name}.mp3`).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).catch(() => null));
  return [await BUF.get(name), sm];
}
async function playSteps(steps, bpm, onStep) {
  AC ||= new AudioContext(); if (AC.state == 'suspended') await AC.resume();
  stop(); const me = S.playing = { nodes: [], timers: [] }, b = 60 / bpm; let t = AC.currentTime + .15;
  await Promise.all([...new Set(steps.flatMap(s => s.ms))].map(sample));
  steps.forEach((s, i) => { for (const m of s.ms) sample(m).then(([buf, sm]) => { if (!buf || S.playing != me) return; const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; src.playbackRate.value = 2 ** ((m - sm) / 12);
      const at = Math.max(t, AC.currentTime), len = Math.max(.2, s.d * b); g.gain.setValueAtTime(.6, at); g.gain.setTargetAtTime(0, at + len * .92, .06); src.connect(g).connect(AC.destination); src.start(at); src.stop(at + len + .5); me.nodes.push(src); });
    if (onStep) me.timers.push(setTimeout(() => S.playing == me && onStep(i), (t - AC.currentTime) * 1000));
    t += s.d * b; });
  me.timers.push(setTimeout(() => { if (S.playing == me) { S.playing = null; $('#play').textContent = '▶ Play'; } }, (t - AC.currentTime) * 1000 + 300));
}
function stop() { const p = S.playing; S.playing = null; if (!p) return; p.nodes.forEach(n => { try { n.stop(); } catch { } }); p.timers.forEach(clearTimeout); $('#play').textContent = '▶ Play'; }
/* both hands together: the steps of both, merged by time */
function merged(b0, b1) {
  const sc = { ...S.sc, bars: S.sc.bars.slice(b0, b1), up: b0 == 0 ? S.sc.up : 0 }, ev = [];
  for (const h of ['r', 'l']) { let t = 0; sc.bars.forEach((b, i) => { let u = 0; const w = want(i, sc); for (const s of b[h]) { if (u >= w - E) break; const d = Math.min(s.d, w - u); if (s.ms.length) ev.push({ t: t + u, ms: s.ms, d }); u += d; } t += w; }); }
  const T = [...new Set(ev.map(e => +e.t.toFixed(4)))].sort((a, b) => a - b), end = sc.bars.reduce((a, b, i) => a + want(i, sc), 0);
  return T.map((t, k) => ({ ms: ev.filter(e => Math.abs(e.t - t) < E).flatMap(e => e.ms), d: (T[k + 1] ?? end) - t, lead: k == 0 ? t : 0 }))
    .flatMap(s => s.lead > E ? [{ ms: [], d: s.lead }, { ...s, lead: 0 }] : [s]);
}
function playBars(b0, b1) { playSteps(merged(b0, b1), +$('#bpm').value); $('#play').textContent = '■ Stop'; }
$('#play').onclick = () => { if (S.playing) return stop(); playBars(0, S.sc.bars.length); };

/* ---------- 4. saving: on this device only ---------- */
$('#save').onclick = () => {
  const t = $('#title').value.trim(); if (!t) { $('#title').focus(); say('Give the song a name first.', 'bad'); return; }
  const odd = check().all;
  if (odd.length && !confirm(`${odd.length == 1 ? 'One bar is' : odd.length + ' bars are'} still orange: ${odd.length == 1 ? 'it does' : 'they do'} not add up, or the reader was not sure. Save it anyway? The song will say "not checked" until ${odd.length == 1 ? 'it is' : 'they are'} fixed.`)) return;
  const song = toSong(S.sc), all = list(), id = S.fixId || 'pp' + Date.now().toString(36);
  const rec = { id, t: t.slice(0, 60), bpm: +$('#bpm').value, ...song, fifths: S.sc.fifths || 0, odd: odd.length, unsure: (S.sc.unsure || []).slice(0, 200), at: Date.now(), v: VERSION };
  const k = all.findIndex(x => x.id == id); if (k >= 0) all[k] = rec; else all.push(rec);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { say('This device is out of room for songs. Delete one in Songs > My sheet music and try again.', 'bad'); return; }
  S.fixId = id; stop();
  $('#step2').hidden = true; $('#done').hidden = false; $('#dname').textContent = rec.t; $('#dodd').hidden = !odd.length;
  $('#open').href = '../#paper=' + id;
};
$('#again').onclick = () => { S.pages = []; S.sc = null; S.sel = null; S.fixId = null; $('#title').value = ''; drawPages(); $('#done').hidden = true; $('#step2').hidden = true; $('#step1').hidden = false; say(''); };
$('#back2').onclick = () => { stop(); $('#step2').hidden = true; $('#step1').hidden = false; say(''); };

/* ---------- a saved song, to check again (Songs > My sheet music > Fix notes) ---------- */
const fix = new URLSearchParams(location.search).get('fix');
if (fix) { const s = list().find(x => x.id == fix); if (s) { S.fixId = s.id; S.sc = fromSong(s); S.sc.unsure = Array.isArray(s.unsure) ? s.unsure.filter(Number.isInteger) : []; $('#title').value = s.t; $('#bpm').value = s.bpm || 90; $('#bpmv').textContent = $('#bpm').value; review(); } }
window.__scan = { S, readXml, toSong, oddBars, barsXml, merged };
