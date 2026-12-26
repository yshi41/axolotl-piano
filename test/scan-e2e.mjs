/* Songs from paper (17.0): the scanner (scan/) reads a page of music from a picture and from a PDF, the player checks
   and fixes it and saves it, and the game plays it from Songs > My sheet music; nothing of it goes into the save.
   The page is served like GitHub Pages (no special headers): the offline worker (window.PP_SW) has to make the scanner
   cross-origin isolated itself. The music is Twinkle, Twinkle, Little Star (a public-domain tune, the game's own
   arrangement), drawn by the scanner's own music drawing, so no outside sheet music is used. Headless Chromium has no
   working graphics chip, so the reader runs on WebAssembly threads (window.PP_SCAN_PREFER).
   Run:  PW_HOME=~/.claude/playwright node test/scan-e2e.mjs */
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
const home = process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright');
const { chromium } = createRequire(pathToFileURL(path.join(home, 'x.js')))('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
let fails = 0; const check = (name, ok, info = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + info)); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', png: 'image/png', svg: 'image/svg+xml', wasm: 'application/wasm', onnx: 'application/octet-stream', webmanifest: 'application/manifest+json' };
const seen = [];
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); seen.push(q.method + ' ' + p);
  if (!p.startsWith('/axolotl-piano/')) { r.writeHead(404); return r.end(); }
  p = p.slice('/axolotl-piano/'.length) || 'index.html'; if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[p.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(r);
}).listen(0);
await new Promise(r => srv.on('listening', r));
const url = `http://localhost:${srv.address().port}/axolotl-piano/`;
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => { window.PP_SW = true; window.PP_SCAN_PREFER = 'wasm-threads'; window.confirm = () => true; try { if (!localStorage.getItem('apond.v1')) { localStorage.setItem('apond.voice', 'off'); localStorage.setItem('apond.v1', JSON.stringify({ p: { qascan: { id: 'qascan', name: 'Tester', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 0, lv: {}, badges: [], skip: true, t: 1 } }, cur: 'qascan' })); } } catch { } });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
const until = async (f, ms = 60000, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(f, arg).catch(() => false)) return true; await sleep(250); } return false; };
const TW = { t: 'Twinkle', beats: 4, up: 0, r: 'C4 C4 G4 G4 A4 A4 G4_ F4 F4 E4 E4 D4 D4 C4_ G4 G4 F4 F4 E4 E4 D4_ G4 G4 F4 F4 E4 E4 D4_ C4 C4 G4 G4 A4 A4 G4_ F4 F4 E4 E4 D4 D4 C4_',
  l: 'C3= F3_ C3_ F3_ C3_ G3_ C3_ C3_ G3_ C3_ G3_ C3_ G3_ C3_ G3_ C3= F3_ C3_ F3_ C3_ G3_ C3_' };
const notes = s => s.trim().split(/\s+/).filter(t => !/^R/.test(t)).map(t => t.replace(/[,;\-._~=]$|@.*$/, '')).join(' ');

/* 1. the scanner opens, and the offline worker makes it cross-origin isolated (one reload) */
await page.goto(url + 'scan/');
check('the scanner opens and becomes cross-origin isolated by the offline worker (GitHub Pages sends no such headers)', await until(() => crossOriginIsolated && !!navigator.serviceWorker.controller, 30000), await page.evaluate(() => ({ coi: crossOriginIsolated, sw: !!navigator.serviceWorker.controller })));
await until(() => !!window.__scan);

/* the test page: Twinkle drawn by the scanner's own music drawing, as a PNG, and printed as a PDF */
const svg = await page.evaluate(async (tw) => { const { fromSong } = await import('./xml2song.js'); const [{ default: mod }, { VerovioToolkit }] = await Promise.all([import('./vendor/verovio-module.mjs'), import('./vendor/verovio.mjs')]);
  const tk = new VerovioToolkit(await mod()); tk.setOptions({ pageWidth: 2100, pageHeight: 2970, scale: 50, footer: 'none', header: 'none' }); tk.loadData(window.__scan.barsXml(fromSong(tw), [])); return tk.renderToSVG(1); }, TW);
const png = Buffer.from(await page.evaluate(async (svg) => { const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))); await img.decode();
  const W = 1400, c = new OffscreenCanvas(W, Math.round(W * img.naturalHeight / img.naturalWidth)), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const bl = await c.convertToBlob({ type: 'image/png' }), u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, svg), 'base64');
