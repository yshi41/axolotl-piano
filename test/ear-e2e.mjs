/* The whole game in a real browser, answered by "playing a piano".

   Headless Chromium opens the page from a local address. Nothing here reaches the network or a real save: the save
   service is the stand-in from mockcloud.mjs, and the microphone is a "virtual room": piano notes this test schedules
   (the synthetic piano from synth.mjs), a little room noise, and the game's own sound coming back out of the
   "speaker", delayed and thinned. A stand-in USB-MIDI keyboard is plugged in the same way. One extra run uses
   Chromium's own fake microphone, to prove the real microphone plumbing starts.

     node test/ear-e2e.mjs            (PW_HOME = folder with playwright installed, default ~/.claude/playwright)
     SHOTS=folder node test/ear-e2e.mjs   also saves screenshots there                                        */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mockCloud } from './mockcloud.mjs';
import { pianoNote, rng } from './synth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PW_HOME || path.join(os.homedir(), '.claude', 'playwright');
const { chromium } = createRequire(pathToFileURL(path.join(PW, 'x.js')))('playwright');
const CLOUD = 'https://piano-pond-saves.yshi41.workers.dev', SHOTS = process.env.SHOTS || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* 15.1: the microphone is switched off in the game. Its checks (the virtual room, the sound check, the fake-microphone
   smoke run) run only with "mic" as the run's name or PP_MIC=1; the normal runs play those keys on a USB keyboard. */
const MIC = process.env.PP_MIC === '1' || process.argv[2] === 'mic';

/* ---------- the page, served from this folder with a small window into the game for the test ---------- */
const ANCHOR = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__t={get MIDI(){return MIDI},tFor,press,get G(){return G},get P(){return P},LV,KB,MODES,IN,EAR,KEYS,GT,get AC(){return AC},get CP(){return CP},get SCREEN(){return SCREEN},get EL(){return EL},get HEARD(){return HEARD},get USB(){return USB},get GS(){return GS},get VE(){return VE},get RAW(){return RAW},FP,NE,TUNES,PB,FW,RC,LRN,PG,tuneEv,pgDraw,RT,rtJudge,SM,PN,NL,MT,nlGet,SR,SRL,srGet,srLesson,RHL,CI_READY,CI_BARS,spdSet:v=>{SPD=v},srStream,get CS(){return CS},csStart,csStop,csRes,csGet,csLearned,csPick,csAllLearned};';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('no'); }
    let body = fs.readFileSync(file);
    if (p === '/index.html') { const s = body.toString('utf8'); if (!s.includes(ANCHOR)) throw new Error('boot line changed'); body = Buffer.from(s.replace(ANCHOR, () => HOOK + ANCHOR)); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, url: `http://127.0.0.1:${srv.address().port}/` })));
}

/* runs in the page before the game: the room the "microphone" stands in, and the USB port */
function setup(cfg) {
  window.PP_CLOUD = cfg.cloud; if (cfg.mic) window.PP_MIC = true;
  try { if (!localStorage.getItem('apond.voice')) { localStorage.setItem('apond.voice', 'off'); if (cfg.local) localStorage.setItem('apond.v1', JSON.stringify({ p: cfg.local })); } } catch (e) { /* first load only */ }
  const R = window.__room = { ctx: null, bus: null, dest: null, bufs: {}, echoGain: null };
  /* The room lives in the game's own AudioContext, so the "speaker to microphone" path keeps one steady delay, as air
     does. (Two contexts joined by a stream drift and stutter against each other, which no real room does.) */
  R.make = () => {
    if (R.ctx) return R;
    const ctx = R.ctx = (window.__t && __t.AC) || new AudioContext(); R.dest = ctx.createMediaStreamDestination(); R.bus = ctx.createGain(); R.bus.connect(R.dest);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.0015;
    const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; ns.connect(R.bus); ns.start();
    return R;
  };
  R.load = (name, b64, fs) => {
    R.make(); const bin = atob(b64), n = bin.length >> 1, buf = R.ctx.createBuffer(1, n, fs), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v > 32767) v -= 65536; d[i] = v / 32768; }
    R.bufs[name] = buf;
  };
  R.play = (name, delay, gain) => { const s = R.ctx.createBufferSource(), g = R.ctx.createGain(); g.gain.value = gain == null ? 1 : gain; s.buffer = R.bufs[name]; s.connect(g).connect(R.bus); s.start(R.ctx.currentTime + (delay || 0)); };
  /* the game's sound leaves the speaker and comes back into the microphone: later, thinner, quieter */
  R.echo = (cp, gain, delay) => {
    if (R.echoGain) { R.echoGain.gain.value = gain; return; }
    R.make(); if (cp.context !== R.ctx) throw new Error('the room is not in the game\'s sound clock');
    const dl = R.ctx.createDelay(1), hp = R.ctx.createBiquadFilter(), g = R.echoGain = R.ctx.createGain();
    dl.delayTime.value = delay; hp.type = 'highpass'; hp.frequency.value = 250; g.gain.value = gain; cp.connect(dl).connect(hp).connect(g).connect(R.bus);
  };
  if (!cfg.real) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true, value: async () => R.make().dest.stream });
  /* a USB port: keyboards are plugged, send bytes, and are pulled out again */
  const M = window.__midi = { inputs: new Map(), access: null, n: 0, asked: 0 };
  const tell = inp => { if (M.access && M.access.onstatechange) M.access.onstatechange({ port: inp }); };
  M.plug = name => { const id = 'in' + (++M.n), inp = { id, name, manufacturer: '', state: 'connected', type: 'input', onmidimessage: null }; M.inputs.set(id, inp); tell(inp); return id; };
  M.unplug = id => { const inp = M.inputs.get(id); if (!inp) return; inp.state = 'disconnected'; M.inputs.delete(id); tell(inp); };
  M.send = (id, bytes) => { const inp = M.inputs.get(id); if (inp && inp.onmidimessage) inp.onmidimessage({ data: new Uint8Array(bytes), timeStamp: performance.now() }); };
  Object.defineProperty(navigator, 'requestMIDIAccess', { configurable: true, value: async () => { M.asked++; return (M.access = { inputs: M.inputs, onstatechange: null }); } });
  const q = navigator.permissions.query.bind(navigator.permissions);
  navigator.permissions.query = d => d && d.name === 'midi' ? Promise.resolve({ state: 'prompt' }) : q(d);
}

