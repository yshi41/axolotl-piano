import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import fs from 'node:fs';
/* 23.0: a long song starts from any of its sections (node test/sections-e2e.mjs; SHOTS=folder saves screenshots) */
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(pathToFileURL(path.join(process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright'), 'x.js')))('playwright');
const root = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.env.SHOTS || '';
const { mockCloud } = await import(pathToFileURL(path.join(root, 'test', 'mockcloud.mjs')));
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={midiOn(){MIDI=true},get SCREEN(){return SCREEN},get SPSEC(){return SPSEC},NL,RT,SM,PB,PG,kz,press,fpUp,pgPrep,TUNES,secList,secCut,secBeats,tFor,nlGet,rtEnd(){rtEnd()},songsOpen(){songsOpen()}};';
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (p == '/index.html') b = Buffer.from(b.toString().replace(ANCHOR, HOOK + ANCHOR)); r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(b); }); }).listen(0);
await new Promise(r => srv.on('listening', r));
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev';
const b = await chromium.launch(); const errs = []; let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (d ? '  ' + d : '')); };
const VP = { pc: { width: 1366, height: 800 }, phone: { width: 820, height: 380 }, upright: { width: 390, height: 800 } };
for (const [vn, vp] of Object.entries(VP)) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: vn != 'pc' });
  await mockCloud(ctx, { base: CLOUD, saves: { yan: { id: 'yan', name: 'Yan', morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 40, lv: {}, badges: [], skip: false, t: 1000 } } });
  await ctx.addInitScript(c => { window.PP_CLOUD = c; localStorage.setItem('apond.voice', 'off'); }, CLOUD);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(vn + ': ' + e.message));
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => window.__t && (__t.SCREEN === 'map' || document.querySelectorAll('#plist .pc').length >= 1));
  if (await p.evaluate(() => __t.SCREEN) !== 'map') await p.click('#plist .pc');
  await p.waitForFunction(() => __t.SCREEN === 'map'); await p.evaluate(() => __t.midiOn()); await p.waitForTimeout(600);
  const songs = async (k, key) => { if (!await p.evaluate(() => document.querySelector('#sp')?.open)) { if (await p.evaluate(() => __t.SCREEN) == 'map') await p.click('#goSongs'); else await p.evaluate(() => __t.songsOpen()); await p.waitForFunction(() => document.querySelector('#sp')?.open); }
    await p.click(`#spb [data-a="grp"][data-k="${k}"]`); if (!await p.$(`#spb .sg2.open[data-key="${key}"]`)) await p.click(`#spb .sgn[data-id="${key}"]`); await p.waitForTimeout(150); };
  const chips = () => p.evaluate(() => [...document.querySelectorAll('#spb .sg2.open .secs button.sec')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), on: b.classList.contains('on'), mk: b.dataset.mk || null })));
  await songs('classic', 'elise');
  const c0 = await chips();
  if (out) await p.screenshot({ path: `${out}/${vn}-card.png` });
  if (vn == 'pc') {
    ok('Für Elise\'s card has a Start at row: Whole song (chosen) and its seven sections by bar and name', c0.length == 8 && c0[0].on && c0.slice(1).every(c => !c.on) && c0.map(c => c.t).join('|') == 'Bar 1 Whole song|Bar 1 A|Bar 17 A, middle|Bar 31 A, middle again|Bar 45 B|Bar 60 A again|Bar 82 C|Bar 104 A, last time', JSON.stringify(c0.map(c => c.t)));
    /* the same sections at every level and for either hand; short songs have none */
    const same = await p.evaluate(() => { const r = []; for (const lv of [1, 2, 3]) for (const h of ['b', 'r', 'l']) { const o0 = __t.TUNES.find(x => x.g == 'elise' && x.lv == lv); r.push(__t.secList(o0).map(s => s.bar).join(',')); } return [...new Set(r)]; });
    const short = await p.evaluate(() => [...new Set(__t.TUNES.map(o => o.g))].filter(g => __t.secBeats(__t.TUNES.find(o => o.g == g))).length);
    const shortNone = await p.evaluate(() => ['mary', 'star', 'ode', 'silent', 'susanna'].every(g => !__t.secBeats(__t.TUNES.find(o => o.g == g))));
    ok('the sections are the same at all three levels; 19 long songs have them, the short ones (Mary, Twinkle, Ode to Joy, Silent Night...) none', same.length == 1 && short == 19 && shortNone, JSON.stringify([same, short, shortNone]));
    /* each section of each long song, at each level: a whole number of bars from its start (or its pickup), the sections joined make the song */
    const cover = await p.evaluate(() => { const bad = []; for (const o0 of __t.TUNES.filter(o => !o.paper && __t.secBeats(o))) { const S = __t.secList(o0), len = o0.st.reduce((q, x) => q + x.d, 0); let tot = 0, n = 0;
      S.forEach((s, i) => { const c = __t.secCut(o0, i), L = c.st.reduce((q, x) => q + x.d, 0); tot += L; n += c.st.length; if (!c.st.some(x => x.ms.length || x.lh.length)) bad.push(o0.id + '@' + s.bar + ' empty'); if (c.up < 0 || c.up >= (c.beats || 4)) bad.push(o0.id + '@' + s.bar + ' up ' + c.up); });
      if (Math.abs(tot - len) > 1e-6 || n != o0.st.length) bad.push(o0.id + ' cover ' + tot + '/' + len); } return bad; });
    ok('every section of every long song at every level has notes and a pickup shorter than a bar; joined they are the whole song, nothing lost or doubled', !cover.length, cover.slice(0, 6).join(' / '));
    const mary = await (async () => { await songs('beg', 'mary'); return p.evaluate(() => !document.querySelector('#spb .sg2.open .secs')); })();
    ok('a short song\'s card has no Start at row', mary);
    await songs('classic', 'elise');
  }
  /* the piano keys, as in the other menus: a chip within the first 17 buttons on screen takes a key badge; D and E move the
     highlight onto any of them and Middle C picks it */
  const badged = c0.filter(c => c.mk).length;
  await p.evaluate(() => { document.querySelectorAll('#spb .kfocus').forEach(b => b.classList.remove('kfocus')); });
  const bKey = await p.evaluate(() => { const b = [...document.querySelectorAll('#spb .sg2.open .secs button.sec')][4]; return b.dataset.mk || null; });
  if (vn == 'pc') { await p.waitForTimeout(700); await p.evaluate(() => { const l = [...document.querySelectorAll('#spb .sg2.open .secs button.sec')]; l[3].classList.add('kfocus'); }); await p.evaluate(() => __t.press(64, 'midi', { own: true })); await p.waitForTimeout(80); var hl = await p.evaluate(() => [...document.querySelectorAll('#spb .sg2.open .secs button.sec')].findIndex(b => b.classList.contains('kfocus'))); await p.waitForTimeout(650); await p.evaluate(() => __t.press(60, 'midi', { own: true })); }
  else if (bKey) { const MKN = { 'C♯': 61, 'D♯': 63, F: 65, 'F♯': 66, G: 67, 'G♯': 68, A: 69, 'A♯': 70, B: 71, 'C↑': 72, 'C♯↑': 73, 'D↑': 74, 'D♯↑': 75, 'E↑': 76, 'F↑': 77, 'F♯↑': 78, 'G↑': 79 }; await p.waitForTimeout(700); await p.evaluate(m => __t.press(m, 'midi', { own: true }), MKN[bKey]); }
  else { await p.locator('#spb .sg2.open .secs button.sec').nth(4).click(); }
  await p.waitForTimeout(300); const c1 = await chips();
  ok(`${vn}: picking B (${vn == 'pc' ? 'piano keys: E moves the highlight onto it, Middle C picks it' : bKey ? 'its key badge ' + bKey : 'tapped'}) marks it and only it; ${badged} of the chips carry a key badge on this screen`, c1[4].on && c1.filter(c => c.on).length == 1 && (vn != 'pc' || hl == 4), JSON.stringify([bKey, typeof hl == 'undefined' ? null : hl, c1.map(c => c.on ? '*' : '.').join('')]));
  if (out) await p.screenshot({ path: `${out}/${vn}-card-b.png` });
  if (vn != 'pc') { await ctx.close(); continue; }
  /* Listen from B: the section alone, the song's tempo, its own pickup, fingering as in the whole song */
  await p.click('#spb [data-a="listen"][data-id="elise1"]'); await p.waitForTimeout(400);
  const L1 = await p.evaluate(() => { const o = __t.PG.o, P_ = __t.pgPrep(o), par = o.sec.par, Q = __t.pgPrep(par); return { id: o.id, t: o.t, up: o.up, bpm: o.bpm, pbpm: par.bpm, key: o.key, pkey: par.key, n: o.st.length, len: P_.len, first: o.st[0].ms, f: P_.its.filter(i => i.ms.length).slice(0, 6).map(i => JSON.stringify(i.f)).join(''), pf: P_.its.filter(i => i.ms.length).slice(0, 6).map(i => JSON.stringify(Q.its[i.k + o.sec.k0].f)).join(''), line0: P_.lines[0] }; });
  ok('Listen from B plays the section alone (bar 45, with its pickup chords), at the song\'s tempo and key, with the whole song\'s fingering', L1.id == 'elise1@45' && /B \(bar 45\)/.test(L1.t) && L1.up == .75 && L1.bpm == L1.pbpm && L1.key == L1.pkey && L1.len > 20 && L1.len < 26 && L1.f == L1.pf && L1.line0[1] > L1.up, JSON.stringify(L1));
  /* its end: Play it again, or the next section; never Free play */
  await p.evaluate(() => __t.PB.end()); await p.waitForSelector('#mend'); await p.waitForTimeout(200);
  const e1 = await p.evaluate(() => [...document.querySelectorAll('#mend button')].map(b => b.textContent.trim()));
  ok('at the end of the section the card offers the next section and Play it again (and the song list)', e1.includes('Next: A again (bar 60) ▶') && e1.includes('Play it again') && e1.some(t => /another song/.test(t)), JSON.stringify(e1));
  await p.click('#mend button:has-text("Next: A again")'); await p.waitForTimeout(400);
  const L2 = await p.evaluate(() => ({ id: __t.PG.o?.id, sp: __t.SPSEC.elise }));
  ok('Next plays the next section, and the card remembers it', L2.id == 'elise1@60' && L2.sp == 5, JSON.stringify(L2));
  await p.evaluate(() => __t.PB.end()); await p.waitForSelector('#mend'); await p.click('#mend button:has-text("Play it again")'); await p.waitForTimeout(300);
  const L3 = await p.evaluate(() => __t.PG.o?.id);
  ok('Play it again plays the same section again', L3 == 'elise1@60', L3);
  /* the last section: then the next song */
  await p.evaluate(() => __t.PB.end()); await p.waitForSelector('#mend'); await p.click('#mend button:has-text("Next: C")'); await p.waitForTimeout(300);
  await p.evaluate(() => __t.PB.end()); await p.waitForSelector('#mend'); await p.click('#mend button:has-text("Next: A, last time")'); await p.waitForTimeout(300);
  await p.evaluate(() => __t.PB.end()); await p.waitForSelector('#mend'); await p.waitForTimeout(200);
  const e4 = await p.evaluate(() => ({ b: [...document.querySelectorAll('#mend button')].map(b => b.textContent.trim()), t: document.querySelector('#mend')?.innerText || '', id: __t.PG.o?.id }));
  ok('after the last section the card offers the next song (from its beginning) and says it was the last part', e4.b.some(t => /^Next song: /.test(t)) && /last part of the song/.test(e4.t) && e4.b.includes('Play it again'), JSON.stringify(e4));
  await p.click('#mend button:has-text("Next song")'); await p.waitForTimeout(400);
  const e5 = await p.evaluate(() => ({ id: __t.PG.o?.id, sec: !!__t.PG.o?.sec }));
  ok('the next song starts from its beginning', e5.id && !e5.sec && !/elise/.test(e5.id), JSON.stringify(e5));
  await p.evaluate(() => __t.PB.end()); await p.waitForSelector('#mend');
  /* Learn on a section: its own result; the song's star is untouched; the chip shows the star */
  await songs('classic', 'elise'); await p.locator('#spb .sg2.open .secs button.sec').nth(2).click(); await p.waitForTimeout(150);
  await p.click('#spb [data-a="learn"][data-id="elise1"]'); await p.waitForFunction(() => __t.NL.st === 'notes', null, { timeout: 8000 }); await p.waitForTimeout(700);
  const n0 = await p.evaluate(() => ({ id: __t.NL.o.id, n: __t.NL.ks.length }));
  for (let k = 0; k < n0.n + 2; k++) { const st = await p.evaluate(() => __t.NL.st); if (st != 'notes') break; const ms = await p.evaluate(() => __t.kz(__t.NL.o.st[__t.NL.ks[__t.NL.i]])); await p.evaluate(ms => ms.forEach(m => __t.press(m, 'midi', { own: true })), ms); await p.waitForTimeout(90); await p.evaluate(ms => ms.forEach(m => __t.fpUp(m)), ms); await p.waitForTimeout(60); }
  await p.waitForTimeout(400);
  const n1 = await p.evaluate(() => ({ st: __t.NL.st, g: __t.nlGet() }));
  ok('Learn on "A, middle" (bar 17) learns that section: its notes mastered under its own name, the song\'s own record untouched', n0.id == 'elise1@17' && n1.st == 'ndone' && n1.g['elise1@17']?.n >= 90 && !n1.g.elise1, JSON.stringify([n0, n1]));
  const tempo = await p.evaluate(() => [...document.querySelectorAll('#mend button')].map(b => b.textContent.trim()));
  await p.click('#spb, body', { trial: true }).catch(() => {});
  await p.evaluate(() => document.querySelector('#songsBtn,#fsongs,[data-a="songs"]')?.click()); await songs('classic', 'elise');
  const c2 = await chips();
  ok('the section\'s chip shows its star (★) and is still the one chosen; the song itself has no star', /★/.test(c2[2].t) && c2[2].on && !(await p.evaluate(() => /★/.test(document.querySelector('#spb .sg2.open .sgn b').textContent))), JSON.stringify([tempo, c2.map(c => c.t)]));
  /* Recital and Sheet music on a section */
  await p.click('#spb [data-a="recital"][data-id="elise1"]'); await p.waitForTimeout(600);
  const r1 = await p.evaluate(() => ({ id: __t.RT.o?.id, st: __t.RT.st }));
  await p.evaluate(() => __t.rtEnd()); await p.waitForSelector('#mend'); await p.waitForTimeout(150);
  const r2 = await p.evaluate(() => [...document.querySelectorAll('#mend button')].map(b => b.textContent.trim()));
  ok('Recital from a section plays that section, and its end offers it again and the next section', r1.id == 'elise1@17' && r2.some(t => /^Play it again/.test(t)) && r2.some(t => /^Next: A, middle again \(bar 31\)/.test(t)), JSON.stringify([r1, r2]));
  await songs('classic', 'elise'); await p.click('#spb [data-a="sheet"][data-id="elise1"]'); await p.waitForTimeout(400);
  const s1 = await p.evaluate(() => __t.SM.o?.id);
  ok('Sheet music from a section shows that section', s1 == 'elise1@17', s1);
  /* Whole song is still the whole song */
  await songs('classic', 'elise'); await p.locator('#spb .sg2.open .secs button.sec').nth(0).click(); await p.waitForTimeout(150);
  await p.click('#spb [data-a="listen"][data-id="elise1"]'); await p.waitForTimeout(300);
  const w1 = await p.evaluate(() => ({ id: __t.PG.o?.id, sec: !!__t.PG.o?.sec }));
  ok('Whole song plays the whole song', w1.id == 'elise1' && !w1.sec, JSON.stringify(w1));
  await ctx.close();
}
ok('no page errors', !errs.length, errs.join(' / '));
console.log(bad ? bad + ' FAILED' : 'all passed'); await b.close(); srv.close();