const pp = await b.newPage(); await pp.setContent(`<html><body style="margin:0">${svg.replace('<svg', '<svg style="width:100%;height:auto"')}</body></html>`); const pdf = await pp.pdf({ format: 'A4', margin: { top: 0, bottom: 0, left: 0, right: 0 }, pageRanges: '1' }); await pp.close();

/* 2. a picture */
await page.setInputFiles('#fimg', { name: 'twinkle.png', mimeType: 'image/png', buffer: png });
check('a picture is added as page 1 and Read the music appears', await until(() => document.querySelectorAll('#pages img').length == 1 && !document.querySelector('#read').hidden));
const t0 = Date.now(); await page.click('#read');
const msgs = new Set(); const iv = setInterval(async () => { const m = await page.evaluate(() => document.querySelector('#msg').textContent).catch(() => ''); if (m) msgs.add(m.replace(/\d+ of \d+ MB/, 'N of M MB')); }, 300);
const read1 = await until(() => !document.querySelector('#step2').hidden || /bad/.test(document.querySelector('#msg').className), 300000); clearInterval(iv);
check(`the page is read (twice, the second look to check) in ${Math.round((Date.now() - t0) / 1000)} s, with the reader downloading its models first`, read1 && await page.evaluate(() => !document.querySelector('#step2').hidden), [...msgs].join(' | '));
check('the progress says the reader is getting ready, then reading, then checking', [...msgs].some(m => /ready/.test(m)) && [...msgs].some(m => /reading the music/.test(m)) && [...msgs].some(m => /second time/.test(m)), [...msgs].join(' | '));
let st = await page.evaluate(async () => { const { toSong, oddBars } = await import('./xml2song.js'); const S = window.__scan.S; return { song: toSong(S.sc), odd: oddBars(S.sc), uns: S.sc.unsure, bars: S.sc.bars.length, sum: document.querySelector('#sum').textContent, notes: document.querySelectorAll('#music g.note').length, pics: document.querySelectorAll('#pics img').length }; });
check('Twinkle is read right: every note of both hands, 12 bars, none marked', notes(st.song.r) == notes(TW.r) && notes(st.song.l) == notes(TW.l) && st.bars == 12 && !st.odd.length && !st.uns.length, JSON.stringify(st));
check('the check screen: the picture beside the music as read (every note drawn), and a summary', st.pics == 1 && st.notes >= 60 && /I read 64 notes in 12 bars/.test(st.sum), JSON.stringify({ sum: st.sum, notes: st.notes, pics: st.pics }));

/* 3. fixing: tap a note, change it; a bar that no longer adds up turns orange */
await page.click('#music g[id^="s-0-r-0-0"] g.notehead', { force: true });
check('tapping a note picks it (blue) and opens the fixing buttons, naming the bar, hand and note', await until(() => !document.querySelector('#edit').hidden && /Bar 1, right hand/.test(document.querySelector('#ewhat').textContent) && /C4/.test(document.querySelector('#ewhat').textContent) && /1E7BFF/i.test(document.querySelector('#music g[id^="s-0-r-0-0"]').outerHTML)));
await page.click('#edit [data-e="up"]'); await sleep(300);
check('▲ Higher: C4 becomes C#4', await page.evaluate(() => window.__scan.S.sc.bars[0].r[0].ms[0] == 61));
await page.click('#edit [data-e="down"]'); await sleep(300);
await page.click('#edit [data-e="short"]'); await sleep(400);
st = await page.evaluate(() => ({ d: window.__scan.S.sc.bars[0].r[0].d, orange: /E67E22/i.test(document.querySelector('#music g[id^="s-0-r-1"]')?.outerHTML || ''), sum: document.querySelector('#sum').textContent }));
check('Shorter (a dotted eighth) makes the bar not add up: it turns orange and the summary names bar 1', st.d == .75 && st.orange && /bar 1\b/.test(st.sum), JSON.stringify(st));
await page.click('#edit [data-e="long"]'); await sleep(400);
check('Longer puts it back: no bar is orange', await page.evaluate(() => window.__scan.S.sc.bars[0].r[0].d == 1 && !/not add up/.test(document.querySelector('#sum').textContent)));
await page.click('#edit [data-e="barplay"]'); check('Play this bar plays (the game\'s piano)', await until(() => !!window.__scan.S.playing, 5000));
await page.click('#play'); await sleep(200); await page.click('#edit [data-e="done"]');