/* ---------- helpers ---------- */
let failed = 0; const notes = [];
let lastT = null;
function check(name, ok, detail = '') { if (!ok) { failed++; if (lastT) notes.push(lastT.evs(14).then(v => console.log('     ear: ' + v)).catch(() => {})); } console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '  (' + detail + ')' : ''}`); }
const blank = (id, name, more = {}) => ({ id, name, morph: 'pink', acc: 'none', owned: ['pink', 'none'], xp: 0, shells: 0, lv: {}, badges: [], skip: false, t: 1000, ...more });

async function open(browser, url, { real = false, saves, local = null, down = false, viewport = { width: 1180, height: 760 } } = {}) {
  const ctx = await browser.newContext({ viewport, permissions: real ? ['microphone'] : [] });
  const cloud = await mockCloud(ctx, { base: CLOUD, saves });
  await ctx.addInitScript(setup, { cloud: CLOUD, real, local, mic: MIC });
  cloud.ctl.down = down;
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push('page error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !(down && /Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text()))) errs.push('console: ' + m.text()); });
  await page.goto(url); await page.waitForFunction(n => window.__t && document.querySelectorAll('#plist .pc').length >= n, down && !local ? 0 : 1, { timeout: 15000 });
  /* keep what the ear reports, to say why when a check fails */
  await page.evaluate(() => { const E = __t.EAR; if (!E) return; const st = E.start; window.__ev = []; E.start = o => { if (o && o.onEvent && !o.onEvent.kept) { const f = o.onEvent; o.onEvent = e => { if (e.type !== 'level') __ev.push(e); else if (e.game) window.__gOn = performance.now(); f(e); }; o.onEvent.kept = true; } return st(o); }; });
  const T = {
    page, ctx, cloud, errs, loaded: new Set(),
    evs: (n = 10) => page.evaluate(n => __ev.slice(-n).map(e => e.type + (e.midi != null ? ' ' + e.midi : '') + ' @' + (e.t != null ? e.t.toFixed(2) : '') + (e.conf != null ? ' conf ' + e.conf.toFixed(2) : '') + (e.type === 'note' ? (e.sure ? ' sure' : '') + (e.late ? ' late' : '') + (e.weak ? ' weak' : '') + (e.game ? ' game' : '') : '') + (e.type === 'held' ? ' ok ' + e.ok + ' drift ' + (e.drift || 0).toFixed(1) + ' grow ' + (e.grow || 0).toFixed(2) + ' stiff ' + (e.stiff == null ? '-' : e.stiff.toFixed(2)) : '') + (e.type === 'onset' ? (e.game ? ' game' : '') : '')).join('; '), n),
    mark: () => page.evaluate(() => { __ev.length = 0; }),
    S: () => page.evaluate(() => { const G = __t.G; return { scr: __t.SCREEN, phase: G?.phase, r: G?.r, n: G?.n, mode: G?.L?.mode, id: G?.L?.id, lock: !!G?.lock, live: !!G?.live, idx: G?.idx, mis: G?.mis, tries: G?.tries, found: G?.found?.size, bub: document.querySelector('#bt')?.textContent, heard: __t.HEARD?.m ?? null, gt: __t.GT.length, rt: !!G?.rt, ev: __t.HEARD?.e ? ['conf', 'sure', 'game', 'late', 'weak', 'lag'].map(k => k + ' ' + (typeof __t.HEARD.e[k] === 'number' ? __t.HEARD.e[k].toFixed(2) : __t.HEARD.e[k])).join(', ') : '', ear: __t.EL ? `delay ${__t.EL.delay.toFixed(3)} trusted ${__t.EL.trusted} noEcho ${__t.EL.noEcho} talk ${__t.EL.talk}` : '' }; }),
    async until(fn, ms = 4000, arg) { try { await page.waitForFunction(fn, arg, { timeout: ms, polling: 40 }); return true; } catch (e) { return false; } },
    /* strike a key on the piano in the room */
    async strike(m, { delay = 0, gain = 1 } = {}) {
      if (!MIC) { if (gain) { if (delay) await sleep(delay * 1000); await page.evaluate(m => __t.press(m, 'midi', { own: true }), m); } return; }      /* no microphone: the key comes from a USB keyboard */
      if (!T.loaded.has(m)) {
        /* the key is held for a second, then let go: the damper ends the note (a recording that just stops would click) */
        const x = pianoNote(48000, m, { amp: 0.25, vel: 0.7, dur: 1.6, hold: 1.0, rnd: rng(7000 + m) }), b = Buffer.alloc(x.length * 2);
        for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 2 * i);
        await page.evaluate(([name, b64]) => __room.load(name, b64, 48000), ['n' + m, b.toString('base64')]); T.loaded.add(m);
      }
      await page.evaluate(([name, d, g]) => __room.play(name, d, g), ['n' + m, delay, gain]);
    },
    /* wait until the game has been silent for a while, as the microphone rule sees it */
    quiet: (extra = 0.6) => T.until(x => __t.AC && __t.AC.currentTime > Math.max(__t.GS, __t.VE) + x && performance.now() - (window.__gOn || 0) > 500, 15000, extra),
    async level(id) {
      if ((await T.S()).scr !== 'map') { await page.evaluate(() => document.querySelector('#back')?.click()); await T.until(() => __t.SCREEN === 'map'); }
      const i = await page.evaluate(id => __t.LV.findIndex(L => L.id === id), id);
      await page.click(`.pad[data-l="${i}"]`, { force: true }); await T.until(() => __t.G && __t.G.phase === 'teach');      /* the next level's pad bobs up and down */
      for (let k = 0; k < 12 && (await T.S()).phase === 'teach'; k++) { await page.click('#tnext'); await sleep(60); }
      await T.until(() => __t.G.phase === 'play' && __t.G.r === 1);
    },
    shot: async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); }
  };
  return T;
}

/* ---------- the run with the virtual room ---------- */
async function main(browser, url) {
  const saves = { charlie: blank('charlie', 'Charlie'), riley: blank('riley', 'Riley'), yan: blank('yan', 'Yan', { skip: true, xp: 40, lv: { hilo: { stars: 2, plays: 1 } } }) };
  const T = lastT = await open(browser, url, { saves }), { page, cloud } = T;
  const ver = await page.evaluate(() => [document.querySelector('#ver')?.textContent, window.PP_VERSION]);
  check('the player list shows the version number (YChat\'s rules: x.y)', /^\d+\.\d+$/.test(ver[1]) && ver[0].startsWith('Version ' + ver[1]), JSON.stringify(ver));

  /* saves: the three players come from the service, nothing is written yet */
  await T.until(() => document.querySelectorAll('#plist .pc').length === 3);
  const names = await page.$$eval('#plist .pc b', a => a.map(e => e.textContent).sort());
  check('the three players come from the save service', names.join() === 'Charlie,Riley,Yan' && cloud.calls.some(c => c.method === 'GET' && c.path === '/saves'), names.join());
  check('nothing is written just by opening the page', !cloud.calls.some(c => c.method === 'POST'));
  await page.click('#plist .pc[data-id="yan"]'); await T.until(() => __t.SCREEN === 'map');
  check('the USB keyboard button is on the map', await page.isVisible('#goIn') && (await page.textContent('#goIn')) === 'USB keyboard');
  if (!MIC) { await page.click('#goIn'); await T.until(() => document.querySelector('#ip').open);
    const ip = await page.evaluate(() => ({ h: [...document.querySelectorAll('#ipb h3')].map(h => h.textContent), mic: !!document.querySelector('#ipb [data-a="mic"]'), txt: document.querySelector('#ipb').textContent, ear: __t.EAR, tip: document.querySelector('#mtip')?.textContent }));
    check('the microphone is switched off (15.1): no real-piano part in the panel, no listening, a saved "listen" setting changes nothing', ip.h.join('|') === 'Look|On the screen|A USB piano keyboard' && !ip.mic && !/microphone/i.test(ip.txt) && ip.ear === null && !/real piano/i.test(ip.tip || ''), JSON.stringify(ip));
    await page.click('#ipx'); }
  await T.shot('map');

if (MIC) {      /* listening through the microphone */
  /* the microphone */
  await page.click('#goIn'); await T.until(() => document.querySelector('#ip').open);
  await page.click('#ipb [data-a="mic"]');
  const on = await T.until(() => __t.EAR.state === 'on', 8000);
  check('listening starts', on, await page.evaluate(() => `${__t.EAR.state} ${__t.EAR.why} ${__t.EAR.kind}`));
  check('the ear runs in the audio worklet', await page.evaluate(() => __t.EAR.kind) === 'worklet');
  await page.evaluate(() => __room.echo(__t.CP, 0.3, 0.06));
  check('sound levels arrive', await T.until(() => __t.EL && __t.EL.rms > 0, 3000));
  await T.shot('panel-mic'); await page.click('#ipx');
  check('the piano button shows it is listening', await page.evaluate(() => document.querySelector('#inb').classList.contains('live')));

}
    /* Find C: a right key, a wrong key, the wrong octave, all the Cs */
  await T.level('c'); await T.quiet(); await T.shot('play');
  let s; let t0 = Date.now(); await T.strike(60);
  let ok = await T.until(() => __t.G.lock || __t.G.r === 2, 3000); const ms = Date.now() - t0;
  check('a right key played on the piano is taken', ok, `${ms} ms from strike to answer`);
  await T.until(() => __t.G.r === 2 && !__t.G.lock); await T.quiet();
  await T.strike(62);
  ok = await T.until(() => __t.G.mis === 1 && __t.G.tries === 1, 3000);
  check('a wrong key played in the quiet is marked wrong', ok, JSON.stringify(await T.S()));
if (MIC) {      /* the microphone ignores the game's own sound */
  /* the miss makes the game speak ("oops"): a wrong key played over that is let go */
  await T.strike(64, { delay: 0.05 }); await sleep(1300);
  s = await T.S(); check('a wrong key played over the game\'s own sound is let go', s.tries === 1 && s.r === 2, `tries ${s.tries}`);
  await T.quiet();
  await page.evaluate(() => { __t.IN.soft = true; }); await T.strike(65); await sleep(1300);
  s = await T.S(); check('with "never mark wrong" on, a wrong key is let go', s.tries === 1 && s.r === 2, `tries ${s.tries}`);
  await page.evaluate(() => { __t.IN.soft = false; });
}
    await T.strike(72); check('then the right key still counts', await T.until(() => __t.G.r === 3 && !__t.G.lock, 4000));
  await T.quiet();
  await T.strike(84); ok = await T.until(() => /Right letter/.test(document.querySelector('#bt').textContent), 3000);
  s = await T.S(); check('the right letter in an octave the picture lacks gets a nudge, not a miss', ok && s.mis === 1 && s.found === 0, s.bub);
  for (const m of [48, 60, 72]) { await T.strike(m); await T.until(n => __t.G.found && __t.G.found.size >= n || __t.G.r === 4, 2500, [48, 60, 72].indexOf(m) + 1); await sleep(250); }
  check('all three Cs are found by playing them', await T.until(() => __t.G.r === 4, 4000), JSON.stringify(await T.S()));

  /* while the axolotl is talking */
  await T.until(() => __t.G.r === 4 && !__t.G.lock); await T.quiet();
  const mis0 = (await T.S()).mis;
  /* (the keys are struck a moment into the sentence: a key struck in the very instant a game sound starts is the one
     case the ear only catches late, once the game is quiet again) */
  if (MIC) { await page.click('#tread'); const talking = await T.until(() => __t.VE > __t.AC.currentTime + 0.3, 4000); await sleep(500);
  await T.strike(62); await sleep(900);
  s = await T.S(); check('a wrong key while the axolotl talks is let go', talking && s.mis === mis0 && s.r === 4, `talking ${talking}, mis ${s.mis}`); }
  await page.click('#tread'); await T.until(() => __t.VE > __t.AC.currentTime + 0.3, 4000); await sleep(500);
  const stillTalking = await page.evaluate(() => __t.VE > __t.AC.currentTime + 0.2); t0 = Date.now(); await T.strike(60);
  ok = await T.until(() => __t.G.lock || __t.G.r === 5, 4000);
  check('a right key while the axolotl talks is taken', ok && stillTalking, `${Date.now() - t0} ms, still talking ${stillTalking}`);

  /* with the voice on, the axolotl reads the lesson, then stays quiet while the level waits for an answer */
  await T.until(() => !__t.G.lock); await T.quiet(0.2);
  await page.click('#vbtn'); await sleep(1200);
  check('switching the voice on mid-level does not read the question', await page.evaluate(() => document.querySelector('#vbtn').getAttribute('aria-pressed') === 'true' && !(__t.VE > __t.AC.currentTime)));
  await page.evaluate(() => document.querySelector('#back')?.click()); await T.until(() => __t.SCREEN === 'map');
  await page.click(`.pad[data-l="${await page.evaluate(() => __t.LV.findIndex(L => L.id === 'de'))}"]`, { force: true });
  check('the lesson is read aloud', await T.until(() => __t.G?.phase === 'teach' && __t.VE > __t.AC.currentTime + 0.2, 6000));
  for (let k = 0; k < 12 && (await T.S()).phase === 'teach'; k++) { await page.click('#tnext'); await sleep(150); }
  await T.until(() => __t.G.phase === 'play' && __t.G.r === 1);
  const v0 = await page.evaluate(() => __t.VE); await sleep(2500);
  s = await T.S();
  check('the question is shown but not read while the game waits for an answer', await page.evaluate(v0 => __t.VE === v0 && !(__t.VE > __t.AC.currentTime), v0) && !!s.bub, s.bub);
  await T.quiet(); await T.strike(60); ok = await T.until(() => __t.G.tries === 1, 3000); await sleep(800);
  check('a wrong answer\'s hint is shown, not spoken', ok && await page.evaluate(v0 => __t.VE === v0, v0), (await T.S()).bub);
  check('the button under the bubble says "Read it to me"', (await page.textContent('#tread')) === 'Read it to me');
  await page.click('#tread');
  check('and reads it when tapped', await T.until(() => __t.VE > __t.AC.currentTime + 0.2, 4000));
  await page.click('#vbtn'); await T.until(() => document.querySelector('#vbtn').getAttribute('aria-pressed') === 'false');

  /* a scale: Listen must not answer for the player, then the player plays it */
  await T.level('cmaj'); await T.quiet(0.3);
  const h0 = await page.evaluate(() => __t.GT.length);
  await page.click('#listen'); await sleep(5200);
  s = await T.S(); check('"Listen" does not answer for the player', s.idx === 0 && s.mis === 0 && s.tries === 0 && s.r === 1, `idx ${s.idx}, mis ${s.mis}, game notes ${await page.evaluate(() => __t.GT.length) - h0}`);
  await T.quiet(); const lat = [];
  for (const [i, m] of [60, 62, 64, 65, 67, 69, 71, 72].entries()) { const t = Date.now(); await T.strike(m); const got = await T.until(k => __t.G.idx > k || __t.G.r === 2, 2500, i); lat.push(got ? Date.now() - t : -1); await sleep(180); }
  check('the C major scale is played on the piano', await T.until(() => __t.G.r === 2, 4000), 'ms per note: ' + lat.join(' '));

  /* a staff note in the wrong octave */
  await T.level('treb1'); await T.quiet();
  const want = await page.evaluate(() => __t.G.q.hk[0]);
  await T.strike(want - 12); ok = await T.until(() => /Right letter/.test(document.querySelector('#bt').textContent), 3000);
  s = await T.S(); check('a staff note an octave too low gets "try the one higher up"', ok && /higher up/.test(s.bub) && s.mis === 0, s.bub);
  await T.strike(want); check('and the right octave is taken', await T.until(() => __t.G.r === 2, 4000));

  /* rhythm: the strikes are the taps */
  await T.level('tap'); await T.quiet();
  await page.click('#rgo'); await T.until(() => __t.G.rt && __t.G.rt.test);
  await T.until(() => /Get ready/.test(document.querySelector('#cnt').textContent), 1500);
  const rc0 = await page.evaluate(() => ({ lead: __t.G.rt.start - __t.AC.currentTime, cnt: document.querySelector('#cnt').textContent }));
  if (MIC) for (const m of [60, 64, 67, 72]) await T.strike(m, { gain: 0 });      /* only loads the four notes */
  if (MIC) await page.evaluate(() => { const t = __t.G.rt, ks = [60, 64, 67, 72]; t.ons.forEach((o, i) => __room.play('n' + ks[i], Math.max(0, o + 0.07 - __t.AC.currentTime), 1)); });
  { const bar2 = await T.until(() => document.querySelector('#cnt').textContent === '1' && __t.AC.currentTime > __t.G.rt.start - 4 * __t.G.rt.spb, 12000);
    const glow = await page.evaluate(() => !!document.querySelector('.rn[data-i="0"].nx'));
    const four = await T.until(() => document.querySelector('#cnt').textContent === '4', 4000);
    check('Tap the rhythm: "Get ready", then a two-bar count-in, the first note glowing', rc0.lead > 8.5 && /Get ready/.test(rc0.cnt) && bar2 && glow && four, `lead ${rc0.lead.toFixed(2)}s, "${rc0.cnt}", bar 2 ${bar2}, glow ${glow}, 4 ${four}`); }
if (MIC) {      /* the taps are piano notes in the room */
  ok = await T.until(() => __t.G.r === 2, 25000);
  s = await T.S(); check('a rhythm is tapped by playing the piano', ok && s.mis === 0, `${s.bub} | mis ${s.mis}`);}
  

  /* tapping late: a first tap up to LATE behind is forgiven, the rest judged from it */
  { const late = await page.evaluate(() => { const G = __t.G, t = { start: 10, spb: .85, ons: [10, 10.85, 11.7, 12.55], taps: [10.5, 11.35, 12.2, 13.05], test: true }; G.rt = t; G.tries = 0; const r0 = G.r; __t.MODES.rhythm.judge(); G.rt = null; return { moved: G.lock || G.r !== r0, msg: document.querySelector('#bt').textContent }; });
    check('a rhythm started half a second late still counts', /Great rhythm/.test(late.msg), late.msg); }
  /* bubbles: the key must be played before the bubble sinks */
  await T.level('catch1');
  { const y0 = await page.evaluate(() => ({ w: document.querySelector('#cb').classList.contains('wait'), t: document.querySelector('#cb').style.transform }));
    await sleep(1200); const y1 = await page.evaluate(() => ({ w: document.querySelector('#cb').classList.contains('wait'), t: document.querySelector('#cb').style.transform, live: __t.G.live }));
    const sank = await T.until(() => !document.querySelector('#cb').classList.contains('wait') && /translate\(-50%, ?[1-9]/.test(document.querySelector('#cb').style.transform), 4000);
    check('a bubble waits at the top, glowing, before it sinks', y0.w && y1.w && y1.live && !/translate\(-50%, ?[1-9]/.test(y1.t) && sank, JSON.stringify(y1)); }
  /* a bubble that has started sinking can still be caught */
  await T.quiet();
  const L = await page.evaluate(() => __t.G.q.nm); await T.strike(60 + [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(L)]);
  check('a bubble is caught by playing its letter', await T.until(() => __t.G.r === 2, 4000), L);

  /* free play: the note that was played is named */
  await page.click('#back'); await T.until(() => __t.SCREEN === 'map'); await page.click('#goJam'); await T.until(() => __t.G && __t.G.free); await T.quiet(1.5);
  await T.strike(64); ok = await T.until(() => document.querySelector('#stage .big')?.textContent === 'E', 3000);
  check('free play names the note played on the piano', ok, await page.textContent('#stage'));

if (MIC) {      /* the sound check listens */
  /* the sound check: Middle C three times; then a piano that is a key low */
  await page.click('#inb'); await T.until(() => document.querySelector('#ip').open);
  const soundCheck = async m => { await page.click('#ipb [data-a="chk"]'); await T.until(() => /Your turn/.test(document.querySelector('#ipc')?.textContent || ''), 8000); for (let i = 0; i < 3; i++) { await T.strike(m); await sleep(1000); } await T.until(() => !/Your turn|I heard \d of 3\. Again/.test(document.querySelector('#ipc').textContent), 6000); return page.textContent('#ipc'); };
  let said = await soundCheck(60);
  check('sound check: Middle C three times is heard', /I hear your Middle C/.test(said), said);
  check('the level behind the panel was not answered meanwhile', (await T.S()).scr === 'play');
  said = await soundCheck(59);
  check('sound check: a piano a key low is noticed', /sounds like B3/.test(said) && await page.isVisible('#ipb [data-a="fix"]'), said);
  await page.click('#ipb [data-a="fix"]');
  check('a grown-up can set the piano as tuned low', await page.evaluate(() => __t.IN.tr) === -1 && JSON.parse(await page.evaluate(() => localStorage.getItem('apond.in'))).tr === -1);
  said = await soundCheck(59);
  check('then its Middle C is heard as Middle C', /I hear your Middle C/.test(said), said);
  await page.click('#ipb [data-a="untr"]'); check('and that can be undone', await page.evaluate(() => __t.IN.tr) === 0);
  await page.click('#ipx');

}
    /* a USB keyboard */
  await T.level('c'); await T.quiet();
  await page.click('#inb'); await T.until(() => document.querySelector('#ip').open);
  check('no USB permission is asked before the player asks', await page.evaluate(() => __midi.asked) === 0);
  await page.click('#ipb [data-a="usb"]'); await T.until(() => __t.KEYS.state === 'waiting');
  const k1 = await page.evaluate(() => __midi.plug('Keystation Mini 32 MK3'));
  ok = await T.until(() => __t.USB.length === 1 && __t.USB[0].kind === 'mini32');
  const d1 = await page.evaluate(() => __t.USB[0]);
  check('the Keystation is found when plugged in', ok && d1.own === false && d1.fit === true, JSON.stringify(d1));
  check('the panel names it', /Keystation Mini 32/.test(await page.textContent('#ipb')));
  await T.shot('panel-usb'); await page.click('#ipx');
  let g0 = await page.evaluate(() => __t.GT.length);
  await page.evaluate(id => __midi.send(id, [0x90, 48, 90]), k1);      /* its first key, C3 */
  ok = await T.until(() => __t.G.r === 2, 3000);
  check('its first C answers "Tap a C" and the game plays the note', ok && await page.evaluate(() => __t.GT.length) === g0 + 1 && await page.evaluate(() => __t.HEARD.m) === 48, `heard ${await page.evaluate(() => __t.HEARD?.m)}`);
  await T.until(() => __t.G.r === 2 && !__t.G.lock);
  if (MIC) { await T.strike(60); await sleep(1200);
  check('the microphone is ignored while a USB keyboard is being played', (await T.S()).r === 2); }
  /* its OCTAVE buttons were pressed: "find its first key" sets it straight */
  await page.click('#inb'); await T.until(() => document.querySelector('#ip').open); await page.click('#ipb [data-a="line"]'); await T.until(() => __t.USB[0].learning);
  let r0 = (await T.S()).r; await page.evaluate(id => __midi.send(id, [0x90, 24, 90]), k1); await T.until(() => __t.USB[0].low === 24);      /* its first key, now two octaves lower */
  const d2 = await page.evaluate(() => __t.USB[0]); await page.evaluate(id => __midi.send(id, [0x90, 24, 90]), k1);
  check('"find its first key" lines the Keystation up after its OCTAVE buttons moved it', d2.low === 24 && d2.shift === 24 && await T.until(() => __t.HEARD.m === 48, 2000), `low ${d2.low} shift ${d2.shift} heard ${await page.evaluate(() => __t.HEARD.m)}`);
  check('keys pressed while the panel is open are shown, not taken as answers', (await T.S()).r === r0 && /first key on the left is C1/.test(await page.textContent('#ipb')));
  await page.click('#ipx');

  /* free play with the Keystation: 32 keys where they really are, notes ring while held, chords, the pedal, the staff */
  await page.click('#back'); await T.until(() => __t.SCREEN === 'map'); await page.click('#goJam'); await T.until(() => __t.G && __t.G.free);
  const kb = () => page.evaluate(() => ({ lo: __t.KB.lo, hi: __t.KB.hi, n: document.querySelectorAll('#kb [data-m]').length }));
  let fk = await kb(); check('free play shows the Keystation\'s 32 keys, two octaves down as its buttons left it', fk.lo === 24 && fk.hi === 55 && fk.n === 32, JSON.stringify(fk));
  const send = (b) => page.evaluate(([id, b]) => __midi.send(id, b), [k1, b]);
  /* the Songs shelf (14.2): a tab per group, one line a song; opening a song shows its choices. Since 16.1 Songs, Sight reading and
     Rhythm each open from their own button on the map, and Free play keeps only its own things (My recordings among them) */
  const spIs = t => page.evaluate(t => document.querySelector('#sp').open && document.querySelector('#spt').textContent === t, t);
  /* 15.4: Stop opens the menu a mode came from, so the shelf may already be up; otherwise Songs is opened from the map (16.1) */
  const onScr = h => page.evaluate(h => __t.SCREEN === 'play' && !!__t.G?.free && (h === 'free' ? !!__t.G.picked : !__t.G.picked && __t.G.home === h), h);
  const toMap = async () => { if (await page.evaluate(() => document.querySelector('#sp').open)) { await page.click('#spx'); await sleep(80); } if (await page.evaluate(() => __t.SCREEN !== 'map')) await page.evaluate(() => document.querySelector(__t.SCREEN === 'res' ? '#rmap' : '#back').click()); await T.until(() => __t.SCREEN === 'map'); };
  const shelfOpen = async () => { for (let i = 0; i < 4; i++) { if (await spIs('Songs')) return; if (await onScr('songs')) await page.click('#fsong'); else { await toMap(); await page.click('#goSongs'); } await sleep(150); } await T.until(() => document.querySelector('#sp').open && document.querySelector('#spt').textContent === 'Songs'); };
  const stopRun = async () => { await page.click('#fsong'); await sleep(150); };      /* ■ Stop: the menu it came from opens and stays (closing it goes to the map, 16.1) */
  const songShow = async (id, h) => { await shelfOpen(); const o = await page.evaluate(id => { const o = __t.TUNES.find(o => o.id === id); return { k: o.k, key: o.g || o.id, g: o.g, lv: o.lv }; }, id);
    await page.click(`#spb [data-a="grp"][data-k="${o.k}"]`); if (!await page.$(`#spb .sg2.open[data-key="${o.key}"]`)) await page.click(`#spb .sgn[data-id="${o.key}"]`);
    if (o.g && !await page.$(`#spb [data-a="lv"][data-g="${o.g}"][data-lv="${o.lv}"].on`)) await page.click(`#spb [data-a="lv"][data-g="${o.g}"][data-lv="${o.lv}"]`);
    if (h) await page.click(`#spb .sg2.open [data-a="hand"][data-h="${h}"]`); };      /* songs for both hands (all of them, 20.0): one hand, or both */
  const songGo = async (id, a, h) => { await songShow(id, h); await page.click(`#spb [data-a="${a}"][data-id="${id}"]`); };
  const mineTab = async () => { if (!await onScr('free')) { await toMap(); await page.click('#goJam'); await T.until(() => !!__t.G?.picked); } if (!await spIs('My recordings')) await page.click('#fmine'); await T.until(() => document.querySelector('#sp').open && document.querySelector('#spt').textContent === 'My recordings'); };
  const lessons = async (c = 'sr') => { const t = c === 'rh' ? 'Rhythm' : 'Sight reading'; if (await spIs(t)) return; await toMap(); await page.click(c === 'rh' ? '#goRh' : '#goSR'); await T.until(t => document.querySelector('#sp').open && document.querySelector('#spt').textContent === t, t); };
  const more = async () => { if (await page.evaluate(() => document.querySelector('#fmorep')?.hidden)) await page.click('#fmore'); };
  await send([0x90, 79, 90]); await sleep(150); await send([0x80, 79, 0]);      /* OCTAVE + twice: its top G sends 79 again */
  fk = await kb(); check('and follows its OCTAVE buttons back up (C3 to G5)', fk.lo === 48 && fk.hi === 79 && await page.textContent('#fpname') === 'G', JSON.stringify(fk));
  await sleep(700); check('free play is neon: dark, with the glow layer on', await page.evaluate(() => document.body.classList.contains('fp') && !!document.querySelector('#s-play > canvas#neon') && getComputedStyle(document.querySelector('#sea')).opacity === '0'));
  await send([0x90, 48, 90]); await sleep(900);
  let fs1 = await page.evaluate(() => ({ ring: __t.FP.v.has(48) && __t.FP.v.get(48).end > __t.AC.currentTime, lit: document.querySelector('#kb [data-m="48"]').classList.contains('on') }));
  check('a key held down keeps ringing', fs1.ring && fs1.lit, JSON.stringify(fs1));
  const bar = () => page.evaluate(() => { const b = __t.NE.bars.filter(b => b.m === 48).at(-1), top = document.querySelector('#kb').getBoundingClientRect().top - document.querySelector('#neon').getBoundingClientRect().top; return b && { held: b.held, len: Math.round(b.bot - b.top), gap: Math.round(top - b.bot) }; });
  let b1 = await bar(); check('a bar of light grows up out of the key while it is held', b1 && b1.held && b1.len > 80 && b1.gap === 0, JSON.stringify(b1));
  await send([0x80, 48, 0]); await sleep(150);
  check('and stops when it is let go', await page.evaluate(() => !__t.FP.v.has(48) && !document.querySelector('#kb [data-m="48"]').classList.contains('on')));
  await sleep(400); b1 = await bar(); check('and its bar floats away upward', b1 && !b1.held && b1.gap > 40, JSON.stringify(b1));
  const ch0 = await page.evaluate(() => __t.NE.chords);
  const c0 = await page.evaluate(() => __t.FP.n);
  await send([0x90, 48, 80]); await send([0x90, 52, 80]); await send([0x90, 55, 80]); await sleep(300);
  fs1 = await page.evaluate(() => ({ v: [...__t.FP.v.keys()].sort(), cols: __t.FP.n, last: __t.FP.cols.at(-1).ms.length, name: document.querySelector('#fpname').textContent, ch: document.querySelector('#fpch').textContent, heads: document.querySelectorAll('#fpn .nh').length }));
  check('three keys together ring together, as one chord on the staff, named', fs1.v.join() === '48,52,55' && fs1.cols === c0 + 1 && fs1.last === 3 && fs1.name === 'C E G' && fs1.ch === 'C major chord', JSON.stringify(fs1));
  check('a named chord flares and chimes once', await page.evaluate(c => __t.NE.chords === c + 1 && __t.NE.sp.length > 20, ch0));
  await send([0xB0, 64, 127]); await send([0x80, 48, 0]); await send([0x80, 52, 0]); await send([0x80, 55, 0]); await sleep(300);
  check('the sustain pedal keeps them ringing after the keys are let go', await page.evaluate(() => __t.FP.v.size === 3 && document.querySelector('#fped').getAttribute('aria-pressed') === 'true'));
  await send([0xB0, 64, 0]); await sleep(150);
  check('and lifting the pedal stops them', await page.evaluate(() => __t.FP.v.size === 0));
  const tx0 = await page.evaluate(() => document.querySelector('#fpn').style.transform);
  for (const m of [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79]) { await send([0x90, m, 80]); await sleep(140); await send([0x80, m, 0]); }
  const tx1 = await page.evaluate(() => document.querySelector('#fpn').style.transform);
  check('the staff scrolls along as notes are played', tx0 !== tx1 && /translateX\(-/.test(tx1), `${tx0} -> ${tx1}`);
  await T.shot('free-play');
  const box = await page.locator('#kb [data-m="50"]').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.85); await page.mouse.down(); await sleep(700);
  const held = await page.evaluate(() => __t.FP.v.has(50) && __t.FP.v.get(50).end > __t.AC.currentTime); await page.mouse.up(); await sleep(150);
  check('a key in the picture rings while the finger stays on it', held && await page.evaluate(() => !__t.FP.v.has(50)));
  await page.click('#fped'); await page.keyboard.down('s'); await sleep(100); await page.keyboard.up('s'); await sleep(200);      /* s is the second key from Middle C (D4) */
  check('the Sustain button keeps a note ringing after it is let go', await page.evaluate(() => __t.FP.v.has(62)));
  await page.click('#fped'); await sleep(100); check('and turning it off stops it', await page.evaluate(() => __t.FP.v.size === 0));
  /* note names in the bars; crisp notes on the staff */
  await send([0x90, 61, 80]); await sleep(250); await send([0x80, 61, 0]);
  check('each rising bar carries its note name', await page.evaluate(() => { const b = __t.NE.bars.filter(b => b.m === 61).at(-1); return !!b && b.lab === 'C' && b.sh; }));
  check('free play has no axolotl and no letters on the keys', await page.evaluate(() => getComputedStyle(document.querySelector('.crow')).display === 'none' && !document.querySelector('#kb').classList.contains('labels') && getComputedStyle(document.querySelector('#kb .wk span')).opacity === '0'));
  const lt0 = await page.evaluate(() => { const h = [...document.querySelectorAll('#fpn .nh')]; return { h: h.length, l: document.querySelectorAll('#fpn .nl').length, fill: getComputedStyle(h[0]).fill, b: document.querySelector('#flab').textContent }; });
  await more(); await page.click('#flab'); await sleep(100);
  const lt1 = await page.evaluate(() => { const h = [...document.querySelectorAll('#fpn .nh')], l = [...document.querySelectorAll('#fpn .nl')]; return { ok: h.length > 5 && h.length === l.length && h.every((e, i) => Math.abs(+e.getAttribute('cx') - +l[i].getAttribute('x')) < .01 && +e.getAttribute('rx') >= 10), b: document.querySelector('#flab').textContent }; });
  await page.click('#flab'); await page.click('#fmore');
  check('the staff is clean (14.3): solid note heads in ink on paper (20.6) and no letters; More → Letters puts each letter inside its note head', lt0.h > 5 && !lt0.l && /28, 22, 51/.test(lt0.fill) && lt0.b === 'Letters: off' && lt1.ok && lt1.b === 'Letters: on', JSON.stringify([lt0, lt1]));
  check('notes on the staff are crisp: solid, no glow', await page.evaluate(() => { const h = [...document.querySelectorAll('#fpn .nh')]; return h.length > 5 && h.every(e => getComputedStyle(e).filter === 'none'); }));
  /* record, keep, play back */
  await page.click('#frec');
  check('Record starts recording', await page.evaluate(() => __t.RC.on && document.querySelector('#frec').getAttribute('aria-pressed') === 'true'));
  for (const m of [60, 64, 67]) { await send([0x90, m, 90]); await sleep(150); await send([0x80, m, 0]); await sleep(80); }
  await page.click('#frec');
  const recs = () => page.evaluate(() => JSON.parse(localStorage.getItem('apond.rec.' + __t.P.id) || '[]'));
  let rec = await recs();
  check('Stop recording keeps the song on this device, for this player', rec.length === 1 && rec[0].n === 'My song 1' && rec[0].ev.filter(e => e[1] === 'd').map(e => e[2]).join() === '60,64,67' && rec[0].ev.filter(e => e[1] === 'u').length === 3 && !(await page.evaluate(() => __t.RC.on)), JSON.stringify(rec).slice(0, 300));
  await shelfOpen();
  const pare0 = await page.evaluate(() => ({ tabs: [...document.querySelectorAll('#spb [data-a="grp"]')].map(b => b.textContent).join('|'), on: document.querySelector('#spb .sgt.on')?.dataset.k, rows: document.querySelectorAll('#spb .sgn').length, btns: document.querySelectorAll('#spb .sga button').length, courses: !!document.querySelector('#spb [data-a="sr"],#spb [data-a="rh"],#spb [data-a="cascade"],#spb [data-a="srl"]'), help: !!document.querySelector('#spb .sghelp'), words: document.querySelector('#spb').textContent.length }));
  await songShow('star');
  const pare = await page.evaluate(() => ({ along: document.querySelectorAll('#spb [data-a="along"]').length, casc: document.querySelectorAll('#spb [data-a="learnc"]').length, open: document.querySelectorAll('#spb .sg2.open').length, btns: [...document.querySelectorAll('#spb .sg2.open .sga button[data-a]:not([data-a="lv"]):not([data-a="hand"])')].map(b => b.textContent) }));
  await page.click('#spb [data-a="help"]'); const pareH = await page.evaluate(() => /Recital/.test(document.querySelector('#spb .sghelp')?.textContent || '')); await page.click('#spb [data-a="help"]');
  check('the Songs shelf holds songs only: a tab for each group (My recordings is Free play\'s since 16.1; My sheet music, the songs read from paper, since 17.0), First songs open, one line a song, no courses and no long notes', pare0.tabs === 'First songs|Holiday|Fun|Pop|Folk|Classical|My sheet music' && pare0.on === 'beg' && pare0.rows >= 6 && !pare0.btns && !pare0.courses && !pare0.help && pare0.words < 1200, JSON.stringify(pare0));
  check('a song opens to Listen, Learn, Recital, Sheet music (Play along and the cascading learn mode are off); how they work is behind ?', pare.open === 1 && !pare.along && !pare.casc && pare.btns.join('|') === '▶ Listen|Learn|Recital|Sheet music' && pareH, JSON.stringify(pare));
  /* the old modes are reached only from Test tools (Yan 12/25: "put them under the test menu"); the checks below still try them */
  await toMap(); await page.evaluate(() => document.querySelector('.ttopen').click()); await T.until(() => document.querySelector('#tp').open);
  const om0 = await page.evaluate(() => document.querySelector('#tpb [data-a="oldm"]')?.textContent); await page.click('#tpb [data-a="oldm"]');
  const om1 = await page.evaluate(() => ({ b: document.querySelector('#tpb [data-a="oldm"]').textContent, on: !!window.PP_OLDMODES, drill: !!document.querySelector('#tpb [data-a="drill"]') })); await page.click('#tpx');
  check('the old modes (Play along, Cascading learn, Today\'s drill) are off for players; Test tools → Old modes turns them on', om0 === 'Old modes: off' && om1.b === 'Old modes: on' && om1.on && om1.drill, JSON.stringify([om0, om1]));
  await shelfOpen();
  const shelf = await page.evaluate(() => { const cnt = {}; let tags = 0; for (const k of [...document.querySelectorAll('#spb [data-a="grp"]')].map(b => b.dataset.k)) { document.querySelector(`#spb [data-a="grp"][data-k="${k}"]`).click(); cnt[k] = k === 'mine' ? document.querySelectorAll('#spb [data-a="mine"]').length : document.querySelectorAll('#spb .sgn').length; tags += document.querySelectorAll('#spb .nwt:not(.bh)').length; } document.querySelector('#spb [data-a="grp"][data-k="beg"]').click(); window.__tags = tags;
    const songRows = Object.entries(cnt).filter(([k]) => k !== 'mine').reduce((a, [, v]) => a + v, 0); return { mine: cnt.mine, along: songRows, n: __t.TUNES.length, fit: __t.TUNES.every(o => { if (!o.hands) return o.min >= 48 && o.max <= 79; const k = __t.FP.kn; __t.FP.kn = 32; const x = __t.tFor(o); __t.FP.kn = k; return x.max - x.min < 32; }),      /* 20.7: the keyboard moves to the song, so it fits when it spans 32 keys or fewer */      /* songs for both hands: as made for the 32 keys (16.0) */ fun: __t.TUNES.filter(o => o.k === 'fun').length, cl: __t.TUNES.filter(o => o.k === 'classic').length, rows: __t.TUNES.filter(o => (o.lv || 1) === 1).length + __t.TUNES.filter(o => (o.lv || 1) === 1 && o.k2).length, hol: __t.TUNES.filter(o => o.k === 'holiday' && o.lv === 1).length, pop: __t.TUNES.filter(o => o.k === 'pop' && o.lv === 1).length, three: __t.TUNES.filter(o => o.g).every(o => [1, 2, 3].every(l => __t.TUNES.some(x => x.g === o.g && x.lv === l))), learn: songRows }; });
  check('Songs shows every song on its tab: fun and classical songs that fit the 32 keys', shelf.along === shelf.rows && shelf.learn === shelf.rows && shelf.n >= 50 && shelf.fun >= 8 && shelf.cl >= 8 && shelf.hol >= 6 && shelf.pop >= 3 && shelf.three && shelf.fit, JSON.stringify(shelf));
  const nw = await page.evaluate(() => { const ids = ['odeb','farmb','rocky','lightly','ducks','lune','hickory','farmer','humpty','cuckoo','alouette','chop','clem','michael','jasmine','arirang','cuca','korob','joy','tree','manger','hark','angels']; const got = ids.map(id => __t.TUNES.filter(o => (o.g || o.id) === id || o.id === id));
    return { have: got.every(a => a.length), three: ['joy','tree','manger','hark','angels'].every(g => __t.TUNES.filter(o => o.g === g).length === 3), fit: got.flat().every(o => { const k = __t.FP.kn; __t.FP.kn = 32; const x = __t.tFor(o); __t.FP.kn = k; return x.max - x.min < 32 && o.st.length > 10; }), tags: window.__tags, n: ids.filter(id => !__t.TUNES.some(o => ((o.g || o.id) === id || o.id === id) && o.hands)).length };      /* songs for both hands: as made for the 32 keys, and they say "both hands" instead of New */ });
  check('the Christmas Eve batch: 23 more songs (5 carols in three versions), all in the 32 keys, tagged New on the shelf (Ode to Joy and Old MacDonald, now for both hands, say so instead)', nw.have && nw.three && nw.fit && nw.tags === nw.n, JSON.stringify(nw));
  const beg = await page.evaluate(() => { const t = [...document.querySelectorAll('#spb [data-a="grp"]')]; t[0].click(); const ids = [...document.querySelectorAll('#spb .sgn')].map(b => b.dataset.id); return { first: t[0].dataset.k === 'beg' && /First songs/.test(t[0].textContent), ode: ids.includes('ode'), farm: ids.includes('farm'), rocky: ids.includes('rocky'), odeKeys: [...new Set(__t.TUNES.find(o => o.id === 'odeb').st.flatMap(x => x.ms))].sort((a, b) => a - b), even: __t.TUNES.find(o => o.id === 'odeb').st.every(x => x.d === 1 || x.d === 2) }; });
  check('a First songs tab for beginners comes first, with Ode to Joy (five fingers, even notes), Old MacDonald and Rocky Mountain', beg.first && beg.ode && beg.farm && beg.rocky && beg.odeKeys.join() === '60,62,64,65,67' && beg.even, JSON.stringify(beg));
  await mineTab(); check('Free play → My recordings shows my song', await page.evaluate(() => document.querySelectorAll('#spb [data-a="mine"]').length === 1));
  const n0 = await page.evaluate(() => ({ cols: __t.FP.n, total: __t.NE.total })); await page.click('#spb [data-a="mine"]');
  check('my song plays back by itself', await T.until(() => __t.FP.n >= 3 && !!__t.PB.ev, 3000) || await page.evaluate(n => __t.FP.n > n, n0.cols));
  await T.until(() => !__t.PB.ev, 5000);
  const pb = await page.evaluate(() => ({ cols: __t.FP.n, total: __t.NE.total, held: __t.FP.held.size, btn: document.querySelector('#fsong').textContent }));
  check('all three notes, lit and heard, without counting as notes played, and every key let go at the end', pb.cols === n0.cols + 3 && pb.total === n0.total && pb.held === 0 && await page.evaluate(() => /That was/.test(document.querySelector('#mend')?.textContent || '')), JSON.stringify([n0, pb]));
  /* listen to a song from the shelf; the Songs button stops it */
  await shelfOpen();
  await songGo('ode', 'listen'); await sleep(1200);
  check('Listen plays a song from the shelf', await page.evaluate(() => !!__t.PB.ev && __t.FP.n > 0 && /Stop song/.test(document.querySelector('#fsong').textContent) && /Ode to Joy/.test(__t.RAW)));
  await stopRun();
  check('and Stop song lets every key go', await page.evaluate(() => !__t.PB.ev && __t.FP.held.size === 0 && !document.querySelector('#kb .on') && /Songs/.test(document.querySelector('#fsong').textContent)));
  /* play along */
  await shelfOpen();
  await songGo('buns', 'along', 'r');      /* the right hand alone: the tune (all songs are for both hands since 20.0) */
  check('Play along makes the first key of the song glow', await page.evaluate(() => __t.FW.o?.id === 'buns-r' && document.querySelector('#kb [data-m="64"]').classList.contains('next') && /1 of 17/.test(document.querySelector('#fwp').textContent)));
  await send([0x90, 65, 80]); await sleep(60); await send([0x80, 65, 0]);
  check('a different key just plays, and the song waits', await page.evaluate(() => __t.FW.i === 0 && document.querySelector('#kb [data-m="64"]').classList.contains('next')));
  await send([0x90, 76, 80]); await sleep(60); await send([0x80, 76, 0]);
  check('the right letter in another octave counts', await page.evaluate(() => __t.FW.i === 1 && document.querySelector('#kb [data-m="62"]').classList.contains('next')));
  for (const m of [62, 60, 64, 62, 60, 60, 60, 60, 60, 62, 62, 62, 62, 64, 62, 60]) { await send([0x90, m, 80]); await sleep(50); await send([0x80, m, 0]); await sleep(50); }
  check('playing every glowing key finishes the song, with a cheer', await page.evaluate(() => !__t.FW.o && !document.querySelector('#kb .next') && /Hot Cross Buns/.test(__t.RAW) && document.querySelector('#fwp').textContent === ''), await page.evaluate(() => __t.RAW));
  await T.shot('free-play-songs');
  const key = async m => { await send([0x90, m, 80]); await sleep(50); await send([0x80, m, 0]); await sleep(60); };
  /* versions: Beginner, Intermediate, Expert, for both hands (the holiday songs too since 20.3, under their old Easy/Medium/Hard ids) */
  await shelfOpen();
  await songShow('deck3');      /* (Jingle Bells is for both hands since 16.0: hands-e2e) */
  const v3 = await page.evaluate(() => { const f = id => __t.TUNES.find(o => o.id === id).st[0]; return { along: !!document.querySelector('#spb [data-a="along"][data-id="deck3"]'), on: document.querySelector('#spb [data-g="deck"].on')?.textContent, n: __t.TUNES.filter(o => o.g === 'deck').length, lh1: f('deck1').lh, lh2: f('deck2').lh, lh: f('deck3').lh, ms: f('deck3').ms }; });
  check('a holiday song comes in Beginner, Intermediate and Expert (a left-hand note, the root and fifth, a broken chord under a fuller tune)', v3.along && v3.on === 'Expert' && v3.n === 3 && v3.lh1?.join() === '55' && v3.lh2?.join() === '50,55' && v3.lh?.join() === '43' && v3.ms?.join() === '71,74', JSON.stringify(v3));
  await songGo('deck3', 'along');
  await key(74);
  const h1 = await page.evaluate(() => __t.FW.i);
  await key(71); await key(43);
  const h2 = await page.evaluate(() => __t.FW.i);
  check('Play along on Expert waits for both hands: the two tune notes and the left hand', h1 === 0 && h2 >= 1, JSON.stringify([h1, h2]));
  await stopRun();
  /* learn a song: part by part: listen, tap the rhythm, with the glow, by yourself; then the whole song, then in time */
  const sched = (ms) => page.evaluate(([id, ms]) => { const w = __t.LRN.win, its = __t.LRN.o.pg.its, AC = __t.AC; w.ks.filter(k => its[k].ms.length).forEach((k, q) => { const t = w.t0 + its[k].b * w.spb, m = ms ? ms[q] : 64; setTimeout(() => { __midi.send(id, [0x90, m, 80]); setTimeout(() => __midi.send(id, [0x80, m, 0]), 90); }, Math.max(0, (t - AC.currentTime) * 1000 + 15)); }); }, [k1, ms]);
  await shelfOpen();
  await songGo('buns', 'learnc', 'r');
  const l0 = await page.evaluate(() => ({ n: __t.LRN.ph.length, st: __t.LRN.st, p: document.querySelector('#fwp').textContent, hear: !document.querySelector('#fhear').hidden, its: document.querySelectorAll('#fpn .it').length, cur: !!document.querySelector('#pgcur') }));
  check('Learn splits the song into parts, shows the page of music, and plays part 1 first', l0.n === 4 && l0.st === 'listen' && /part 1 of 4/.test(l0.p) && l0.hear && l0.its >= 6, JSON.stringify(l0));
  const heard = await T.until(() => __t.PB.ev && __t.FP.n > 0 && !!__t.PG.tl, 4000);
  await key(64);
  check('while a part plays, the notes fall in time (keys played then are not counted)', heard && await page.evaluate(() => __t.LRN.st === 'listen' && __t.LRN.j === 0 && !!__t.NE.raf));
  const tp = await T.until(() => __t.LRN.st === 'tap' && !!__t.LRN.win, 9000);
  check('then: tap the rhythm, after "Get ready" and two bars of count-in, with Skip on offer', tp && await page.evaluate(() => __t.LRN.win.start - __t.AC.currentTime > __t.CI_READY + __t.CI_BARS * Math.ceil(__t.LRN.o.pg.B) * __t.LRN.win.spb - .15 && !document.querySelector('#fskip').hidden && /Get ready/.test(__t.RAW)));
  await sched(null);
  check('tapping in time passes the rhythm step', await T.until(() => /Great rhythm/.test(__t.RAW), 15000), await page.evaluate(() => __t.RAW));
  const g1 = await T.until(() => __t.LRN.st === 'guided', 5000);
  check('then: your turn, with the first key glowing and a step/skip hint on the page', g1 && await page.evaluate(() => document.querySelector('#kb [data-m="64"]').classList.contains('next') && /glowing/.test(__t.RAW) && !!document.querySelector('#fpn .it.cu')));
  for (const m of [64, 62, 60]) await key(m);
  const s1 = await T.until(() => __t.LRN.st === 'solo', 4000);
  check('then by yourself, with no glow', s1 && await page.evaluate(() => !document.querySelector('#kb .next') && /by yourself/.test(document.querySelector('#fwp').textContent)));
  await key(65);
  check('a wrong note makes the right key glow', await page.evaluate(() => __t.LRN.show && document.querySelector('#kb [data-m="64"]').classList.contains('next') && __t.LRN.help === 1));
  await sleep(300);
  for (const m of [64, 62, 60]) await key(m);
  check('with one bit of help the part is learned, and part 2 begins', await T.until(() => __t.LRN.i === 1, 3000));
  const parts = [[64, 62, 60], [60, 60, 60, 60, 62, 62, 62, 62], [64, 62, 60]];
  for (const p of parts) { await T.until(() => __t.LRN.st === 'tap', 15000); await page.click('#fskip'); await T.until(() => __t.LRN.st === 'guided', 5000); for (const m of p) await key(m); await T.until(() => __t.LRN.st === 'solo', 4000); for (const m of p) await key(m); }
  const fin = await T.until(() => __t.LRN.st === 'final', 5000);
  for (const m of [64, 62, 60, 64, 62, 60, 60, 60, 60, 60, 62, 62, 62, 62, 64, 62, 60]) await key(m);
  const won = await page.evaluate(() => ({ raw: __t.RAW, lr: JSON.parse(localStorage.getItem('apond.learn.' + __t.P.id) || '{}') }));
  check('then the whole song by yourself; with no help that is 3 stars, kept for this player', fin && /You learned Hot Cross Buns/.test(won.raw) && won.lr['buns-r']?.s === 3, JSON.stringify(won));
  const rh = await T.until(() => __t.LRN.st === 'rhythm' && !!__t.LRN.win, 6000);
  await sched([64, 62, 60, 64, 62, 60, 60, 60, 60, 60, 62, 62, 62, 62, 64, 62, 60]);
  const intime = await T.until(() => !__t.LRN.o, 30000);
  const lr2 = await page.evaluate(() => ({ raw: __t.RAW, lr: JSON.parse(localStorage.getItem('apond.learn.' + __t.P.id) || '{}')['buns-r'] }));
  check('then the whole song in time: keeping going is what counts, and it is kept', rh && intime && /kept going for 100%/.test(lr2.raw) && lr2.lr.r === 100 && lr2.lr.s === 3, JSON.stringify(lr2));
  await shelfOpen();
  await songShow('buns', 'r'); check('and the shelf shows the stars', await page.evaluate(() => /★★★ ♪/.test([...document.querySelectorAll('#spb .sg2')].find(e => /Hot Cross Buns/.test(e.textContent))?.textContent || '')));
  /* a daily drill: a new tune from the notes learned so far, played in time once; keeping going opens new notes (Test tools, with the old modes on) */
  await toMap(); await page.evaluate(() => document.querySelector('.ttopen').click()); await T.until(() => document.querySelector('#tp').open); await page.click('#tpb [data-a="drill"]'); await T.until(() => !!__t.LRN.drill);
  const dr0 = await page.evaluate(() => ({ drill: !!__t.LRN.drill, st: __t.LRN.st, pool: [...new Set(__t.LRN.o.st.flatMap(x => x.ms))], n: __t.LRN.o.st.length, its: document.querySelectorAll('#fpn .it').length }));
  check('a daily drill is a short new tune from Middle C, D and E, read from the page', dr0.drill && dr0.st === "rhythm" && dr0.pool.every(m => [60, 62, 64].includes(m)) && dr0.n >= 8 && dr0.its >= 6, JSON.stringify(dr0));
  await sched(await page.evaluate(() => __t.LRN.o.st.map(x => x.ms[0])));
  await T.until(() => !__t.LRN.o, 30000);
  const dr1 = await page.evaluate(() => ({ raw: __t.RAW, dr: JSON.parse(localStorage.getItem('apond.drill.' + __t.P.id) || '{}') }));
  check('kept going all the way: new notes are unlocked', /kept going for 100%/.test(dr1.raw) && dr1.dr.tier === 1 && dr1.dr.n === 1 && /New notes/.test(dr1.raw), JSON.stringify(dr1));
  /* speed by name, fingering, accents and trills */
  const slide = (v, done = true) => page.evaluate(([v, done]) => { const r = document.querySelector('#fspd'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); if (done) r.dispatchEvent(new Event('change', { bubbles: true })); }, [v, done]);
  const tp0 = await page.evaluate(() => document.querySelector('#ftempo').textContent);
  await page.click('#ftempo'); await sleep(150);
  const tp1 = await page.evaluate(() => { const p = document.querySelector('#tpop'), r = document.querySelector('#fspd'), b = r.getBoundingClientRect(), q = p.getBoundingClientRect(); return { open: !p.hidden, range: r.type === 'range' && +r.min <= 50 && +r.max >= 180, tall: b.height >= 150 && b.height > b.width, names: [...p.querySelectorAll('.tpk')].map(e => e.textContent).join(), fits: q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth, v: r.value }; });
  check('Speed is a button showing Moderato 108 at the start; it opens a tall upright slider, named Largo to Presto, that fits the screen', /Moderato 108/.test(tp0) && tp1.open && tp1.range && tp1.tall && tp1.names.split(',').length === 8 && /^Largo.*Presto$/.test(tp1.names) && tp1.fits && tp1.v === '108', JSON.stringify([tp0, tp1]));
  await page.click('#fspp'); await page.click('#fspp'); const tpP = await page.textContent('#ftempo'); await page.click('#fspm');
  check('+ and − change the speed one beat at a time, without clicking onto a name', /110/.test(tpP) && /109/.test(await page.textContent('#ftempo')), tpP);
  await page.mouse.click(5, 5); await sleep(100);
  check('a tap outside closes the slider', await page.evaluate(() => document.querySelector('#tpop').hidden));
  await page.click('#ftempo'); await sleep(100);
  await slide(150, false); const sp150 = await page.evaluate(() => document.querySelector('#ftempo').textContent);
  await slide(52);
  const sp = await page.evaluate(() => document.querySelector('#ftempo').textContent);
  check('sliding names the speed as it goes, and clicks onto a name near one', /Vivace 150/.test(sp150) && /Largo 50/.test(sp) && !(await page.evaluate(() => document.querySelector('#fspdr').hidden)), sp150 + ' / ' + sp);
  await page.click('#fspx');
  await shelfOpen();
  await songGo('ode', 'listen'); await sleep(300);
  const spNew = await page.evaluate(() => [document.querySelector('#ftempo').textContent, __t.PG.tl?.spb]);
  check('a new song opens at Moderato (Yan 12/25: "every exercise"), whatever speed was picked before', /Moderato 108/.test(spNew[0]) && Math.abs(spNew[1] - 60 / 108) < .01, JSON.stringify(spNew));
  await page.click('#ftempo'); await sleep(100); await slide(52); await page.click('#fspx');      /* picked while the song plays: Songs has no idle screen to pick it on (16.1) */
  await stopRun(); await shelfOpen();
  await songGo('ode', 'listen'); await sleep(300);
  const spb = await page.evaluate(() => __t.PG.tl?.spb);
  check('the same song again keeps the speed picked: Largo plays it at 50 beats a minute, with the notes falling in time', /Largo/.test(sp) && Math.abs(spb - 1.2) < .01, `${sp} ${spb}`);
  await page.click('#ftempo'); await page.click('#fspdr'); await page.click('#fspx');
  check('As written puts the song back to its own speed', /As written/.test(await page.textContent('#ftempo')) && await page.evaluate(() => document.querySelector('#fspdr').hidden));
  await stopRun();
  await shelfOpen();
  await songGo('mozart', 'along');
  check('the next song opens at Moderato again', /Moderato 108/.test(await page.textContent('#ftempo')));
  const pg1 = await page.evaluate(() => ({ ac: document.querySelectorAll('#fpn .ac').length, fg: document.querySelectorAll('#fpn .fg').length, its: document.querySelectorAll('#fpn .it').length, la: document.querySelectorAll('#fpn .it.la').length, dy: [...document.querySelectorAll('#fpn .dy')].map(e => e.textContent).join(' '), dyw: document.querySelector('#fpn .dyw')?.textContent }));
  await more(); await page.click('#ffing');
  const fg = await page.evaluate(() => [...document.querySelectorAll('#fpn .fg')].map(e => e.textContent));
  await more(); await page.click('#ffing');
  const tr = await page.evaluate(() => { const o = __t.TUNES.find(o => o.id === 'minuet'); return { tr: o.st.filter(x => x.tr).length, ev: __t.tuneEv(o).filter(e => e[1] === 'd').length, steps: o.st.reduce((a, x) => a + x.ms.length, 0) }; });
  check('the page shows accents, the next bar ahead (faded), and finger numbers when asked', pg1.ac >= 1 && pg1.fg === 0 && pg1.its >= 6 && pg1.la >= 1 && fg.length >= 4 && fg.every(f => /^[1-5]$/.test(f)), JSON.stringify([pg1, fg]));
  const dv = await page.evaluate(() => { const v = id => __t.tuneEv(__t.TUNES.find(o => o.id === id)).filter(e => e[1] === 'd').map(e => e[3]); const h = v('hall'), s = v('surprise'), b = v('buns');
    return { hall: [h[0], h.at(-1)], surprise: [s[0], Math.max(...s)] /* 22.5: the whole Andante ends very soft; its loudest note is the surprise */, buns: [...new Set(b)], marks: __t.TUNES.filter(o => o.st.some(x => x.dy)).length }; });
  check('loudness marks: shown under the staff with no words beside them (14.3), and played softer and louder', pg1.dy === 'f' && !pg1.dyw && dv.hall[0] < .45 && dv.surprise[0] < .45 && dv.surprise[1] > .95 && Math.abs(Math.max(...dv.buns) - .7) < .01 && dv.buns.every(v => v <= .7 + 1e-6) && dv.marks >= 30      /* no marks: the tune at mf (the left hand a little under it, 20.0) */, JSON.stringify([pg1.dy, pg1.dyw, dv]));
  await stopRun(); await shelfOpen();
  await songGo('morning', 'along');
  const hp = await page.evaluate(() => { __t.PG.cur = 20; __t.pgDraw(); return { n: document.querySelectorAll('#fpn .hpn').length, w: [...document.querySelectorAll('#fpn .dy')].map(e => e.textContent).join(' ') }; });
  check('getting louder and softer are drawn as wedges, up to the next mark', hp.n === 2, JSON.stringify(hp)      /* Morning Mood as Grieg wrote it (21.3): soft, then louder and softer again */);
  check('a trill is played as the note and the one above it in turn', tr.tr >= 1 && tr.ev > tr.steps, JSON.stringify(tr));
  await stopRun();
  /* recital (19.0): the whole song played straight through from the music, nothing marked while it is played; then ghost notes over the music show what was played */
  const rc_play = plan => page.evaluate(([id, plan]) => { const R = __t.RT, AC = __t.AC, E = [];
      R.steps.forEach((st, q) => { const p = plan[q] || {}; if (p.skip) return; const sc = p.scale || 1; E.push({ m: [...st.ms, ...st.lh][0] + (p.wrong ? 5 : 0), t: R.t0 + st.b * R.spb * sc + (p.shift || 0) * R.spb, hold: (p.short ? .2 : .9) * st.d * R.spb * sc }); });
      E.forEach((e, i) => { const nx = E.slice(i + 1).find(f => f.m === e.m); if (nx) e.hold = Math.min(e.hold, nx.t - e.t - .04);    /* a key comes up before it is struck again, as on a real piano */
        setTimeout(() => { __midi.send(id, [0x90, e.m, 80]); setTimeout(() => __midi.send(id, [0x80, e.m, 0]), e.hold * 1000); }, Math.max(0, (e.t - AC.currentTime) * 1000 + 15)); }); return R.steps.length; }, [k1, plan]);
  await shelfOpen();
  await songShow('mary', 'r'); const rc_shelfR = await page.evaluate(() => document.querySelectorAll('#spb [data-a="recital"]').length);
  await songGo('mary', 'recital', 'r');      /* the right hand alone (all songs are for both hands since 20.0) */
  const rc_r0 = await page.evaluate(() => ({ st: __t.RT.st, its: document.querySelectorAll('#fpsvg .it').length, cur: !!document.querySelector('#pgcur'), btn: ['#fnext', '#fagain', '#fhear'].map(q => document.querySelector(q).hidden).join(), p: document.querySelector('#fwp').textContent, wait: __t.RT.t0 - __t.AC.currentTime }));
  check('Recital: the song as sheet music (every line that fits), after "Get ready" and a count-in; no cursor, no Finish or Play again yet', rc_shelfR === 1 && rc_r0.st === 'play' && rc_r0.its >= 8 && !rc_r0.cur && rc_r0.btn === 'true,true,true' && /^Recital Mary/.test(rc_r0.p) && rc_r0.wait > 3, JSON.stringify([rc_shelfR, rc_r0]));
  const rc_nR = await rc_play({ 2: { wrong: 1 }, 4: { skip: 1 }, 7: { short: 1 }, 10: { shift: .45 } });
  await T.until(() => __t.AC.currentTime > __t.RT.t0 + 6 * __t.RT.spb, 12000);
  const rc_mid = await page.evaluate(() => ({ raw: __t.RAW, glow: document.querySelectorAll('#kb .next').length, gh: !!__t.PG.gh, marks: document.querySelectorAll('#fpsvg .gh2,#fpsvg .gmiss,#fpsvg .rwr,#fpsvg .rpt').length, st: __t.RT.st }));
  check('while it is played: no glow, no ghost notes, no marks, no words (even after a wrong and a skipped note)', rc_mid.raw === 'Play!' && !rc_mid.glow && !rc_mid.gh && !rc_mid.marks && rc_mid.st === 'play', JSON.stringify(rc_mid));
  await T.until(() => __t.RT.st === 'rev', 25000);
  const rc_r1 = await page.evaluate(() => { const r = __t.RT.res, q = c => document.querySelectorAll('#fpsvg ' + c).length; return { n: r.n, ok: r.ok, wrong: r.wrong, miss: r.miss, extra: r.extra, early: r.early, late: r.late, short: r.short, gWrong: q('.g-wrong'), gMiss: q('.gmiss'), gLate: q('.g-late'), gShort: q('.g-short .gsh'), gOk: q('.g-ok'), key: document.querySelector('#fwp').textContent, btn: ['#fnext', '#fagain', '#fhear'].map(s => document.querySelector(s).hidden ? '' : document.querySelector(s).textContent).join('|'), raw: __t.RAW }; });
  check('it ends by itself after the last note; ghost notes show the wrong note (red ✗), the missed one (dashed ring), the late one (▸) and the one let go too soon (a cut tail); the rest right', rc_r1.wrong === 1 && rc_r1.miss === 1 && rc_r1.late === 1 && rc_r1.short === 1 && rc_r1.early === 0 && rc_r1.extra === 0 && rc_r1.ok === rc_r1.n - 2 && rc_r1.n === rc_nR && rc_r1.gWrong === 1 && rc_r1.gMiss === 1 && rc_r1.gLate === 1 && rc_r1.gShort === 1 && rc_r1.gOk >= 6, JSON.stringify(rc_r1));      /* 20.6: the larger staff puts fewer notes on the page */
  check('the review: a key to the ghost notes, a kind summary, and Finish, Play again and How you played', /right.*early, late.*held too short.*wrong.*extra.*missed/.test(rc_r1.key) && rc_r1.btn === 'Finish ✓|↺ Play again|▶ How you played' && /^\d+ of \d+ notes right: 1 wrong, 1 missed, 1 late, 1 held too short\./.test(rc_r1.raw), JSON.stringify(rc_r1));
  await page.click('#fhear'); await sleep(300);
  check('How you played plays back what was played', await page.evaluate(() => !!__t.PB.ev && /Playing/.test(document.querySelector('#fhear').textContent) && __t.RT.st === 'rev'));
  await page.click('#fagain'); await T.until(() => __t.RT.st === 'play' && __t.RT.t0 > __t.AC.currentTime, 3000);
  check('Play again stops the playback and starts over, with the ghosts gone', await page.evaluate(() => !__t.PB.ev && !__t.PG.gh && !document.querySelectorAll('#fpsvg .gh2').length));
  await rc_play(Object.fromEntries([...Array(rc_nR).keys()].map(q => [q, { scale: .8 }])));
  await T.until(() => __t.RT.st === 'rev', 25000);
  const rc_r2 = await page.evaluate(() => { const r = __t.RT.res; return { ok: r.ok, n: r.n, early: r.early, late: r.late, bpm: r.bpmM, set: __t.RT.bpm, fast: r.gh.bars.filter(b => b.w === 'faster').length, words: [...document.querySelectorAll('#fpsvg .gtp')].map(e => e.textContent), raw: __t.RAW }; });
  check('played a fifth faster all through: every note right and none early (it is the speed, not the notes), the bars marked "faster", the speed said', rc_r2.ok === rc_r2.n && rc_r2.early + rc_r2.late <= 1 && rc_r2.fast >= 3 && rc_r2.words.includes('faster') && rc_r2.bpm > rc_r2.set * 1.15 && /Speed: about \d+ \(the music: \d+\)/.test(rc_r2.raw), JSON.stringify(rc_r2));
  /* simulated performances, judged at once: slower and slower; a fresh start; an early note and an extra one */
  const rc_sim = await page.evaluate(() => { const R = __t.RT, st = R.steps, t0 = R.t0, spb = R.spb, len = R.o.pg.len, run = f => { const N = []; f(N); R.notes = N; __t.rtJudge(); const r = R.res; return { ok: r.ok, n: r.n, early: r.early, late: r.late, extra: r.extra, again: r.again, wrong: r.wrong, miss: r.miss, slow: r.gh.bars.filter(b => b.w === 'slower').map(b => b.b), bpm0: r.bpm0, bpm1: r.bpm1, raw: __t.RAW }; };
    const tm = b => t0 + spb * (b + .35 * b * b / len);
    return {
      slower: run(N => st.forEach(i => N.push({ m: i.ms[0], t: tm(i.b), off: tm(i.b + .9 * i.d) }))),
      restart: run(N => { st.slice(0, 5).forEach(i => N.push({ m: i.ms[0], t: t0 + i.b * spb, off: t0 + (i.b + .9 * i.d) * spb })); const t1 = t0 + (st[4].b + 3) * spb; st.forEach(i => N.push({ m: i.ms[0], t: t1 + i.b * spb, off: t1 + (i.b + .9 * i.d) * spb })); }),
      early: run(N => st.forEach((i, q) => { const t = t0 + (i.b - (q === 6 ? .45 : 0)) * spb; N.push({ m: i.ms[0], t, off: t + .9 * i.d * spb }); if (q === 9) N.push({ m: i.ms[0] + 7, t: t + .5 * spb, off: t + .7 * spb }); })) }; });
  check('slower and slower: every note right and hardly any marked late; the later bars "slower", the speed falling', rc_sim.slower.ok === rc_sim.slower.n && rc_sim.slower.early + rc_sim.slower.late <= 2 && rc_sim.slower.slow.length >= 2 && rc_sim.slower.bpm1 < rc_sim.slower.bpm0 && /Speed: \d+ at the start, \d+ at the end/.test(rc_sim.slower.raw), JSON.stringify(rc_sim.slower));
  check('a fresh start after a few notes: shown once as "played again"; the second go all right, nothing missed, wrong or late', rc_sim.restart.ok === rc_sim.restart.n && rc_sim.restart.again === 1 && !rc_sim.restart.wrong && !rc_sim.restart.miss && rc_sim.restart.late <= 1, JSON.stringify(rc_sim.restart));
  check('an early note (◂) and an extra one (+) are told apart; nothing else marked', rc_sim.early.early === 1 && rc_sim.early.extra === 1 && rc_sim.early.late === 0 && rc_sim.early.ok === rc_sim.early.n && await page.evaluate(() => document.querySelectorAll('#fpsvg .g-early .gmk').length === 1 && document.querySelectorAll('#fpsvg .g-extra').length === 1), JSON.stringify(rc_sim.early));
  await page.click('#fnext'); await sleep(300);
  const rc_end = await page.evaluate(() => ({ on: !!__t.RT.o, card: document.querySelector('#mend')?.textContent || '', best: JSON.parse(localStorage.getItem('apond.recital.' + __t.P.id) || '{}')['mary-r'] }));
  check('Finish ends it on the card (never Free play) and keeps the best result', !rc_end.on && /Recital done/.test(rc_end.card) && rc_end.best >= 90, JSON.stringify(rc_end));
  await stopRun();
  /* sheet music: just the music, no cursor and no marks; the page turns at the end of a line, or with Back / Next line */
  await shelfOpen();
  const kf = await page.evaluate(() => { const T = __t.TUNES, grp = k => document.querySelector(`#spb [data-a="grp"][data-k="${k}"]`).click(), open = key => document.querySelector(`#spb .sgn[data-id="${key}"]`).click(), look = () => document.querySelector('#spb .sg2.open .kfit');
    const out = [], lv = []; for (const o of T.filter(o => (o.lv || 1) === 1)) { grp(o.k); open(o.g || o.id); out.push(look()?.textContent || ''); if (!o.hands) lv.push(...[...document.querySelectorAll('#spb .sg2.open button.lv')].map(b => b.title)); }
    T.push({ id: 'qa88', k: 'fun', t: 'Wide test', by: 'test', bpm: 100, st: [], min: 33, max: 84 }); grp('fun'); const wrow = document.querySelector('#spb .sgn[data-id="qa88"]')?.textContent; open('qa88'); const w = look(), wide = w?.textContent, wcls = w?.className; T.pop(); grp('fun');
    return { n: out.length, rows: T.filter(o => (o.lv || 1) === 1).length, all32: out.every(t => /^✓ 32✓ 49✓ 88 keys · [A-G][#♯]?\d–[A-G][#♯]?\d$/.test(t) || /^🎹 .* plays on 32, 49 and 88 keys$/.test(t)), lv: lv.every(t => /fits the 32-key keyboard/.test(t)), wide, wcls, wrow, open: document.querySelector('#sp').open }; });
  check('every song, opened, shows each keyboard it plays on (32, 49, 88 keys): all fit all three; a song wider than 49 keys is marked 88 only and says so on its line', kf.n === kf.rows && kf.all32 && kf.lv && /^✗ 32✗ 49✓ 88 keys · A1–C6 · needs a full piano$/.test(kf.wide) && /full/.test(kf.wcls) && /needs a full piano/.test(kf.wrow) && kf.open, JSON.stringify(kf));
  await songGo('green', 'sheet', 'r'); await sleep(700);      /* Greensleeves is for both hands since 20.2: here the right hand; the page settles first (the keyboard may still be wide from a low note played earlier: it narrows to the song once it is played, so the page can hold fewer lines) */
  const sm_play = (which) => page.evaluate(([id, which]) => new Promise(res => { const P_ = __t.SM.o.pg, y = __t.SM.lay, s0 = y.lines[__t.SM.L][0], s1 = y.lines[Math.min(y.lines.length, __t.SM.L + y.n) - 1][1], its = P_.its.filter(i => i.b >= s0 - 1e-6 && i.b < s1 - 1e-6 && i.ms.length), list = which === 'last' ? [its.at(-1)] : its; let q = 0;
    const go = () => { if (q >= list.length) return setTimeout(() => res(list.length), 600); const m = list[q++].ms[0]; __midi.send(id, [0x90, m, 80]); setTimeout(() => { __midi.send(id, [0x80, m, 0]); setTimeout(go, 60); }, 60); }; go(); }), [k1, which]);
  const sm_look = () => page.evaluate(() => ({ L: __t.SM.L, ln: __t.PG.ln, n: __t.SM.lay?.n, nl: __t.SM.lay?.lines.length, W: __t.SM.lay?.W, sys: document.querySelectorAll('#fpsvg .sys').length, its: document.querySelectorAll('#fpsvg .it').length, cur: !!document.querySelector('#pgcur'), marks: document.querySelectorAll('#fpsvg .rwr,#fpsvg .rmr,#fpsvg .rpt').length, o: __t.SM.o?.id, rep: !!__t.PG.rep, tl: !!__t.PG.tl,
    back: [document.querySelector('#fsback').hidden, document.querySelector('#fsback').disabled], next: document.querySelector('#fsnext').hidden, p: document.querySelector('#fwp').textContent, stop: document.querySelector('#fsong').textContent }));
  const sm0 = await sm_look();
  check('Sheet music: the music shows, page 1, with no cursor and no marks', sm0.o === 'green-r' && sm0.L === 0 && sm0.its >= 8 && !sm0.cur && !sm0.marks && !sm0.tl && !sm0.back[0] && sm0.back[1] && !sm0.next && /^Sheet music · Greensleeves \(right hand\) · page 1 of/.test(sm0.p) && /Stop/.test(sm0.stop), JSON.stringify(sm0));
  check('the page is as wide as the screen allows at the larger staff (20.6), with whole lines stacked', sm0.W > 800 && sm0.sys === sm0.n && sm0.nl >= 3 * sm0.n && sm0.nl < 15, JSON.stringify(sm0));
  await sm_play('all'); const sm1 = await sm_look();
  check('playing to the end of the page turns it, still with no marks', sm1.L === sm0.n && !sm1.cur && !sm1.marks && !sm1.rep && /page 2 of/.test(sm1.p) && !sm1.back[1], JSON.stringify(sm1));
  await sm_play('last'); const sm2 = await sm_look();
  check('one note on its own does not turn it', sm2.L === sm0.n, JSON.stringify(sm2));
  await page.click('#fsback'); const sm3 = await sm_look(); await page.click('#fsnext'); await page.click('#fsnext'); const sm4 = await sm_look();
  check('Back and Next page turn the page by hand', sm3.L === Math.max(0, sm2.L - sm2.n) && sm3.ln === sm3.L && sm4.L === sm3.L + 2 * sm2.n && sm4.p.includes('page ' + (sm4.L / sm2.n + 1) + ' of'), JSON.stringify([sm3.L, sm4.L, sm4.p]));
  await page.setViewportSize({ width: 1180, height: 1000 }); await sleep(300); const sm4b = await sm_look();
  check('a taller window shows more lines on the page, keeping the place', sm4b.n > sm0.n && sm4b.sys === sm4b.n && sm4b.L <= sm4.L, JSON.stringify([sm0.n, sm4b.n, sm4b.L]));
  await page.setViewportSize({ width: 1180, height: 760 }); await sleep(200);
  await stopRun();
  const sm5 = await page.evaluate(() => ({ o: __t.SM.o, pg: __t.PG.o, b: document.querySelector('#fsback').hidden && document.querySelector('#fsnext').hidden, p: document.querySelector('#fwp').textContent }));
  /* Learn: two lines of music, only the song's keys lit; the notes first (the music waits, a wrong key is marked), then the tempo with the metronome */
  await shelfOpen();
  await songGo('buns', 'learn', 'r'); await sleep(200);
  const nl_look = () => page.evaluate(() => ({ st: __t.NL.st, i: __t.NL.i, N: __t.NL.ks.length, o: __t.NL.o?.id, cur: __t.PG.cur, k0: __t.NL.ks[__t.NL.i], sys: document.querySelectorAll('#fpsvg .sys').length, n: __t.NL.lay?.n, ln: __t.NL.lay?.lines.length, rwr: document.querySelectorAll('#fpsvg .rwr').length, rpt: [...document.querySelectorAll('#fpsvg .rpt')].map(e => e.textContent), lit: document.querySelectorAll('#kb .insong').length, glow: document.querySelectorAll('#kb .next').length,
    want: __t.NL.o ? new Set(__t.NL.ks.flatMap(k => [...__t.NL.o.st[k].ms, ...(__t.NL.o.st[k].lh || [])])).size : 0, p: document.querySelector('#fwp').textContent, next: [document.querySelector('#fnext').hidden, document.querySelector('#fnext').textContent], again: [document.querySelector('#fagain').hidden, document.querySelector('#fagain').textContent], raw: __t.RAW, force: __t.MT.force }));
  const nl0 = await nl_look();
  check("Learn: the music two lines at a time, only the song's keys lit and none glowing; step 1 is the notes", nl0.o === 'buns-r' && nl0.st === 'notes' && nl0.n === 2 && nl0.sys === Math.min(2, nl0.ln) && nl0.cur === nl0.k0 && nl0.lit === nl0.want && nl0.lit > 0 && !nl0.glow && /step 1: notes · 1 of/.test(nl0.p), JSON.stringify(nl0));
  const nl_key = async m => { await send([0x90, m, 80]); await sleep(50); await send([0x80, m, 0]); await sleep(50); };
  const nl_want = () => page.evaluate(() => { const x = __t.NL.o.st[__t.NL.ks[__t.NL.i]]; return [...x.ms, ...(x.lh || [])]; });
  const nl_w0 = await nl_want(); await nl_key(nl_w0[0] + 2); const nl1 = await nl_look();
  check('a wrong key is marked on the music, with the key played, and the music stays on that note', nl1.i === 0 && nl1.rwr === 1 && nl1.rpt.some(t => /^✗ [A-G]/.test(t)) && nl1.st === 'notes', JSON.stringify(nl1));
  for (const m of nl_w0) await nl_key(m); const nl2 = await nl_look();
  check('the right key clears the mark and moves on', nl2.i === 1 && nl2.rwr === 0 && nl2.cur === nl2.k0 && /That's it/.test(nl2.raw), JSON.stringify(nl2));
  const nl_tap = i => page.evaluate(i => { const k = __t.NL.ks[i], b = __t.NL.o.pg.its[k].b, g = [...document.querySelectorAll('#fpsvg .it')].find(e => Math.abs(+e.dataset.b - b) < 1e-6); g?.querySelector('.nh')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!g; }, i);
  await page.keyboard.press('ArrowRight'); const nv1 = await nl_look(); await page.keyboard.press('ArrowLeft'); const nv2 = await nl_look(); const nv3t = await nl_tap(3); const nv3 = await nl_look();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); const nv4 = await nl_look();
  check('moving around the song: the arrow keys and tapping a note in the music move the cursor there, without playing', nv1.i === 2 && nv1.cur === nv1.k0 && nv2.i === 1 && nv3t && nv3.i === 3 && nv3.cur === nv3.k0 && nv4.i === 1 && nv4.st === 'notes', JSON.stringify([nv1.i, nv2.i, nv3.i, nv4.i]));
  for (let q = 0; q < 200 && (await page.evaluate(() => __t.NL.st)) === 'notes'; q++) for (const m of await nl_want()) await nl_key(m);
  const nl3 = await nl_look(), nl3s = await page.evaluate(() => __t.nlGet()['buns-r']);
  await sleep(250); const nlbk = await page.evaluate(() => ({ next: document.querySelector('#fnext').dataset.mk, again: document.querySelector('#fagain').dataset.mk, song: document.querySelector('#fsong').dataset.mk || null, all: [...document.querySelectorAll('[data-mk]')].map(b => (b.id || b.textContent.trim().slice(0, 12)) + ':' + b.dataset.mk), dlg: [...document.querySelectorAll('dialog[open]')].map(d => d.id), mend: !!document.querySelector('#mend'), usb: __t.MIDI, n: __t.NL?.st }));
  check('black keys (20.4): when Learn stops for a click, only the buttons of its box carry keys, each a different one; the play bar does not', nlbk.all.length >= 2 && nlbk.all.length <= 4 && new Set(nlbk.all.map(x => x.split(':').pop())).size === nlbk.all.length && !nlbk.song, JSON.stringify(nlbk));
  check('the whole song with one slip is over 90%: notes mastered (★), and the tempo step is next', nl3.N >= 10 && nl3.st === 'ndone' && nl3s.n >= 90 && !nl3.next[0] && /Tempo/.test(nl3.next[1]) && !nl3.again[0] && /Notes again/.test(nl3.again[1]) && /Notes mastered/.test(nl3.raw), JSON.stringify([nl3, nl3s]));
  const nl_play = () => page.evaluate(([id]) => { const w = __t.NL.win, its = __t.NL.o.pg.its, AC = __t.AC; w.ks.forEach(k => { const ms = [...its[k].ms, ...its[k].lh], t = w.start + (its[k].b - w.s0) * w.spb;
    setTimeout(() => { ms.forEach(m => __midi.send(id, [0x90, m, 80])); setTimeout(() => ms.forEach(m => __midi.send(id, [0x80, m, 0])), 90); }, Math.max(0, (t - AC.currentTime) * 1000 + 15)); }); return w.ks.length; }, [k1]);
  await page.click('#fnext'); await sleep(100); const nl4 = await nl_look();
  check('step 2, the tempo: the metronome comes on by itself, a count-in, two lines at a time', nl4.st === 'tplay' && nl4.force && nl4.sys === Math.min(2, nl4.ln) && /step 2: tempo/.test(nl4.p) && nl4.next[0] && nl4.again[0], JSON.stringify(nl4));
  await nl_play(); await T.until(() => __t.NL.st === 'tplay' && __t.AC.currentTime > __t.NL.win.start + __t.NL.win.spb, 10000);
  const nl_cur = await T.until(() => { const r = document.querySelector('#nlcur'); return r && !r.hasAttribute('display') && +r.getAttribute('x') > 0; }, 3000);
  check('while the lines are played, a cursor moves with the beat', nl_cur);
  for (let q = 0; q < 12; q++) { await T.until(() => __t.NL.st === 'trep', 30000); const r = await page.evaluate(() => { const r = __t.NL.res[__t.NL.L]; return { on: r.on, n: r.nE, fin: /Finish/.test(document.querySelector('#fnext').textContent) }; });
    if (r.on !== r.n) { check('every note right and on time is judged so', false, JSON.stringify(r)); break; } await page.click('#fnext'); await sleep(100); if (r.fin) break; await nl_play(); }
  const nl5 = await nl_look(), nl5s = await page.evaluate(() => __t.nlGet()['buns-r']);
  check('played in time to the end: tempo mastered (★★), kept for this player', nl5.st === 'tdone' && nl5s.t >= 90 && /Tempo mastered/.test(nl5.raw) && !nl5.force && nl5.next[0] && !nl5.again[0], JSON.stringify([nl5, nl5s]));
  /* the tempo step waits for a note that is not played, or played wrong, then goes on with the beat */
  await page.click('#fagain'); await T.until(() => __t.NL.st === 'tplay', 3000);
  const wk0 = await page.evaluate(() => { const w = __t.NL.win, k = w.ks[0], its = __t.NL.o.pg.its; return { k, want: [...its[k].ms, ...its[k].lh] }; });
  const wtHold = await T.until(() => !!__t.NL.hold, 15000);
  const wt1 = await page.evaluate(() => ({ hold: __t.NL.hold?.k, mh: __t.MT.hold, raw: __t.RAW, x: document.querySelector('#nlcur')?.getAttribute('x'), mk: __t.MT.k })); await sleep(600);
  const wt1b = await page.evaluate(() => ({ x: document.querySelector('#nlcur')?.getAttribute('x'), mk: __t.MT.k, st: __t.NL.st }));
  check('step 2 waits: the first note not played, the cursor and the metronome stop on it', wtHold && wt1.hold === wk0.k && wt1.mh && /music waits/.test(wt1.raw) && wt1b.x === wt1.x && wt1b.mk === wt1.mk && wt1b.st === 'tplay', JSON.stringify([wt1, wt1b]));
  const wbad = wk0.want[0] + (wk0.want.includes(wk0.want[0] + 1) ? 2 : 1); await nl_key(wbad);
  const wt2 = await page.evaluate(() => ({ hold: !!__t.NL.hold, rwr: document.querySelectorAll('#fpsvg .rwr').length }));
  for (const m of wk0.want) await send([0x90, m, 80]); await sleep(60); for (const m of wk0.want) await send([0x80, m, 0]); await sleep(60);
  const wt3 = await page.evaluate(() => ({ hold: !!__t.NL.hold, mh: __t.MT.hold, off: __t.NL.off, raw: __t.RAW }));
  check('a wrong key while it waits is marked; the right key starts the beat again from there', wt2.hold && wt2.rwr === 1 && !wt3.hold && !wt3.mh && wt3.off > 0.3 && /Keep going/.test(wt3.raw), JSON.stringify([wt2, wt3]));
  await page.evaluate(([id]) => { const w = __t.NL.win, its = __t.NL.o.pg.its, AC = __t.AC, off = __t.NL.off; w.ks.slice(1).forEach(k => { const ms = [...its[k].ms, ...its[k].lh], t = w.start + off + (its[k].b - w.s0) * w.spb;
    setTimeout(() => { ms.forEach(m => __midi.send(id, [0x90, m, 80])); setTimeout(() => ms.forEach(m => __midi.send(id, [0x80, m, 0])), 90); }, Math.max(0, (t - AC.currentTime) * 1000 + 15)); }); }, [k1]);
  await T.until(() => __t.NL.st === 'trep', 30000);
  const wt4 = await page.evaluate(k => { const r = __t.NL.res[__t.NL.L]; return { st: __t.NL.st, on: r?.on, nE: r?.nE, r0: r?.rep[k], tempo: r?.tempo }; }, wk0.k);
  check('the line is judged: the note it waited on is wrong (with the key played), the rest right and on time', wt4.st === 'trep' && wt4.on === wt4.nE - 1 && wt4.r0?.w === 'wrong' && !wt4.tempo, JSON.stringify(wt4));
  await nl_tap(2); const nv5 = await nl_look();
  check('after a step, tapping a note goes back to the notes step on that note', nv5.st === 'notes' && nv5.i === 2 && nv5.cur === nv5.k0 && /Back to the notes/.test(nv5.raw), JSON.stringify(nv5));
  await stopRun(); await shelfOpen();
  await songShow('buns', 'r'); const nl6 = await page.evaluate(() => ({ star: document.querySelector('#spb .sgn[data-id="buns"]').closest('.sg2').querySelector('.lst')?.textContent, nl: __t.NL.o, lit: document.querySelectorAll('#kb .insong').length }));
  check('the shelf shows ★★ for it; Stop song put the lit keys back', /★★/.test(nl6.star) && !nl6.nl && !nl6.lit, JSON.stringify(nl6));
  await toMap(); await page.click('#goJam'); await T.until(() => !!__t.G?.picked);
  /* how many keys the piano on the screen shows (in Free play) */
  const ks_look = () => page.evaluate(() => ({ n: document.querySelectorAll('#kb [data-m]').length, lo: Math.min(...[...document.querySelectorAll('#kb [data-m]')].map(e => +e.dataset.m)), b: document.querySelector('#fkeys').textContent, ls: localStorage.getItem('apond.keys') }));
  const ks = []; for (let q = 0; q < 4; q++) { await more(); await page.click('#fkeys'); await sleep(450); ks.push(await ks_look()); }
  check('the keys button picks 44, 49, 88, then 32 keys, kept on this device', ks.map((k, q) => k.n + '@' + (q < 3 ? k.lo : '') + ':' + k.b + ':' + k.ls).join() === '44@36:44 keys:44,49@36:49 keys:49,88@21:88 keys:88,32@:32 keys:32', JSON.stringify(ks));
  /* the metronome */
  await page.click('#fmet'); const mt0 = await page.evaluate(() => ({ on: __t.MT.on, k: __t.MT.k, p: document.querySelector('#fmet').getAttribute('aria-pressed') })); await sleep(1600);
  const mt1 = await page.evaluate(() => __t.MT.k); await page.click('#fmet'); const mt2 = await page.evaluate(() => ({ on: __t.MT.on, k: __t.MT.k })); await sleep(700); const mt3 = await page.evaluate(() => __t.MT.k);
  check('Metronome: on, it ticks at the speed (about 2 beats in 1.6 s at 100); off, it stops', mt0.on && mt0.p === 'true' && mt1 - mt0.k >= 2 && mt1 - mt0.k <= 4 && !mt2.on && mt3 === mt2.k, JSON.stringify([mt0, mt1, mt2, mt3]));
  /* Sight reading: the course */
  await page.evaluate(() => localStorage.removeItem('apond.sight.' + __t.P.id));
  await lessons();
  const sr0 = await page.evaluate(() => { const c = [...document.querySelectorAll('#spb [data-a="srl"]')].filter(b => !/^r/.test(b.dataset.id)); return { n: c.length, L: __t.SRL.length, open: c.filter(b => !b.disabled).map(b => b.dataset.id), start: !!document.querySelector('#spb [data-a="sr"]'), place: !!document.querySelector('#spb [data-a="srplace"]'),
    bad: __t.SRL.filter(L => L.pool && L.pool.some(m => m < 48 || m > 79)).map(L => L.id) }; });
  check('Sight reading: a course of 24 lessons in 7 units on the shelf, only the first open, a Start and a placement check, every note in the 32 keys', sr0.n === 24 && sr0.L === 24 && sr0.open.join() === '1.1' && sr0.start && sr0.place && !sr0.bad.length, JSON.stringify(sr0));
  await page.click('#spb [data-a="sr"]'); await sleep(150);
  const sr_look = () => page.evaluate(() => ({ id: __t.SR.L?.id, kind: __t.SR.kind, st: __t.SR.st, ci: __t.SR.ci, want: __t.SR.cards[__t.SR.ci], lit: [...document.querySelectorAll('#kb .insong')].map(e => +e.dataset.m), glow: [...document.querySelectorAll('#kb .next')].map(e => +e.dataset.m), gh: document.querySelectorAll('#fpsvg ellipse.gh').length, rwr: document.querySelectorAll('#fpsvg .rwr').length, gr: document.querySelectorAll('#fpsvg .nh.gr').length, nh: document.querySelectorAll('#fpsvg .nh').length, cur: !!document.querySelector('#fpsvg #pgcur') && !!document.querySelector('#fpsvg .it.cu'), p: document.querySelector('#fwp').textContent, raw: __t.RAW, next: [document.querySelector('#fnext').hidden, document.querySelector('#fnext').textContent], cards: __t.SR.cards }));
  const sr1 = await sr_look();
  check('1.1 is one long run, like a typing lesson: over 40 notes, only Middle C and treble G, on the page with the cursor on the first, the two keys lit', sr1.id === '1.1' && sr1.kind === 'flash' && sr1.st === 'card' && sr1.nh >= 8 && sr1.cur && sr1.lit.sort().join() === '60,67' && sr1.cards.length >= 44 && sr1.cards.every(m => m === 60 || m === 67) && new RegExp('note 1 of ' + sr1.cards.length).test(sr1.p) && sr1.cards.every((m, i) => i < 2 || m !== sr1.cards[i - 1] || m !== sr1.cards[i - 2]), JSON.stringify(sr1));
  const sr_w = sr1.want, sr_x = sr_w === 60 ? 67 : 60; await nl_key(sr_x); const sr2 = await sr_look();
  check('a wrong key: a red ring, and the key played drawn as a faded red note; no glow yet', sr2.st === 'card' && sr2.rwr === 1 && sr2.gh === 1 && !sr2.glow.length, JSON.stringify(sr2));
  await nl_key(sr_w + 12); const sr3 = await sr_look();
  check('the right letter in the wrong octave says so, and the right key glows', sr3.glow.join() === String(sr_w) && /Right letter, wrong octave! .* too high: play the [CG] lower down/.test(sr3.raw), JSON.stringify(sr3));
  await nl_key(sr_w); const sr4 = await sr_look();
  check('the right key turns the note green, with a chime, and the cursor is on the next note at once (no pause)', sr4.st === 'card' && sr4.ci === sr1.ci + 1 && sr4.gr === 1 && !sr4.glow.length, JSON.stringify(sr4));
  for (let q = 0; q < 4; q++) { const s = await sr_look(); await nl_key(s.want); await sleep(60); } const sr4b = await sr_look();
  check('as it goes: how many are right and the notes a minute', /note 6 of \d+ · 80% right · \d+ notes a minute/.test(sr4b.p), sr4b.p);
  const sr_cards = async () => { for (let q = 0; q < 300; q++) { const s = await sr_look(); if (s.st === 'done') return s; if (s.st === 'card') await nl_key(s.want); await sleep(120); } return sr_look(); };
  const sr5 = await sr_cards(), sr5s = await page.evaluate(() => __t.srGet().les['1.1']);
  check('one miss in the whole run passes it (90% or more), with the notes a minute; one more pass masters it', sr5.st === 'done' && sr5s.runs === 1 && sr5s.pass === 1 && new RegExp((sr1.cards.length - 1) + ' of ' + sr1.cards.length + ' right the first time, \\d+ notes a minute').test(sr5.raw) && sr5s.npm > 0 && /One more pass/.test(sr5.raw) && !sr5.next[0] && /Next run/.test(sr5.next[1]), JSON.stringify([sr5, sr5s]));
  await page.click('#fnext'); await sleep(150); const sr6a = await sr_look(); const sr6 = await sr_cards(), sr6s = await page.evaluate(() => { const S = __t.srGet(); return { e: S.les['1.1'], streak: S.streak, miss: S.miss, rec: S.notes }; });
  check('a second pass masters the lesson: stars, the next lesson named, a day streak; the miss is kept for review; letters fade on the second run', sr6.st === 'done' && sr6s.e.pass === 2 && /Lesson mastered! ★★★/.test(sr6.raw) && /Next: 1.2/.test(sr6.raw) && sr6s.streak === 1 && sr6s.miss[sr_w] === 1 && sr6s.rec[sr_w]?.b === 1 && sr6s.rec[sr_w].n >= 10 && /Next lesson/.test(sr6.next[1]) && sr6a.lit.length === 2, JSON.stringify([sr6, sr6s]));
  /* steps and skips: short patterns read at the player's pace, the next one straight after (no playback pause, Yan 12/24) */
  await send([0x90, 36, 80]); await sleep(60); await send([0x80, 36, 0]); await sleep(60); const srOct = await page.evaluate(() => ({ lo: __t.FP.lo, n: document.querySelectorAll('#kb [data-m]').length }));
  check('sight reading never moves the piano on the screen, even for a key outside it (the selected piano: C3 to G5 on 32 keys, 21.1)', srOct.lo === 48 && srOct.n === 32, JSON.stringify(srOct));
  await page.evaluate(() => __t.srLesson('2.1', true)); await sleep(150);
  const sr7 = await sr_look(), p21 = [53, 59, 60, 62, 64, 65, 67], srD1 = sr7.cards.slice(0, Math.round(sr7.cards.length / 3));
  check('2.1 E and F: the run first drills the two new notes against the note next to them, then mixes in all seven notes learned so far', srD1.every(m => [62, 64, 65].includes(m)) && srD1.filter(m => m === 64 || m === 65).length >= srD1.length / 2 && sr7.cards.every(m => p21.includes(m)) && new Set(sr7.cards.slice(srD1.length)).size >= 5 && sr7.lit.length === 7 && /New notes: E \(treble\) and F \(treble\)/.test(sr7.raw), JSON.stringify([sr7.cards, sr7.raw]));
  for (let q = 0; q < 30; q++) { const s = await sr_look(); await nl_key(s.want); } const sr7b = await sr_look();
  check('no stop between lines: 30 notes on, the cursor is on the next note with the page turned to it', sr7b.st === 'card' && sr7b.ci === 30 && sr7b.cur, JSON.stringify(sr7b));
  const wk = await page.evaluate(() => { const L = __t.SRL.find(L => L.id === '2.2'), share = () => { let c = 0, N = 0; for (let q = 0; q < 30; q++) { const s = __t.srStream(L); c += s.ms.filter(m => m === 59).length; N += s.ms.length; } return c / N; };
    const S = __t.srGet(), keep = JSON.stringify(S); S.notes = {}; S.miss = {}; localStorage.setItem('apond.sight.' + __t.P.id, JSON.stringify(S)); const before = share();
    S.notes = { 59: { n: 10, b: 6, k: 4, t: 8 } }; localStorage.setItem('apond.sight.' + __t.P.id, JSON.stringify(S)); const after = share(); return { before: +before.toFixed(3), after: +after.toFixed(3) }; });
  check('a weak note (missed often) comes back much more often in the next runs', wk.after > 2 * wk.before && wk.after > .15, JSON.stringify(wk));
  await stopRun(); await lessons(); const wkb = await page.evaluate(() => !!document.querySelector('#spb [data-a="srweak"]'));
  await page.click('#spb [data-a="srweak"]'); await sleep(150); const wk2 = await sr_look();
  check('Weak notes on the shelf: a practice run that drills the weak note first', wkb && wk2.id === 'W' && wk2.cards.length >= 44 && wk2.cards.slice(0, 16).filter(m => m === 59).length >= 4 && /Practice: the notes to work on \(B \(bass\)/.test(wk2.raw), JSON.stringify([wkb, wk2.cards.slice(0, 16), wk2.raw]));
  const sr_nl = () => page.evaluate(() => ({ st: __t.NL.st, sr: !!__t.NL.sr, o: __t.NL.o?.id, srst: __t.SR.st, pi: __t.SR.pi, parts: __t.SR.parts, notes: __t.NL.o ? __t.NL.o.st.flatMap(x => x.ms) : [], pb: !!__t.PB.ev, p: document.querySelector('#fwp').textContent, raw: __t.RAW, lit: document.querySelectorAll('#kb .insong').length }));
  if (0) check('2.1: a fresh pattern from Middle C, by step, inside C to G, part 1 of 4, keys lit', sr7.sr && sr7.st === 'notes' && sr7.notes[0] === 60 && sr7.notes.every(m => [60, 62, 64, 65, 67].includes(m)) && sr7.notes.every((m, i) => !i || Math.abs([60, 62, 64, 65, 67].indexOf(m) - [60, 62, 64, 65, 67].indexOf(sr7.notes[i - 1])) <= 2) && sr7.lit === 5 && /part 1 of 4/.test(sr7.p), JSON.stringify(sr7));
  if (0) { const sr7 = {};
  const sr_pat = async () => { for (let q = 0; q < 60; q++) { if ((await page.evaluate(() => __t.NL.st)) !== 'notes') break; for (const m of await nl_want()) await nl_key(m); } };
  await sr_pat(); const sr8t = Date.now(); const sr8 = await sr_nl();
  check('after the pattern is read, nothing is played back', !sr8.pb && sr8.srst !== 'listen', JSON.stringify(sr8));
  await T.until(() => __t.NL.st === 'notes' && __t.SR.pi === 1, 15000); const sr8w = Date.now() - sr8t, sr9 = await sr_nl();
  check('the next pattern, part 2 of 4, is ready to play within half a second', sr9.pi === 1 && /part 2 of 4/.test(sr9.p) && sr8w < 600, sr8w + ' ms');
  for (let q = 0; q < 3; q++) { await sr_pat(); await T.until(() => __t.SR.st === 'done' || (__t.NL.st === 'notes' && __t.SR.st === 'play'), 15000); }
  const sr10 = await sr_nl(), sr10s = await page.evaluate(() => __t.srGet().les['2.1']);
  check('four patterns all right: the run passes', sr10.srst === 'done' && sr10s.pass === 1 && /notes right the first time/.test(sr10.raw), JSON.stringify([sr10, sr10s])); }
  /* rhythm: tapped on any key with the metronome */
  await page.evaluate(() => __t.srLesson('4.1', true)); await sleep(150);
  const sr11 = await page.evaluate(() => ({ st: __t.NL.st, any: __t.NL.any, force: __t.MT.force, lit: document.querySelectorAll('#kb .insong').length, nl: document.querySelectorAll('#fpsvg .nl').length }));
  check('4.1 rhythm: the metronome comes on, any key counts, no letters, no lit keys', sr11.st === 'tplay' && sr11.any && sr11.force && !sr11.lit && !sr11.nl, JSON.stringify(sr11));
  await page.evaluate(([id]) => { const w = __t.NL.win, its = __t.NL.o.pg.its, AC = __t.AC; w.ks.forEach(k => { const t = w.start + (its[k].b - w.s0) * w.spb;
    setTimeout(() => { __midi.send(id, [0x90, 50, 80]); setTimeout(() => __midi.send(id, [0x80, 50, 0]), 90); }, Math.max(0, (t - AC.currentTime) * 1000 + 15)); }); }, [k1]);
  await T.until(() => __t.SR.st === 'done', 60000); const sr12 = await page.evaluate(() => ({ e: __t.srGet().les['4.1'], raw: __t.RAW }));
  check('tapping the rhythm on time on a different key passes, 8 bars in one go', sr12.e?.pass === 1 && /notes tapped on time/.test(sr12.raw), JSON.stringify(sr12));
  /* timed sight reading: a long run that rolls on, line after line, after one count-in (Yan 12/25) */
  await page.evaluate(() => { __t.srLesson('5.1', true); __t.spdSet(200); __t.srLesson('5.1', true); });
  const tl0 = await page.evaluate(() => { const w = __t.NL.win, o = __t.NL.o; return { bars: Math.round(o.st.reduce((a, x) => a + x.d, 0) / 4), whole: w.ks.length === o.st.filter(x => x.ms.length).length, lines: __t.NL.lay.lines.length, L: __t.NL.L }; });
  const tlT = await T.until(() => __t.NL.st === 'tplay' && __t.NL.L >= 1, 30000); const tl1 = await page.evaluate(() => ({ st: __t.NL.st, L: __t.NL.L, cnt: document.querySelector('#cibig')?.textContent || '', played: __t.AC.currentTime > __t.NL.win.start }));
  check('5.1 in time: 12 bars played in one go after one count-in; the page turns by itself while the music goes on', tl0.bars === 12 && tl0.whole && tl0.lines >= 2 && tl0.L === 0 && tlT && tl1.st === 'tplay' && tl1.played && !/^\d$/.test(tl1.cnt), JSON.stringify([tl0, tl1]));
  await page.evaluate(() => __t.spdSet(0));
  /* the main menu (Yan 12/24): Sight reading and Rhythm buttons open their course; the Rhythm course runs like unit 4 */
  await page.click('#back'); await T.until(() => __t.SCREEN === 'map');
  await page.click('#goRh'); await T.until(() => document.querySelector('#sp').open && __t.G && __t.G.free);
  const rh0 = await page.evaluate(() => ({ t: document.querySelector('#spt').textContent, n: document.querySelectorAll('#spb [data-a="srl"]').length, open: [...document.querySelectorAll('#spb [data-a="srl"]:not([disabled])')].map(b => b.dataset.id), songs: document.querySelectorAll('#spb [data-a="listen"]').length, start: document.querySelector('#spb [data-a="rh"]')?.textContent }));
  check('main menu: Rhythm opens free play with only the rhythm course: 15 lessons, the first open', rh0.t === 'Rhythm' && rh0.n === 15 && rh0.open.join() === 'r1.1' && !rh0.songs && /Start/.test(rh0.start), JSON.stringify(rh0));
  await page.click('#spb [data-a="rh"]'); await T.until(() => __t.NL.st === 'tplay', 5000);
  const rh1 = await page.evaluate(() => ({ id: __t.SR.L?.id, any: __t.NL.any, force: __t.MT.force, p: document.querySelector('#fwp').textContent, d: [...new Set(__t.NL.o.st.map(x => x.d))] }));
  check('Rhythm 1.1: steady quarter notes, tapped on any key with the metronome', rh1.id === 'r1.1' && rh1.any && rh1.force && /^Rhythm · 1\.1 Quarter notes on the beat/.test(rh1.p) && rh1.d.join() === '1', JSON.stringify(rh1));
  await page.evaluate(([id]) => { const w = __t.NL.win, its = __t.NL.o.pg.its, AC = __t.AC; w.ks.forEach(k => { const t = w.start + (its[k].b - w.s0) * w.spb;
    setTimeout(() => { __midi.send(id, [0x90, 57, 80]); setTimeout(() => __midi.send(id, [0x80, 57, 0]), 90); }, Math.max(0, (t - AC.currentTime) * 1000 + 15)); }); }, [k1]);
  await T.until(() => __t.SR.st === 'done', 30000); const rh2 = await page.evaluate(() => ({ e: __t.srGet().les['r1.1'], raw: __t.RAW, next: document.querySelector('#fnext').textContent }));
  check('on time: the rhythm run passes and counts toward the lesson', rh2.e?.pass === 1 && /^1\.1 Quarter notes on the beat, run 1: .*notes tapped on time/.test(rh2.raw) && /Next run/.test(rh2.next), JSON.stringify(rh2));
  /* Yan 12/25: several silent beats before the first note, in every rhythm lesson, again on a retry, slow and fast, and in timed sight reading */
  const ciA = await page.evaluate(() => { const AC = __t.AC, out = [], chk = id => { const w = __t.NL.win, o = __t.NL.o, B = Math.ceil(o.pg.B), due = w.start + (o.pg.its[w.ks[0]].b - w.s0) * w.spb, lead = due - AC.currentTime, need = __t.CI_READY + __t.CI_BARS * B * w.spb;
      return { id, bpm: Math.round(60 / w.spb), lead: +lead.toFixed(2), beats: +((lead - __t.CI_READY) / w.spb).toFixed(1), tick: Math.abs(__t.MT.next - (due - __t.CI_BARS * B * w.spb)) < .03, ok: lead >= need - .1 && __t.MT.next > AC.currentTime + __t.CI_READY - .2 }; };
    for (const L of __t.RHL) { __t.srLesson(L.id, true); out.push(chk(L.id)); }
    __t.srLesson('r1.1', true); out.push(chk('r1.1 again'));
    __t.srLesson('r1.2', true); const mod = Math.round(60 / __t.NL.win.spb); __t.spdSet(160); __t.srLesson('r1.2', true); out.push({ ...chk('r1.2 fast'), retry: Math.round(60 / __t.NL.win.spb) === 160 && mod === 108 }); __t.spdSet(0);
    for (const id of ['5.1', '6.2']) { __t.srLesson(id, true); out.push(chk(id)); }
    return out; });
  const ciBad = ciA.filter(x => !x.ok || !x.tick || x.beats < 5.9 || x.retry === false);
  check('every rhythm lesson (and retries, fast tempo, timed sight reading): 2.5 s of quiet "Get ready", then two whole bars counted before the first note', ciA.length === 19 && !ciBad.length, JSON.stringify(ciBad.length ? ciBad : ciA.map(x => x.id + ':' + x.beats + 'b/' + x.lead + 's')));
  await page.evaluate(() => __t.srLesson('r1.1', true));
  const ciB = await page.evaluate(async () => { const AC = __t.AC, w = __t.NL.win, B = 4, c0 = w.start - 2 * B * w.spb, e = () => document.querySelector('#cibig')?.textContent || '', at = t => new Promise(r => { const f = () => AC.currentTime >= t ? r() : requestAnimationFrame(f); f(); });
    const s = [e()]; await at(c0 + .1); s.push(e()); await at(c0 + 3.1 * w.spb); s.push(e()); await at(c0 + B * w.spb + .1); s.push(e(), __t.NL.st); await at(w.start + .1); s.push(e()); await at(w.start + .8); s.push(e()); return s; });
  check('the count is big over the music: "Get ready…", then 1 2 3 4, 1 2 3 4, then "Tap!"', ciB.join('|') === 'Get ready…|1|4|1|tplay|Tap!|', JSON.stringify(ciB));
  await page.click('#back'); await T.until(() => __t.SCREEN === 'map');
  await page.click('#goSR'); await T.until(() => document.querySelector('#sp').open);
  const sm0x = await page.evaluate(() => ({ t: document.querySelector('#spt').textContent, n: document.querySelectorAll('#spb [data-a="srl"]').length, rh: !!document.querySelector('#spb [data-a="rh"]') }));
  check('main menu: Sight reading opens its course on its own', sm0x.t === 'Sight reading' && sm0x.n === 24 && !sm0x.rh, JSON.stringify(sm0x));
  await page.click('#spx'); check('main menu: Sight reading closed goes back to the map, not Free play (15.4)', await T.until(() => __t.SCREEN === 'map')); await shelfOpen();
  const sp2 = await page.evaluate(() => ({ t: document.querySelector('#spt').textContent, sr: !!document.querySelector('#spb [data-a="sr"]'), rh: !!document.querySelector('#spb [data-a="rh"]'), songs: document.querySelectorAll('#spb .sgn').length }));
  check('the Songs button shows songs only (14.2): no courses', sp2.t === 'Songs' && !sp2.sr && !sp2.rh && sp2.songs >= 6, JSON.stringify(sp2));
  const sp3 = []; for (const c of ['sr', 'rh']) { await lessons(c); sp3.push(await page.evaluate(() => ({ sr: !!document.querySelector('#spb [data-a="sr"]'), rh: !!document.querySelector('#spb [data-a="rh"]'), casc: !!document.querySelector('#spb [data-a="cascade"]'), n: document.querySelectorAll('#spb [data-a="srl"]').length, songs: document.querySelectorAll('#spb .sgn,#spb [data-a="listen"]').length }))); }
  check('main menu: Sight reading (with Cascade) and Rhythm each open their own course; no songs (Lessons is gone, 16.1)', sp3[0].sr && !sp3[0].rh && sp3[0].casc && sp3[0].n === 24 && sp3[1].rh && !sp3[1].sr && !sp3[1].casc && sp3[1].n >= 10 && !sp3[0].songs && !sp3[1].songs, JSON.stringify(sp3));
  await page.click('#spx');
  /* key signatures, read-ahead, hands together */
  await page.evaluate(() => __t.srLesson('7.2', true)); await sleep(150);
  const sr13 = await page.evaluate(() => ({ ks: [...document.querySelectorAll('#fpsvg .ksig')].map(e => e.dataset.a || e.textContent), acc: [...document.querySelectorAll('#fpsvg .acc:not(.ksig),#fpsvg .accp:not(.ksig)')].length,      /* 20.6: sharps and flats are drawn in lines (.accp, the sign in data-a) */ notes: __t.NL.o.st.flatMap(x => x.ms) }));
  check('7.2 G major: the key signature shows F sharp, and the notes carry no sharp signs', sr13.ks.length >= 2 && sr13.ks.every(t => t === '♯') && !sr13.acc && sr13.notes.every(m => [66, 67, 69, 71, 72, 74].includes(m)), JSON.stringify(sr13));
  await page.evaluate(() => __t.srLesson('7.1', true)); await sleep(150);
  const sr14 = await page.evaluate(() => __t.NL.o.st.filter(x => x.lh?.length).map(x => x.lh[0]));
  check('7.1 hands together: a left-hand note in each bar', sr14.length >= 3 && sr14.every(m => m === 48 || m === 55), JSON.stringify(sr14));
  await page.evaluate(() => __t.srLesson('6.1', true)); await T.until(() => __t.NL.st === 'tplay' && __t.AC.currentTime > __t.NL.win.start + 0.3, 15000); await sleep(200);
  const sr15 = await page.evaluate(() => [...document.querySelectorAll('#fpsvg .it')].map(e => e.style.opacity));
  check('6.1 read ahead: bars still to come are hidden until just before they are needed', sr15.some(o => o === '0') && sr15.some(o => o === '1'), JSON.stringify(sr15));
  /* placement check */
  await stopRun(); await page.evaluate(() => localStorage.removeItem('apond.sight.' + __t.P.id));
  await lessons(); await page.click('#spb [data-a="srplace"]'); await sleep(150);
  const sr16a = await sr_look(); const sr16 = await sr_cards(), sr16s = await page.evaluate(() => { const S = __t.srGet(); return { placed: S.placed, done: Object.keys(S.les).filter(k => S.les[k].pass >= 2) }; });
  check('placement: 12 notes with no help, all right skips to unit 4', sr16a.lit.length === 0 && /note 1 of 12/.test(sr16a.p) && sr16.st === 'done' && sr16s.placed && sr16s.done.length === 12 && /start at 4.1/.test(sr16.raw) && /Start/.test(sr16.next[1]), JSON.stringify([sr16a.p, sr16, sr16s]));
  await page.click('#fnext'); await sleep(150); const sr17 = await sr_look();
  check('Start then goes to the first lesson not mastered', sr17.id === '4.1', JSON.stringify(sr17));
  await stopRun(); const sr18 = await page.evaluate(() => ({ L: __t.SR.L, nl: __t.NL.o, smv: document.body.classList.contains('smv'), lit: document.querySelectorAll('#kb .insong').length }));
  check('Stop song ends the lesson and puts the keys back', !sr18.L && !sr18.nl && !sr18.smv && !sr18.lit, JSON.stringify(sr18));
  /* Cascade (14.0): the speed rules with a simulated good player and a struggling one, worked note by note */
  const csL = await page.evaluate(() => {
    const K = 'apond.cascade.' + __t.P.id, SK = 'apond.sight.' + __t.P.id, sk = localStorage.getItem(SK); localStorage.setItem(K, JSON.stringify({ known: [60], npm: 20, ses: 0 }));
    __t.csStart(); const C = __t.CS; C.on = false; cancelAnimationFrame(C.raf);
    const run = (pat, N) => { const tg = [C.tgt], ln = []; for (let i = 0; i < N; i++) { const k0 = C.known.length; __t.csRes({ m: C.known[i % C.known.length] }, pat(i), 1.5); if (C.known.length > k0) ln.push(i); tg.push(C.tgt); } return { tg, ln }; };
    const ratios = tg => tg.slice(1).map((t, i) => t / tg[i]).filter(r => Math.abs(r - 1) > 1e-9);
    const reset = () => Object.assign(C, { A: { ...C.A, nt: {} }, known: [60], npm: 20, tgt: 20, base: 20, run: 0, bad: 0, streak: 0, hold: 0, cool: 0, since: 0, hist: [], newM: null, force: null });
    const gd = run(() => true, 400), gr = ratios(gd.tg);
    const good = { max: +Math.max(...gd.tg).toFixed(3), up: +Math.max(...gr).toFixed(4), firstUp: gd.tg.findIndex(t => t > 20), learn: gd.ln, gaps: gd.ln.slice(1).map((x, i) => x - gd.ln[i]),
      hold: gd.ln.every(i => gd.tg.slice(i + 1, i + 17).every(t => t === gd.tg[i + 1])), order: C.known.slice(0, 9).join() };
    reset(); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const bd = run(() => rnd() < .5, 200), br = ratios(bd.tg);
    const bad = { min: +Math.min(...bd.tg).toFixed(3), end: +bd.tg.at(-1).toFixed(3), down: +Math.min(...br).toFixed(4), learned: C.known.length - 1, firstDown: bd.tg.findIndex(t => t < 20) };
    reset(); const wr = run(() => false, 80); bad.floor = Math.min(...wr.tg); bad.stepsToFloor = wr.tg.indexOf(14);
    reset(); const mx = run(i => i % 10 != 9, 300); const mid = { min: +Math.min(...mx.tg).toFixed(3), max: +Math.max(...mx.tg).toFixed(3), learned: C.known.length - 1 };
    reset(); C.base = 70; C.tgt = C.npm = 71.5; run(() => true, 40); const top = C.tgt;
    C.on = true; __t.csStop(); localStorage.removeItem(K); sk == null ? localStorage.removeItem(SK) : localStorage.setItem(SK, sk);
    return { good, bad, mid, top };
  });
  check('Cascade, good player: speeds up only after 8 right in a row, by 2% at a time (20 → 20.4 notes a minute), never more than 15% above where the session started', csL.good.firstUp === 8 && csL.good.up <= 1.0201 && csL.good.max <= 23.0001 && csL.good.max >= 22.9, JSON.stringify(csL.good));
  check('Cascade, good player: one new note at a time in a beginner\'s order (D, E, G, F, A, B, high C, then the bass clef), at least 16 bubbles apart and only when 11 of the last 12 were right, with no speed change for 16 notes after each (15.2)', csL.good.learn.length >= 8 && csL.good.learn[0] >= 16 && csL.good.gaps.every(g => g >= 16) && csL.good.hold && csL.good.order === '60,62,64,67,65,69,71,72,59', JSON.stringify(csL.good));
  check('Cascade, struggling player (half wrong): slows by 3% at a time after 3 wrong in a row, no new notes', csL.bad.down >= 0.9699 && csL.bad.end < 20 && csL.bad.learned === 0 && csL.bad.firstDown > 0, JSON.stringify(csL.bad));
  check('Cascade, all wrong: the speed stops at 14 notes a minute and goes no lower', csL.bad.floor === 14 && csL.bad.stepsToFloor > 30, JSON.stringify(csL.bad));
  check('Cascade, 9 in 10 right: the speed only moves a little (within 20 ± 15%)', csL.mid.min >= 17 && csL.mid.max <= 23.0001, JSON.stringify(csL.mid));
  check('Cascade: a player starts on three notes (C, D, E), and one saved on Middle C alone moves up to them (15.2)', await page.evaluate(() => { const K = 'apond.cascade.' + __t.P.id, o = localStorage.getItem(K); localStorage.removeItem(K); const a = __t.csGet().known.join(); localStorage.setItem(K, JSON.stringify({ known: [60], npm: 20 })); const b = __t.csGet().known.join(); o == null ? localStorage.removeItem(K) : localStorage.setItem(K, o); return a === '60,62,64' && b === '60,62,64'; }));
  check('Cascade: never above 72 notes a minute', csL.top <= 72, csL.top);
  /* 22.0: drill until known */
  const dr = await page.evaluate(() => {
    const K = 'apond.cascade.' + __t.P.id, o = localStorage.getItem(K); localStorage.setItem(K, JSON.stringify({ known: [60, 62, 64], npm: 20, ses: 1 }));
    __t.csStart('b'); const C = __t.CS; C.on = false; cancelAnimationFrame(C.raf);
    const ans = (m, ok, t) => __t.csRes({ m }, ok, t), r = {};
    for (let i = 0; i < 5; i++) ans(60, true, 2); r.quick = __t.csLearned(60);
    for (let i = 0; i < 5; i++) ans(62, true, 4.5); r.slow = __t.csLearned(62);
    ans(64, true, 1); ans(64, false); ans(64, true, 1); ans(64, false); ans(64, true, 1); r.twoWrong = __t.csLearned(64);
    for (let i = 0; i < 4; i++) ans(64, true, 1); r.fourOfFive = __t.csLearned(64);
    ans(60, false); ans(60, false); r.slipped = !__t.csLearned(60);
    /* the gate: C and E learned, D still slow: no new note however long it goes on */
    Object.assign(C, { since: 0, hist: [], hold: 0, cool: 0, run: 0 }); C.A.nt = {}; const k0 = C.known.length;
    for (let i = 0; i < 60; i++) ans(i % 3 == 1 ? 62 : i % 3 ? 64 : 60, true, i % 3 == 1 ? 4.5 : 1.5); r.held = C.known.length === k0;
    /* D picked more often while it is not learned */
    let d = 0; C.notes = []; C.again = []; C.force = null; for (let i = 0; i < 600; i++) { const m = __t.csPick(); if (m === 62) d++; C.notes.push({ m }); if (C.notes.length > 2) C.notes.shift(); } r.dShare = d / 600;
    /* D gets quick: the new note comes */
    for (let i = 0; i < 30 && C.known.length === k0; i++) ans([60, 62, 64][i % 3], true, 1.5); r.added = C.known.length === k0 + 1 ? C.known.at(-1) : null;
    C.on = true; __t.csStop(); const A = JSON.parse(localStorage.getItem(K)); r.saved = !!(A.nt && A.nt[62] && A.nt[62].h.length && A.nt[60].h.length);
    /* each hand keeps its own record */
    __t.csStart('r'); r.handApart = !__t.CS.A.nt || !__t.CS.A.nt[62]; __t.CS.on = true; __t.csStop();
    o == null ? localStorage.removeItem(K) : localStorage.setItem(K, o); return r; });
  check('Cascade 22.0: a note is learned when 4 of its last 5 are right on the first try in 3 s or less (the middle time); slow reads or two wrong in five are not learned; a learned note that slips is drilled again', dr.quick && !dr.slow && !dr.twoWrong && dr.fourOfFive && dr.slipped, JSON.stringify(dr));
  check('Cascade 22.0: no new note while one note in play is not learned, however many are right; it comes once that note is quick (G, the next in the order)', dr.held && dr.added === 67, JSON.stringify(dr));
  check('Cascade 22.0: a note not yet learned comes up more often (2.5 times the weight) and the learned ones stay in the mix; the times are saved, each hand apart', dr.dShare > .45 && dr.dShare < .75 && dr.saved && dr.handApart, JSON.stringify(dr));
  /* Cascade in real time (15.0, the bubble pond), played on the USB keyboard */
  await page.evaluate(() => localStorage.setItem('apond.cascade.' + __t.P.id, JSON.stringify({ known: [60, 67, 53], npm: 40, ses: 0, pops: 15 })));
  await lessons();
  const csB = await page.evaluate(() => !!document.querySelector('#spb [data-a="cascade"]'));
  /* 15.3: piano keys work the menus: E and D move the highlight, Middle C presses it, B goes back */
  const mkK = async m => { await send([0x90, m, 90]); await sleep(40); await send([0x80, m, 0]); await sleep(90); };
  const mkF = () => page.evaluate(() => { const b = document.querySelector('#sp .kfocus'); return b ? (b.dataset.a || '') + ':' + b.textContent.trim().slice(0, 30) : null; });
  await sleep(900); await mkK(64); const mk1 = await mkF(); await mkK(64); const mk2 = await mkF(); await mkK(62); const mk3 = await mkF();
  const mkh = await page.evaluate(() => document.querySelector('#sp .mkh')?.textContent);
  await mkK(59); await sleep(150); const mk4 = await page.evaluate(() => !document.querySelector('#sp').open);
  check('piano keys work the menus (15.3): E and D move the highlight, B closes the menu, and the keys are shown in small print', mk1 && mk2 && mk1 !== mk2 && mk3 === mk1 && mk4 && /Middle C = OK/.test(mkh || ''), JSON.stringify([mk1, mk2, mk3, mk4, mkh]));
  /* 20.4: a black key presses a button straight away; each button that can be seen shows its key on a badge */
  await lessons(); await sleep(900);
  const BKM = { 'C♯': 61, 'D♯': 63, 'F': 65, 'F♯': 66, 'G': 67, 'G♯': 68, 'A': 69, 'A♯': 70, 'B': 71, 'C↑': 72, 'C♯↑': 73, 'D↑': 74, 'D♯↑': 75, 'E↑': 76, 'F↑': 77, 'F♯↑': 78, 'G↑': 79 };      /* 21.4: white keys too, all on the 32-key piano */
  const bk0 = await page.evaluate(() => [...document.querySelectorAll('#sp [data-mk]')].map(b => ({ k: b.dataset.mk, id: b.id, a: b.dataset.a || '', t: b.textContent.trim().slice(0, 24), on: b.getAttribute('aria-selected') || b.className })));
  await T.shot('menu-black-keys');
  const bkX = bk0.find(x => x.id === 'spx');
  if (bkX) { await mkK(BKM[bkX.k]); await sleep(200); }
  const bk1 = await page.evaluate(() => !document.querySelector('#sp').open);
  check('black keys (20.4): the buttons that can be seen carry their keys (C♯, D♯, F♯…), and the black key on the close button closes the menu', bk0.length >= 3 && bk0[0].k === 'C♯' && new Set(bk0.map(x => x.k)).size === bk0.length && bkX && bk1, JSON.stringify(bk0));
  await lessons(); await sleep(900);
  for (let q = 0; q < 60 && !(await mkF() || '').startsWith('cascade'); q++) await mkK(64);
  const mk5 = await mkF(); await mkK(60); await sleep(300);
  check('piano keys work the menus (15.3): Middle C presses the highlighted button (Cascade starts)', /^cascade/.test(mk5 || '') && await page.evaluate(() => __t.CS.on), mk5);
  const cs0 = await page.evaluate(() => ({ on: __t.CS.on, npm: __t.CS.npm, tempo: getComputedStyle(document.querySelector('#ftempo')).display, rd: document.querySelector('#cibig')?.textContent, song: document.querySelector('#fsong').textContent, n: __t.CS.notes.length, smv: document.body.classList.contains('smv'), pond: !!document.querySelector('#cspond #cssv #csaxo svg'), lsn: getComputedStyle(document.querySelector('#frec')).display, hud: document.querySelector('#cshud')?.textContent }));
  check('Cascade: a button under Sight reading; it opens the pond at the saved pace (40) with a quiet "Get ready…" and no bubbles yet, only Stop on the button row, the Speed button hidden', csB && cs0.on && cs0.npm === 40 && cs0.tempo === 'none' && /Get ready/.test(cs0.rd) && /Stop/.test(cs0.song) && cs0.n === 0 && cs0.smv && cs0.pond && cs0.lsn === 'none' && /★ 0/.test(cs0.hud) && /0\/30/.test(cs0.hud), JSON.stringify(cs0));
  await page.evaluate(() => __t.spdSet(200)); await sleep(500);
  check('Moderato and the Speed setting do not apply in the cascade', await page.evaluate(() => Math.abs(__t.CS.tgt - 40) < 1e-6 && Math.abs(__t.CS.npm - 40) < 1e-6));
  await page.evaluate(() => __t.spdSet(108));
  /* the visible bubbles, lowest first */
  const csVis = () => page.evaluate(() => { const C = __t.CS; return C.notes.filter(n => n.st == 'live' && C.t - n.born > .15).sort((a, b) => b.y - a.y).map(n => ({ id: n.id, m: n.m, fr: (n.y - C.y0) / (C.floor - C.y0), bad: n.bad, gold: n.gold })); });
  const csNow = () => page.evaluate(() => { const C = __t.CS; return { n: C.n, ok: C.ok, score: C.score, streak: C.streak, t: C.t, sp: C.sp, live: C.notes.filter(n => n.st == 'live').length }; });
  const csSt = id => page.evaluate(id => { const n = __t.CS.notes.find(n => n.id === id); return n ? { st: n.st, bad: n.bad, cls: n.el?.getAttribute('class') } : { st: 'gone' }; }, id);
  const csKey = async m => { await send([0x90, m, 90]); await sleep(40); await send([0x80, m, 0]); };
  const csWait = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(20); } return null; };
  const csRoom = () => page.evaluate(() => { __t.CS.sp = 0; if (__t.CS.end) throw Error("the round ended during a test"); });
  /* a bubble played the moment it shows: right, and worth close to the most */
  const pb1 = (await csWait(async () => (await csVis())[0]))?.at?.(0) || (await csVis())[0];
  const ps0 = await csNow(); await csKey(pb1.m); await sleep(120); const ps1 = await csNow(), pb1s = await csSt(pb1.id);
  check('Cascade: a bubble can be played as soon as it shows, high in the water; it pops and counts as right', pb1 && pb1.fr < .35 && /pop/.test(pb1s.st + pb1s.cls) && ps1.ok === ps0.ok + 1 && ps1.n === ps0.n + 1, JSON.stringify([pb1, pb1s, ps0, ps1]));
  check('Cascade: an early read scores close to the most (30)', ps1.score - ps0.score >= 24 && ps1.score - ps0.score <= 30, ps1.score - ps0.score);
  /* the same note read late, near the sand, scores less */
  const pb2 = await csWait(async () => (await csVis()).find((b, i) => i === 0 && b.fr > .78 && !b.gold), 9000);
  const ps2 = await csNow(); if (pb2) await csKey(pb2.m); await sleep(120); const ps3 = await csNow();
  check('Cascade: a late read, near the sand, still counts but scores less (under 16)', pb2 && ps3.ok === ps2.ok + 1 && ps3.score - ps2.score >= 10 && ps3.score - ps2.score < 16, JSON.stringify([pb2, ps2, ps3]));
  /* 18.0: only the lowest bubble can be played; a higher one's note is a wrong try on it */
  await csRoom();
  const pr = await csWait(async () => { const v = await csVis(); const up = v.slice(1).find(b => b.m !== v[0].m); return up ? [v[0], up] : null; }, 12000);
  const pq0 = await csNow(); if (pr) await csKey(pr[1].m); await sleep(120);
  const prS = pr ? [await csSt(pr[0].id), await csSt(pr[1].id)] : [], pq1 = await csNow();
  check('Cascade: a higher bubble cannot be played first (18.0): its note is a wrong try on the lowest, which shakes; both keep falling; 5 points and the streak lost', pr && prS[0].st === 'live' && prS[0].bad === 1 && prS[1].st === 'live' && pq1.score === Math.max(0, pq0.score - 5) && pq1.streak === 0, JSON.stringify([pr, prS, pq0, pq1]));
  if (pr) { await csKey(pr[0].m); await sleep(120); }
  const pq2 = { ...(await csSt(pr?.[0].id)), ...(await csNow()) };
  check('Cascade: right on the second try pops it for 5 points, not counted as right', /pop/.test(pq2.st) && pq2.score === pq1.score + 5 && pq2.ok === pq1.ok, JSON.stringify(pq2));
  /* an empty pond fills again at once */
  const e0t = await page.evaluate(() => { const C = __t.CS; for (const n of C.notes) if (n.st == 'live') { n.st = 'pop'; n.tm = 0; } C.lastAdd = C.t; return { t: C.t, live: C.notes.filter(n => n.st == 'live').length, gap: 60 / C.npm }; });
  const eB = await csWait(() => page.evaluate(() => __t.CS.notes.find(n => n.st == 'live')?.born ?? null), 3000);
  check('Cascade: when every bubble is popped the next one comes at once (within half a second), not on a timer', e0t.live === 0 && eB != null && eB - e0t.t < .5 && e0t.gap > 1, JSON.stringify([e0t, eB]));
  /* a wrong key: counts once against the lowest bubble, which shakes; the second wrong try sends it away with its key lit a moment and its letter shown (18.0) */
  await csRoom();
  const csW = await csWait(async () => (await csVis()).find((b, i) => i === 0 && b.fr < .45), 9000);
  const w0 = await csNow(); await csKey(72); await csKey(72); await sleep(100);      /* 18.0: one key twice at once counts once */
  const cs2 = { ...(await csSt(csW.id)), ...(await csNow()), again: await page.evaluate(() => __t.CS.again.map(a => a.m)) };
  const cs2b = await csSt(csW.id); await sleep(200); await csKey(71); await sleep(120);
  const cs3 = { ...(await csSt(csW.id)), ...(await csNow()), shown: await page.evaluate(() => __t.CS.shown1), said: await page.evaluate(() => __t.CS.said1), glow: await page.evaluate(m => document.querySelector('#kb [data-m="' + m + '"]')?.classList.contains('next'), csW.m) };
  await sleep(1300); const cs4 = { glow: await page.evaluate(m => document.querySelector('#kb [data-m="' + m + '"]')?.classList.contains('next'), csW.m) };
  const LN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  check('Cascade: a key that is in no bubble counts once against the lowest bubble (it shakes, red ring); the same key twice at once counts once; the second wrong try sends it away (18.0), counted wrong once, with its letter shown and its key lit for a moment; the key pressed is said', csW && cs2.bad === 1 && /\bbad\b/.test(cs2.cls) && cs2.n === w0.n + 1 && cs2.streak === 0 && cs2.again.includes(csW.m) && cs2b.bad === 1 && cs3.st === 'gone' && cs3.n === w0.n + 1 && cs3.ok === w0.ok && cs3.shown === LN[csW.m % 12] && cs3.said === 'B' && cs3.glow && !cs4.glow, JSON.stringify([csW, w0, cs2, cs2b, cs3, cs4]));
  /* a bubble left alone reaches the sand, drifts off, and comes back later */
  await csRoom();
  let sk = null; const csMissOk = await csWait(async () => { await csRoom(); const v = await csVis(); if (!sk && v.length) sk = v[0]; return sk && (await csSt(sk.id)).st === 'miss'; }, 15000);
  const cs5 = await csSt(sk?.id);
  const reBack = (id, m) => page.evaluate(([id, m]) => __t.CS.notes.filter(n => n.re && n.id > id && n.m === m).map(n => n.id - id), [id, m]);
  const csBack = await csWait(async () => { await csRoom(); const v = await csVis(); if (v[0] && v[0].fr > .2) await csKey(v[0].m); return (await reBack(sk?.id, sk?.m)).length > 0 && (await reBack(csW.id, csW.m)).length > 0; }, 25000);
  const cs6 = { miss: await reBack(sk?.id, sk?.m), wrong: await reBack(csW.id, csW.m) };
  check('Cascade: a bubble left alone sinks to the sand and drifts off faded (a miss); it and the one played wrong both come back a few bubbles later', csMissOk && /miss/.test(cs5.st + cs5.cls) && csBack && cs6.miss.length >= 1 && cs6.miss[0] <= 16 && cs6.wrong.length >= 1 && cs6.wrong[0] <= 24, JSON.stringify([sk, cs5, cs6]));
  await csWait(async () => { await csRoom(); for (const b of await csVis()) await csKey(b.m); return page.evaluate(() => __t.CS.tot >= 21); }, 15000); await sleep(300);
  const fr0 = await page.evaluate(() => ({ A: JSON.parse(localStorage.getItem('apond.cascade.' + __t.P.id)), tot: __t.CS.tot, els: document.querySelectorAll('#csfr text').length }));
  check('Cascade: after 20 bubbles (counted across sessions) a pond friend moves in for good', fr0.tot >= 20 && fr0.A.friends?.join() === '0' && fr0.els === 1, JSON.stringify(fr0));
  const e0 = await page.evaluate(() => { const C = __t.CS; C.tgt = C.npm * 1.1; return { npm: C.npm, tgt: C.tgt }; }); await sleep(1000);
  const e1 = await page.evaluate(() => __t.CS.npm), eFrac = (e1 - e0.npm) / (e0.tgt - e0.npm);
  check('Cascade: a new speed is eased in over a few notes, not jumped to', eFrac > 0.03 && eFrac < 0.45, JSON.stringify([e0, e1, eFrac]));
  await page.evaluate(() => { const C = __t.CS; C.tgt = 40; });
  /* the end of a round: 30 bubbles, then a card; a key in the first moment does nothing, then any key plays again */
  await page.evaluate(() => { __t.CS.sp = 29; });
  const rEnd = await csWait(async () => { const v = await csVis(); for (const b of v) if (b.fr > .15) await csKey(b.m); else break; return page.evaluate(() => document.querySelector('#csend')?.textContent); }, 15000);
  const pr0 = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#csend .cse-nt span')].map(e => e.textContent), blk: __t.CS.blk, A: JSON.parse(localStorage.getItem('apond.cascade.' + __t.P.id)), score: __t.CS.score, live: __t.CS.notes.filter(n => n.st == 'live').length, stars: document.querySelectorAll('#csend .cse-st').length, t: __t.CS.t, endAt: __t.CS.endAt }));
  await csKey(60); await sleep(150); const pr1 = await page.evaluate(() => !!document.querySelector('#csend'));
  await sleep(6000); const prW = await page.evaluate(() => !!document.querySelector('#csend') && __t.CS.end);      /* 22.1: no timer, the card waits */
  await csKey(60); await page.waitForFunction(() => __t.CS.end === false && __t.CS.t > __t.CS.lead - 1.55, null, { timeout: 8000 }).catch(() => {}); await sleep(100);
  const pr2 = await page.evaluate(() => ({ card: !!document.querySelector('#csend'), score: __t.CS.score, sp: __t.CS.sp, end: __t.CS.end, rd: document.querySelector('#cibig')?.textContent }));
  check('Cascade 22.0: the end-of-block card shows each note played with its clef, letter and average time, and the times are saved per note', pr0.chips.length >= 2 && pr0.chips.every(c => /[𝄞𝄢] [A-G]/.test(c) && /\d\.\d s|missed/.test(c)) && pr0.blk.length === pr0.chips.length && Object.keys(pr0.A.nt || {}).length >= 2 && Object.values(pr0.A.nt).every(e => e.h.length && e.h.length <= 8), JSON.stringify([pr0.chips, pr0.blk, pr0.A.nt]));
  check('Cascade: after 30 bubbles the round ends on a card (score, stars, Play again) and the best score is saved; a key at once does nothing, and the card waits with no timer until Play again (Middle C) starts the next round (22.1)', prW && rEnd && /Round done|same notes again/.test(rEnd) && /Play again/.test(rEnd) && pr0.stars === 1 && pr0.live === 0 && pr0.A.top === pr0.score && pr0.score > 0 && pr1 && !pr2.card && pr2.score === 0 && pr2.sp === 0 && !pr2.end && /Get ready/.test(pr2.rd), JSON.stringify([rEnd, pr0, pr1, prW, pr2]));
  /* reduced motion: no wobble, no burst of droplets */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rm0 = await csWait(async () => (await csVis())[0], 6000); if (rm0) await csKey(rm0.m); await sleep(80);
  const rm = await page.evaluate(() => ({ drops: document.querySelectorAll('#csfx .csd,#csfx .csg,#csfx .csz').length, wob: __t.CS.notes.filter(n => n.st == 'live' && n.el).every(n => Math.abs(+n.el.getAttribute('transform').match(/translate\(([-\d.]+)/)[1] - n.x) < .2 || n.sh > 0) }));
  await page.emulateMedia({ reducedMotion: null });
  check('Cascade: with reduced motion the bubbles do not wobble and pops send no droplets', rm0 && rm.drops === 0 && rm.wob, JSON.stringify(rm));
  await page.evaluate(() => { __t.CS.tgt = 40; }); await stopRun();
  const cs7 = await page.evaluate(() => { const A = JSON.parse(localStorage.getItem('apond.cascade.' + __t.P.id)), S = __t.srGet(); return { A, on: __t.CS.on, tempo: getComputedStyle(document.querySelector('#ftempo')).display, smv: document.body.classList.contains('smv'), fpn: !!document.querySelector('#fpn'), pond: !!document.querySelector('#cspond'), msg: document.querySelector('#fpmsg')?.textContent, rec: S.notes, lsn: getComputedStyle(document.querySelector('#fsong')).display }; });
  check('Cascade: Stop song saves the pace, the notes known, the bubbles popped and the friends, adds the notes to the sight-reading record, and puts the pond and the buttons away', !cs7.on && cs7.A.ses === 1 && cs7.A.npm === 40 && cs7.A.known.slice(0, 5).join() === '60,67,53,62,64' && cs7.A.pops >= 20 && cs7.A.friends.join() === '0' && cs7.A.top > 0 && cs7.tempo !== 'none' && cs7.lsn !== 'none' && !cs7.smv && !cs7.pond && cs7.fpn && /Cascade: ★ \d+/.test(cs7.msg) && Object.values(cs7.rec).some(r => r.b >= 1), JSON.stringify(cs7));
  await lessons(); await page.click('#spb [data-a="cascade"]'); await sleep(200);
  const cs8 = await page.evaluate(() => ({ npm: __t.CS.npm, base: __t.CS.base, fr: document.querySelectorAll('#csfr text').length }));
  check('Cascade: the next session starts 5% slower than the last one ended (40 → 38), with the friend still in the pond', Math.abs(cs8.base - 38) < 1e-6 && Math.abs(cs8.npm - 38) < 0.05 && cs8.fr === 1, JSON.stringify(cs8));
  await stopRun(); await page.evaluate(() => localStorage.removeItem('apond.cascade.' + __t.P.id));
  check('Stop song puts the music away', !sm5.o && !sm5.pg && sm5.b && sm5.p === '' && await page.evaluate(() => !!document.querySelector('#fpn') && !document.body.classList.contains('smv')), JSON.stringify(sm5));
  /* the real piano sound: recordings, kept as a choice on this device (set in Free play) */
  await toMap(); await page.click('#goJam'); await T.until(() => !!__t.G?.picked);
  await more(); await page.click('#fsnd'); await T.until(() => __t.PN.buf.size >= 15, 15000);
  const pn1 = await page.evaluate(() => ({ on: __t.PN.on, ls: localStorage.getItem('apond.sound'), buf: __t.PN.buf.size, bad: __t.PN.bad.size, b: document.querySelector('#fsnd').getAttribute('aria-pressed') }));
  await send([0x90, 60, 90]); await sleep(80); const pn2 = await page.evaluate(() => { const v = __t.FP.v.get(60); return { has: !!v, smp: !!v?.g, end: v ? v.end - __t.AC.currentTime : 0 }; }); await send([0x80, 60, 0]);
  await more(); await page.click('#fsnd'); await send([0x90, 62, 90]); await sleep(80); const pn3 = await page.evaluate(() => { const v = __t.FP.v.get(62); return { on: __t.PN.on, ls: localStorage.getItem('apond.sound'), has: !!v, smp: !!v?.g }; }); await send([0x80, 62, 0]);
  check('Piano sound: real piano recordings load and play the keys; tapping again brings back the pond sound', pn1.on && pn1.ls === 'piano' && pn1.buf >= 15 && !pn1.bad && pn1.b === 'true' && pn2.has && pn2.smp && pn2.end > 1 && !pn3.on && pn3.ls === 'pond' && pn3.has && !pn3.smp, JSON.stringify([pn1, pn2, pn3]));
  /* more songs */
  const sg = await page.evaluate(() => { const T = __t.TUNES, ids = ['swan', 'home', 'prelude', 'entert', 'fifth', 'green', 'grace', 'bonnie', 'sakura', 'susanna', 'camp', 'weasel', 'spider', 'elise1', 'elise2', 'elise3', 'canon1', 'canon2', 'canon3'];
    const bars = o => { const B = o.beats || 4, up = o.up || 0; let t = 0, bad = 0; o.st.forEach(x => { const s = t - up, e = s + x.d; if (s > -1e-6 && Math.ceil(e / B - 1e-6) - Math.floor(s / B + 1e-6) > 1) bad++; t += x.d; }); return bad || Math.abs((t - up) / B - Math.round((t - up) / B)) > 1e-6 ? 1 : 0; };
    const fe = T.find(o => o.id === 'elise1'), fe3 = T.find(o => o.id === 'elise3');
    return { n: T.length, miss: ids.filter(i => !T.some(o => o.id === i)), fe: fe.st.length, lh: fe3.st.filter(x => x.lh?.length).length, lhr: Math.min(...T.filter(o => !o.hands).flatMap(o => o.st.flatMap(x => x.lh || [99]))), span: T.filter(o => !o.hands && o.max - o.min > 31).map(o => o.id), folk: T.filter(o => o.k === 'folk').length, bars: ids.filter(i => !T.find(o => o.id === i).hands && bars(T.find(o => o.id === i))) }; });      /* the songs for both hands are written for the whole piano and checked in hands-e2e (16.0) */
  check('more songs: Für Elise (in three versions, for both hands since 16.0), Canon in D, and more classical, folk and nursery songs; all fit the 32 keys and their bars', !sg.miss.length && sg.fe >= 100 && sg.lh >= 10 && sg.lhr >= 48 && !sg.span.length && sg.folk >= 6 && sg.n >= 70 && !sg.bars.length, JSON.stringify(sg));
  /* delete a song: asks once */
  await mineTab();
  await page.click('#spb [data-a="del"]');
  check('Delete asks once', (await page.textContent('#spb [data-a="del2"]')) === 'Delete it?' && (await recs()).length === 1);
  await page.click('#spb [data-a="del2"]');
  check('and then the song is gone', (await recs()).length === 0 && await page.evaluate(() => document.querySelectorAll('#spb [data-a="mine"]').length === 0));
  await page.click('#spx');
  await send([0x90, 60, 80]); await page.click('#back'); await T.until(() => __t.SCREEN === 'map');
  check('leaving free play silences it', await page.evaluate(() => __t.FP.v.size === 0));
  check('and the neon goes with it', await page.evaluate(() => !document.body.classList.contains('fp') && !document.querySelector('#neon')));
  check('the whole game is neon: a dark map with glowing lily pads', await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme === 'dark' && /gradient/.test(getComputedStyle(document.body).backgroundImage) && [...document.querySelectorAll('.pad')].some(p => /61, 255, 154/.test(getComputedStyle(p).boxShadow))));
  await T.level('c'); await T.quiet(); r0 = (await T.S()).r;
  check('levels are neon too: the glow layer is there, the staff and keys are dark', await page.evaluate(() => !!document.querySelector('#s-play > canvas#neon') && !document.body.classList.contains('fp') && getComputedStyle(document.querySelector('.kbc')).backgroundColor === 'rgb(11, 7, 31)'));
  await page.evaluate(id => __midi.unplug(id), k1); await T.until(() => __t.USB.length === 0);
  const k3 = await page.evaluate(() => __midi.plug('Casio USB-MIDI')); await T.until(() => __t.USB.length === 1);
  await page.click('#inb'); await T.until(() => document.querySelector('#ip').open);
  check('an unknown keyboard is asked about once: does it make its own sound?', /Do you hear the keyboard itself/.test(await page.textContent('#ipb')) && await page.evaluate(() => __t.USB[0].asked) === false);
  await page.click('#ipb [data-a="own1"]'); check('and the answer is kept', await page.evaluate(() => __t.USB[0].asked && __t.USB[0].own) === true && /Casio/i.test(await page.evaluate(() => localStorage.getItem('apond.midi'))));
  await page.click('#ipx'); await page.evaluate(id => __midi.unplug(id), k3); await T.until(() => __t.USB.length === 0);
  const k2 = await page.evaluate(() => __midi.plug('Digital Piano'));
  ok = await T.until(() => __t.USB.length === 1 && __t.USB[0].kind === 'p71');
  check('the Yamaha is found when plugged in, with its own sound', ok && await page.evaluate(() => __t.USB[0].own) === true);
  g0 = await page.evaluate(() => __t.GT.length);
  await page.evaluate(id => { __midi.send(id, [0xFE]); __midi.send(id, [0x90, 72, 80]); __midi.send(id, [0x90, 72, 0]); }, k2);
  ok = await T.until(r => __t.G.r === r + 1, 3000, r0);
  check('a key on the Yamaha answers and the game stays silent', ok && await page.evaluate(() => __t.GT.length) === g0);
  await page.evaluate(id => __midi.unplug(id), k2); await T.until(() => __t.USB.length === 0);
  await sleep(3200); await T.until(() => !__t.G.lock); await T.quiet();
  if (MIC) { const r1 = (await T.S()).r; await T.strike(60); ok = await T.until(r => __t.G.r === r + 1 || (__t.G.found && __t.G.found.size === 1), 3000, r1);
  check('after the USB keyboard goes quiet the microphone counts again', ok, JSON.stringify(await T.S())); }

  /* saving */
  const before = cloud.calls.length;
  await page.click('#tblock'); await T.until(() => __t.SCREEN === 'res'); await sleep(1900);
  const posts = cloud.calls.slice(before).filter(c => c.method === 'POST');
  check('finishing a level saves that player online', posts.length >= 1 && posts.every(c => c.path === '/saves/yan') && cloud.store.get('yan').data.lv.c?.stars === 3, posts.map(c => c.path).join());
  await page.click('#rmap'); await T.until(() => __t.SCREEN === 'map');
  await page.click('.mnav .ttopen'); await T.until(() => document.querySelector('#tp').open);
  await page.click('#tpb [data-a="reset"]'); await page.click('#tpb [data-a="reset"]'); await sleep(1900);
  const last = cloud.calls.filter(c => c.method === 'POST').pop();
  check('the test player\'s "new egg" really resets the online save', last.body.reset === true && cloud.store.get('yan').data.xp === 0 && Object.keys(cloud.store.get('yan').data.lv).length === 0, JSON.stringify(cloud.store.get('yan').data).slice(0, 120));
  const n1 = cloud.calls.length;
  await page.click('#goProf'); await T.until(() => __t.SCREEN === 'prof');
  await page.fill('#nm', 'Bubbles'); await page.press('#nm', 'Enter'); await T.until(() => __t.SCREEN === 'map'); await sleep(1900);
  check('an axolotl hatched on the device stays on the device', cloud.calls.length === n1 && await page.evaluate(() => /^p/.test(__t.P.id)));
  /* switching players (19.1, Yan 12/26: "There's no way for me to change players"): the name on the map is the button, two taps from anywhere */
  const sw0 = await page.evaluate(() => { const b = document.querySelector('#goProf'), r = b.getBoundingClientRect(); return { txt: b.textContent, aria: b.getAttribute('aria-label'), vis: r.width > 60 && r.height >= 40 && r.top >= 0 && r.bottom <= innerHeight, id: __t.P.id, xp: __t.P.xp}; });
  await T.level(await page.evaluate(() => __t.LV[0].id)); await page.click('#back'); await T.until(() => __t.SCREEN === 'map');
  await page.click('#goProf'); await T.until(() => __t.SCREEN === 'prof');
  const sw1 = await page.evaluate(() => ({ G: !!__t.G, cards: [...document.querySelectorAll('#plist .pc')].map(e => e.dataset.id) }));
  await page.click('#plist .pc[data-id="yan"]'); await T.until(() => __t.SCREEN === 'map');
  const sw2 = await page.evaluate(id => ({ id: __t.P.id, name: document.querySelector('#mname').textContent, free: document.body.classList.contains('fp'), other: (() => { const v = JSON.parse(localStorage.getItem('apond.v1') || '{}').p || {}; return !!v[id]; })(), yanLv: Object.keys(__t.P.lv).length }), sw0.id);
  check('the player\'s name on the map is the "Switch" button: Map, then the name, then a player; it stops the level, never lands in Free play, and keeps each player\'s progress apart', /Bubbles\s*⇄ Switch/.test(sw0.txt) && /Bubbles: switch player/.test(sw0.aria) && sw0.vis && !sw1.G && sw1.cards.includes('yan') && sw1.cards.includes(sw0.id) && sw2.id === 'yan' && sw2.name === 'Yan' && !sw2.free && sw2.other && sw2.yanLv === 0, JSON.stringify([sw0, sw1, sw2]));
  check('the kids\' saves were never written', !cloud.calls.some(c => c.method === 'POST' && /charlie|riley/.test(c.path)) && cloud.store.get('charlie').rev === 1 && cloud.store.get('riley').rev === 1);
  check('nothing reached the real save service', cloud.ctl.realHits === 0);
  check('no script errors', T.errs.length === 0, T.errs.slice(0, 4).join(' | '));
  await Promise.all(notes); lastT = null; await T.ctx.close();
}

/* another device's progress, an old copy on this one, and the service being down */
async function sync(browser, url) {
  const now = Date.now();
  const saves = { charlie: blank('charlie', 'Charlie', { t: 5000, morph: 'pink' }), yan: blank('yan', 'Yan', { xp: 40, lv: { hilo: { stars: 2, plays: 1 } }, t: 2000 }) };
  const local = { charlie: blank('charlie', 'Charlie', { xp: 30, lv: { de: { stars: 1, plays: 2 } }, t: 900 }), yan: blank('yan', 'Yan', { xp: 200, lv: { c: { stars: 3, plays: 1 } }, t: now }), pabc123: blank('pabc123', 'Bubbles', { xp: 10 }) };
  let T = await open(browser, url, { saves, local }), { page, cloud } = T;
  await T.until(() => document.querySelectorAll('#plist .pc').length === 3); await sleep(900);
  const c = cloud.store.get('charlie').data, y = cloud.store.get('yan').data;
  check('progress made on this device while it was offline is added, never lost', c.xp === 30 && c.lv.de?.stars === 1 && y.xp === 200 && y.lv.c?.stars === 3 && y.lv.hilo?.stars === 2, JSON.stringify([c.xp, c.lv, y.xp, y.lv]));
  check('and this device takes the two laid together', await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('apond.v1')).p; return p.yan.lv.hilo?.stars === 2 && p.yan.lv.c?.stars === 3 && p.charlie.xp === 30; }));
  check('the axolotl hatched here was not sent anywhere', !cloud.calls.some(c => /pabc123/.test(c.path)) && cloud.ctl.realHits === 0);
  check('two devices: no script errors', T.errs.length === 0, T.errs.slice(0, 4).join(' | '));
  await T.ctx.close();
  T = await open(browser, url, { saves, local: { yan: blank('yan', 'Yan', { xp: 200, skip: true, t: now }) }, down: true }); page = T.page;
  await page.click('#plist .pc[data-id="yan"]'); await T.until(() => __t.SCREEN === 'map');
  await T.level('hilo'); await page.click('#tblock'); await T.until(() => __t.SCREEN === 'res'); await sleep(1600);
  check('with the save service unreachable the game still plays and keeps progress on the device', await page.evaluate(() => JSON.parse(localStorage.getItem('apond.v1')).p.yan.lv.hilo?.stars === 3) && T.cloud.calls.some(c => c.method === 'POST'));
  check('service down: no script errors', T.errs.length === 0, T.errs.slice(0, 4).join(' | '));
  await T.ctx.close();
}