/* 4. saving: a name first; on this device only */
await page.click('#save'); check('Save without a name asks for one', await page.evaluate(() => /name/.test(document.querySelector('#msg').textContent) && document.querySelector('#done').hidden));
await page.fill('#title', 'Twinkle <test>'); await page.click('#save');
st = await page.evaluate(() => ({ list: JSON.parse(localStorage.getItem('apond.paper') || '[]'), done: !document.querySelector('#done').hidden, href: document.querySelector('#open').getAttribute('href') }));
const saved = st.list[0];
check('saved: one song on this device, both hands, with its name, and a link back to the game', st.done && st.list.length == 1 && saved.t == 'Twinkle <test>' && notes(saved.r) == notes(TW.r) && /^\.\.\/#paper=pp/.test(st.href), JSON.stringify(st).slice(0, 400));

/* 5. the game: Songs opens on My sheet music with the song open; it plays; nothing of it is in the save */
await page.click('#open');
check('back in the game, Songs opens on My sheet music with the new song open', await until(() => document.querySelector('#sp')?.open && document.querySelector('.sgt.on')?.dataset.k == 'paper' && !!document.querySelector('.sg2.open'), 30000), await page.evaluate(() => document.querySelector('#spb')?.innerText.slice(0, 300)));
st = await page.evaluate(() => ({ t: document.querySelector('.sg2.open .sgn b').textContent, by: document.querySelector('.sg2.open .sgn small').textContent, b: [...document.querySelectorAll('.sg2.open button')].map(x => x.textContent), add: !!document.querySelector('#scanGo') }));
check('the song shows its name (as text), "From your sheet music", both-hands choices, Listen, Learn, Fix notes and Delete, and the Add button', /Twinkle <test>|Twinkle test/.test(st.t) && /From your sheet music/.test(st.by) && ['Both hands', 'Right hand', '▶ Listen', 'Learn', 'Fix notes', 'Delete'].every(x => st.b.includes(x)) && !st.b.includes('Beginner') && st.add, JSON.stringify(st));
await page.click('.sg2.open [data-a="listen"]');
check('Listen plays it, titled with its name', await until(() => /Stop/.test(document.querySelector('#fsong')?.textContent || '') && /Twinkle/.test(document.querySelector('#ptitle')?.textContent || ''), 10000));
check('the song is not in the player\'s save', await page.evaluate(() => !(localStorage.getItem('apond.v1') || '').includes('G4 G4 A4')));
await page.click('#fsong'); await sleep(300);

/* 6. Fix notes: the scanner opens the saved song (no picture); saving keeps it one song */
await until(() => document.querySelector('#sp').open);
if (!await page.$('.sg2.open [data-a="pfix"]')) await page.click('[data-a="open"][data-id^="pp"]');
await page.click('.sg2.open [data-a="pfix"]');
check('Fix notes opens the scanner on the saved song, with its music and name', await until(() => /scan/.test(location.pathname) && !!window.__scan && !document.querySelector('#step2').hidden && document.querySelector('#title').value == 'Twinkle <test>' && document.querySelectorAll('#music g.note').length >= 60, 30000));
await page.fill('#title', 'Twinkle fixed'); await page.click('#save');
st = await page.evaluate(() => JSON.parse(localStorage.getItem('apond.paper') || '[]'));
check('saved again: still one song, renamed', st.length == 1 && st[0].t == 'Twinkle fixed' && st[0].id == saved.id, JSON.stringify(st).slice(0, 200));

/* 7. a PDF */
await page.click('#again'); await page.setInputFiles('#fpdf', { name: 'twinkle.pdf', mimeType: 'application/pdf', buffer: pdf });
check('a PDF is opened: its page is added', await until(() => document.querySelectorAll('#pages img').length == 1, 30000));
await page.click('#read'); const read2 = await until(() => !document.querySelector('#step2').hidden || /bad/.test(document.querySelector('#msg').className), 300000);
st = await page.evaluate(async () => { const { toSong } = await import('./xml2song.js'); return { ok: !document.querySelector('#step2').hidden, msg: document.querySelector('#msg').textContent, song: window.__scan.S.sc && toSong(window.__scan.S.sc) }; });
check('the PDF is read: Twinkle, every note of both hands', read2 && st.ok && notes(st.song.r) == notes(TW.r) && notes(st.song.l) == notes(TW.l), JSON.stringify(st).slice(0, 300));

/* a PDF of two pages, the second with no music: that page is left out, and the summary says so */
await page.click('#back2'); const pp2 = await b.newPage(); await pp2.setContent(`<html><body style="margin:0"><div style="height:297mm">${svg.replace('<svg', '<svg style="width:100%;height:auto"')}</div><div style="padding:40mm;font:40px serif">Practice notes: play it slowly first.</div></body></html>`);
const pdf2 = await pp2.pdf({ format: 'A4', margin: { top: 0, bottom: 0, left: 0, right: 0 } }); await pp2.close();
await page.evaluate(() => { window.__scan.S.pages.length = 0; }); await page.setInputFiles('#fpdf', { name: 'twinkle2.pdf', mimeType: 'application/pdf', buffer: pdf2 });
await until(() => document.querySelectorAll('#pages img').length == 2, 30000); await page.click('#read');
await until(() => !document.querySelector('#step2').hidden || /bad/.test(document.querySelector('#msg').className), 300000);
st = await page.evaluate(() => ({ ok: !document.querySelector('#step2').hidden, sum: document.querySelector('#sum').textContent, msg: document.querySelector('#msg').textContent, bars: window.__scan.S.sc?.bars.length }));
check('a two-page PDF whose second page has no music: page 1 is read, page 2 left out, and the summary says so', st.ok && st.bars == 12 && /Page 2 had no music/.test(st.sum), JSON.stringify(st));

/* 8. not music */
await page.click('#back2'); await page.evaluate(() => { window.__scan.S.pages.length = 0; });
const blank = Buffer.from(await page.evaluate(async () => { const c = new OffscreenCanvas(800, 1000), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 1000); g.fillStyle = '#000'; g.font = '40px serif'; g.fillText('Shopping list: eggs, milk', 60, 200);
  const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }), 'base64');
await page.setInputFiles('#fimg', { name: 'list.png', mimeType: 'image/png', buffer: blank }); await until(() => document.querySelectorAll('#pages img').length == 1);
await page.click('#read'); await until(() => /bad/.test(document.querySelector('#msg').className) || !document.querySelector('#step2').hidden, 120000);
check('a picture with no music: it says so, and asks for a better picture', await page.evaluate(() => /could not find music|could not read any notes/.test(document.querySelector('#msg').textContent) && document.querySelector('#step2').hidden), await page.evaluate(() => document.querySelector('#msg').textContent));

/* 9. a broken saved song does not stop the game; Delete takes a song off the device */
await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('apond.paper')); a.push({ id: 'ppbroken1', t: 'Broken', r: 'X9 Q', l: '', bpm: 90, beats: 4 }); localStorage.setItem('apond.paper', JSON.stringify(a)); });
await page.goto(url); await until(() => !!document.querySelector('#goSongs')?.offsetParent, 30000); await page.click('#goSongs'); await until(() => document.querySelector('#sp').open);
await page.click('[data-a="grp"][data-k="paper"]'); await sleep(300);
st = await page.evaluate(() => [...document.querySelectorAll('#spb .sgn b')].map(x => x.textContent));
check('a broken saved song is left out; the game and the good song are fine', st.length == 1 && /Twinkle fixed/.test(st[0]) && !errs.length, JSON.stringify([st, errs]));
await page.click('[data-a="open"][data-id^="pp"]'); await sleep(200); await page.click('.sg2.open [data-a="pdel"]'); await page.click('.sg2.open [data-a="pdel2"]'); await sleep(300);
st = await page.evaluate(() => ({ rows: document.querySelectorAll('#spb .sgn').length, kept: JSON.parse(localStorage.getItem('apond.paper')).map(s => s.id), empty: /No songs yet/.test(document.querySelector('#spb').textContent) }));
check('Delete (asked twice) takes the song off the device; the tab says there are none yet', st.rows == 0 && !st.kept.includes(saved.id) && st.empty, JSON.stringify(st));

/* nothing went anywhere but this test server, and the big files were not kept by the offline worker */
const ks = await page.evaluate(async () => { const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).map(r => r.url).filter(u => /scan\//.test(u)).length; return out; });
check('the offline worker keeps none of the scanner\'s files (the reader keeps its own models)', Object.entries(ks).filter(([k]) => k.startsWith('apond-')).every(([, n]) => n == 0) && Object.keys(ks).includes('homr-web-models'), JSON.stringify(ks));
check('no page errors', !errs.length, errs.join(' | '));
await b.close(); srv.close();
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