/* a phone held sideways: do the new buttons fit? */
async function phone(browser, url) {
  const T = await open(browser, url, { saves: { yan: blank('yan', 'Yan', { skip: true }) }, viewport: { width: 740, height: 360 } }), { page } = T;
  await page.click('#plist .pc[data-id="yan"]'); await T.until(() => __t.SCREEN === 'map'); await T.shot('phone-map');
  const fits = sel => page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return r.width > 20 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1; }, sel);
  check('phone: the USB keyboard button is on screen', await fits('#goIn'));
  await T.level('c'); await sleep(1700); await T.shot('phone-play');
  check('phone: the piano button on the play bar is on screen', await fits('#inb'));
  const bar = await page.evaluate(() => { const b = document.querySelector('.pbar'); return b.scrollWidth <= b.clientWidth + 1; });
  check('phone: the play bar is not pushed off the side', bar);
  await page.click('#inb'); await T.until(() => document.querySelector('#ip').open); await T.shot('phone-panel');
  check('phone: the panel fits and scrolls', await page.evaluate(() => { const r = document.querySelector('#ip').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; }));
  await page.click('#ipx'); await page.click('#back'); await T.until(() => __t.SCREEN === 'map');
  await page.click('#goJam'); await T.until(() => __t.G && __t.G.free);
  for (const m of [48, 52, 55, 60, 64, 67, 72, 76, 79]) { const b = await page.locator(`#kb [data-m="${m}"]`).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.85); await sleep(160); }
  await sleep(400); await T.shot('phone-free');
  check('phone: free play shows 32 keys, the staff and its buttons on screen', await page.evaluate(() => document.querySelectorAll('#kb [data-m]').length === 32) && await fits('#fpsvg') && await fits('#fped') && await fits('#kb [data-m="48"]') && await fits('#kb [data-m="79"]'));      /* C3 to G5, the selected 32-key piano (21.1) */
  /* the phone turned upright (Yan 12/24): no "turn your phone" cover, the music drawn on a narrower page, everything on screen */
  await page.setViewportSize({ width: 412, height: 915 }); await sleep(500); await T.shot('phone-portrait-free');
  const pt = await page.evaluate(() => ({ port: document.body.classList.contains('port'), rot: document.body.classList.contains('rot'), vb: document.querySelector('#fpsvg')?.getAttribute('viewBox'), sw: document.documentElement.scrollWidth, w: innerWidth }));
  check('phone upright: portrait layout, no turn-the-phone cover, no sideways scrolling', pt.port && !pt.rot && pt.sw <= pt.w + 1, JSON.stringify(pt));
  check('phone upright: the staff, the Record button and the keys are on screen', await fits('#fpsvg') && await fits('#frec') && await fits('#kb'));
  await page.evaluate(() => __t.srLesson('1.1')); await sleep(900); await T.shot('phone-portrait-sight');
  const ps = await page.evaluate(() => ({ pw: __t.PG.o?.pg?.pw, vb: document.querySelector('#fpsvg').getAttribute('viewBox').split(' ')[2], its: document.querySelectorAll('#fpsvg .it').length }));
  check('phone upright: sight reading draws a narrower page, several notes in a row', ps.pw === 420 && ps.vb === '420' && ps.its >= 4, JSON.stringify(ps));
  check('phone upright: the staff and keys fit', await fits('#fpsvg') && await fits('#kb'));
  /* a USB keyboard on the phone (Yan 12/24: "Make sure the midi input works on my phone"; a Keystation Mini 32 on an Android phone) */
  await page.evaluate(() => { window.__wl = 0; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { __wl++; const s = { released: false, addEventListener() {}, release: async () => { s.released = true; __wl--; } }; return s; } } }); });
  await page.click('#fsong').catch(() => {}); await sleep(200); if (await page.evaluate(() => document.querySelector('#sp').open)) await page.click('#spx');      /* Stop opens the menu (15.4); closing it goes to the map (16.1) */
  await T.until(() => __t.SCREEN === 'map'); await page.click('#goJam'); await T.until(() => !!__t.G?.picked);
  await page.click('#inb'); await T.until(() => document.querySelector('#ip').open); await T.shot('phone-portrait-usb');
  const pu = await page.evaluate(() => { const hs = [...document.querySelectorAll('#ipb h3')].map(h => h.textContent), b = document.querySelector('#ipb [data-a="usb"]'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return { hs, h: Math.round(r.height), w: Math.round(r.width), on: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
  check('phone: the USB keyboard comes right after the on-screen keys, with a big Connect button on screen', pu.hs.indexOf('A USB piano keyboard') === pu.hs.indexOf('On the screen') + 1 && pu.h >= 40 && pu.w >= 120 && pu.on, JSON.stringify(pu));
  await page.click('#ipb [data-a="usb"]'); await T.until(() => __t.KEYS.state === 'waiting');
  check('phone: a tap asks for USB keyboards; with none plugged in it says what to check', await page.evaluate(() => __midi.asked) === 1 && /do not see a keyboard yet/.test(await page.textContent('#ipb')));
  await page.click('#ipx');
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.textContent).join(' | '));
  let kp = await page.evaluate(() => __midi.plug('Keystation Mini 32 MK3'));
  check('phone: plugged in after the page opened, it is found and the game says so', await T.until(() => __t.USB.length === 1 && __t.USB[0].kind === 'mini32') && /Keystation Mini 32 is connected/.test(await toasts()), await toasts());
  check('phone: the screen is kept on while a keyboard is connected', await T.until(() => __wl === 1, 2000));
  const n0 = await page.evaluate(() => __t.FP.n);
  for (const m of [60, 64, 67]) { await page.evaluate(([id, m]) => { __midi.send(id, [0x90, m, 90]); }, [kp, m]); await sleep(120); await page.evaluate(([id, m]) => __midi.send(id, [0x80, m, 0]), [kp, m]); await sleep(60); }
  check('phone: its keys play in free play', await page.evaluate(() => __t.FP.n) >= n0 + 3, String(await page.evaluate(() => __t.FP.n) - n0));
  await page.evaluate(id => __midi.unplug(id), kp);
  check('phone: unplugged, the game says so and lets the screen sleep again', await T.until(() => __t.USB.length === 0) && await T.until(() => __wl === 0, 2000) && /was unplugged/.test(await toasts()), await toasts());
  kp = await page.evaluate(() => __midi.plug('Keystation Mini 32 MK3'));
  const n1 = await page.evaluate(() => __t.FP.n); await T.until(() => __t.USB.length === 1);
  await page.evaluate(id => { __midi.send(id, [0x90, 62, 90]); __midi.send(id, [0x80, 62, 0]); }, kp); await sleep(150);
  check('phone: plugged back in, it works again', await page.evaluate(() => __t.FP.n) > n1);
  /* next visit: the browser may not say it is still allowed; the first tap connects again, and a keyboard already plugged in is found */
  await page.reload(); await page.waitForFunction(() => window.__t && (__t.SCREEN === 'map' || document.querySelectorAll('#plist .pc').length >= 1)); await sleep(300);
  await page.evaluate(() => __midi.plug('Keystation Mini 32 MK3')); check('phone: nothing is asked before the first tap', await page.evaluate(() => __midi.asked) === 0);
  if (await page.evaluate(() => __t.SCREEN !== 'map')) await page.click('#plist .pc[data-id="yan"]'); else await page.click('#goJam'); await T.until(() => __t.SCREEN === 'map' || (__t.G && __t.G.free));
  check('phone: next time, the first tap connects again and finds the keyboard already plugged in', await T.until(() => __t.USB.length === 1, 3000) && await page.evaluate(() => __midi.asked) === 1);
  if (await page.evaluate(() => __t.SCREEN === 'map')) { check('phone upright: the USB keyboard button on the map is on screen', await fits('#goIn')); await page.click('#goJam'); } await T.until(() => __t.G && __t.G.free); await sleep(300);
  await page.setViewportSize({ width: 740, height: 360 }); await sleep(400);
  await page.evaluate(() => __t.srLesson('1.1')); await sleep(900);
  check('phone back on its side: landscape layout again, full-width page', await page.evaluate(() => !document.body.classList.contains('port') && __t.PG.o?.pg?.pw > 420), await page.evaluate(() => String(__t.PG.o?.pg?.pw)));
  check('phone: no script errors', T.errs.length === 0, T.errs.slice(0, 4).join(' | '));
  await T.ctx.close();
}

/* Chromium's own fake microphone: the real getUserMedia path, the worklet, and events coming back */
async function smoke(url) {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const T = await open(browser, url, { real: true, saves: { yan: blank('yan', 'Yan', { skip: true }) } }), { page } = T;
    await page.click('#plist .pc[data-id="yan"]'); await T.until(() => __t.SCREEN === 'map');
    await page.click('#goIn'); await page.click('#ipb [data-a="mic"]');
    const on = await T.until(() => __t.EAR.state === 'on', 8000);
    check('real microphone path: listening starts', on, await page.evaluate(() => `${__t.EAR.state} ${__t.EAR.why}`));
    check('real microphone path: sound levels arrive', await T.until(() => __t.EL && __t.EL.rms > 0, 4000));
    await page.click('#ipb [data-a="mic"]');
    check('real microphone path: listening stops', await T.until(() => __t.EAR.state === 'off', 3000) && await page.evaluate(() => __t.IN.mic) === false);
    await page.reload(); await page.waitForFunction(() => window.__t);
    check('real microphone path: off stays off after a reload', await page.evaluate(() => JSON.parse(localStorage.getItem('apond.in')).mic) === false);
    check('real microphone path: no script errors', T.errs.length === 0, T.errs.slice(0, 4).join(' | '));
  } finally { await browser.close(); }
}

const { srv, url } = await serve();
const only = process.argv[2] === 'mic' ? 'main' : process.argv[2] || '';
try {
  if (only !== 'smoke') {
    const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    try { for (const [k, f] of [['main', main], ['sync', sync], ['phone', phone]]) if (!only || only === k) await f(browser, url); } finally { await browser.close(); }
  }
  if (MIC && (!only || only === 'smoke' || process.argv[2] === 'mic')) await smoke(url);      /* the real microphone path: only with the microphone on */
} catch (e) { failed++; console.log('FAIL the run stopped:', e && e.stack || e); }
srv.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
