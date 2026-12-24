/* Axolotl Piano Pond: USB piano keyboards.

   A USB keyboard tells the computer exactly which key went down, so nothing has to be guessed. Windows, macOS,
   ChromeOS and Android already carry the driver for any standard ("class compliant") USB-MIDI keyboard, and Chrome,
   Edge and Firefox hand its messages to a web page. This file is the page's side of that: it asks for the keyboard,
   reads its messages, throws away the chatter, follows plugging and unplugging, and turns each key press into one call
   to the game.

   Written for two keyboards:

   Yamaha P71 (the same piano as the P-45), 88 keys.
     - Plugs in with a USB A-to-B cable ("USB TO HOST"). Windows uses its own driver and usually lists it as
       "Digital Piano". Nothing to install.
     - It sends the true key numbers (lowest A = 21, top C = 108), "key up" as a key-down with strength 0, and a
       heartbeat ("active sensing") several times a second. All of that is handled below.
     - It has its own speakers, so the game stays silent when a key is pressed.

   M-Audio Keystation Mini 32 MK3, 32 keys.
     - Plugs in with its USB cable; no driver to install.
     - Its keys run from a C up to a G: C3 (the C below middle C, key 48) to G5 (key 79) at its usual octave. In a
       level its first 25 keys, C to C, are exactly as wide as the keyboard drawn on screen, so the game lines them up
       with the picture, whatever octave the picture shows; the seven keys to the right (C# to G) sit just above it.
       In free play the picture shows all 32 keys where they really are.
     - Its OCTAVE buttons move every key by an octave without telling the computer. The page works out where the
       keyboard is from the keys it sees, and follows it when it moves. "Press the first key on the left" (lineUp)
       makes that exact at once.
     - It makes no sound of its own, so the game plays each note.

   Any other USB-MIDI keyboard works as a plain full-size keyboard; lining up with the picture can be switched on.

   iPhone and iPad browsers (and Safari on a Mac) have no way to reach a USB keyboard: there the microphone is the way.

   The same file runs in tests:  require('./midi.js')(fakeWindow)  */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.PondMidi = factory(root);
})(typeof self !== 'undefined' ? self : this, function (win) {
  'use strict';
  const nav = win.navigator || {}, perf = win.performance || { now: () => Date.now() };
  const STORE = 'apond.midi', OK = 'apond.midi.ok';   /* OK: USB keyboards were allowed on this device before */

  const PROFILES = [
    { kind: 'mini32', test: /keystation\s*mini\s*32|^(m-?audio\s*)?keystation\s*mini\b(?!.*\b(49|61|88)\b)/i, label: 'M-Audio Keystation Mini 32', keys: 32, lowPc: 0, lowGuess: 48, own: false, fit: true },
    { kind: 'p71', test: /p-?71|p-?45|digital piano|yamaha/i, label: 'Digital piano', keys: 88, own: true, fit: false }
  ];
  /* ports that are not keyboards: the system's own loop-back and software synth */
  const SKIP = /midi through|microsoft gs wavetable/i;

  let access = null, timer = null, state = 'off', why = '', cb = {}, lastNote = -1e9;
  const ports = new Map(), devices = new Map(), recent = new Map(), held = new Map();
  const supported = typeof nav.requestMIDIAccess === 'function';

  /* ---------- what is remembered about each keyboard, on this device ---------- */
  function load() { try { return JSON.parse(win.localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
  function save() {
    const all = load();
    devices.forEach(d => { all[d.id] = { low: d.low, guess: d.guess, own: d.own, fit: d.fit, asked: d.asked }; });
    try { win.localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) { /* private window: nothing is kept */ }
  }
  function deviceFor(name, maker) {
    const p = PROFILES.find(x => x.test.test(name) || (x.kind === 'p71' && /yamaha/i.test(maker || ''))) || null;
    const id = p ? p.kind : 'other:' + name.replace(/^midiin\d+\s*\((.*)\)$/i, '$1').trim().toLowerCase();
    if (devices.has(id)) return devices.get(id);
    const kept = load()[id] || {};
    const d = {
      id, kind: p ? p.kind : 'other', name, label: !p ? name : p.kind === 'p71' && /yamaha|p-?71|p-?45/i.test(name + ' ' + (maker || '')) ? 'Yamaha digital piano' : p.label, keys: p ? p.keys : 0, lowPc: p && p.lowPc != null ? p.lowPc : null,
      own: kept.own != null ? kept.own : p ? p.own : false,          /* does it make its own sound? */
      asked: p ? true : !!kept.asked,                                /* has the player been asked that? (only for keyboards not known here) */
      fit: kept.fit != null ? kept.fit : p ? p.fit : false,          /* line its keys up with the picture */
      low: kept.low != null && (!p || p.lowPc == null || ((kept.low - p.lowPc) % 12 + 12) % 12 === 0) ? kept.low : null,                       /* the number its first key on the left sends, once known for sure */
      guess: kept.guess != null && (!p || p.lowPc == null || ((kept.guess - p.lowPc) % 12 + 12) % 12 === 0) ? kept.guess : p && p.lowGuess != null ? p.lowGuess : null,   /* a guess that is not on the right letter was kept by an older version: dropped */
      min: null, max: null, learn: false, moved: false, ports: 0
    };
    devices.set(id, d); return d;
  }

  /* ---------- lining a small keyboard up with the picture ---------- */
  /* where its first key is: known for sure, or worked out from the lowest and highest keys seen so far */
  function lowOf(d) {
    if (d.low != null) return d.low;
    if (d.min == null) return d.guess;
    if (d.lowPc == null || !d.keys) return d.min;
    let best = null;
    for (let L = d.lowPc; L <= d.min; L += 12) if (L >= d.max - (d.keys - 1) && (best == null || Math.abs(L - d.guess) < Math.abs(best - d.guess))) best = L;
    return best != null ? best : d.guess;
  }
  /* every key seen says a little more about where the keyboard is; a key outside where it was thought to be means it moved */
  function track(d, raw) {
    if (d.low != null && d.keys) {
      if (raw < d.low || raw > d.low + d.keys - 1) {                /* the OCTAVE buttons were pressed: follow by whole octaves */
        const k = raw < d.low ? -Math.ceil((d.low - raw) / 12) : Math.ceil((raw - (d.low + d.keys - 1)) / 12);
        d.low += 12 * k; d.moved = true; save(); tell();
      }
      return;
    }
    /* farther apart than the keyboard is wide: it moved, start again from this key */
    const jumped = d.min != null && d.keys > 0 && Math.max(d.max, raw) - Math.min(d.min, raw) > d.keys - 1;
    if (d.min == null || jumped) d.min = d.max = raw; else { if (raw < d.min) d.min = raw; if (raw > d.max) d.max = raw; }
    const g = lowOf(d); if (g != null && g !== d.guess) { d.guess = g; if (jumped) d.moved = true; save(); tell(); }
  }
  /* how many semitones (always whole octaves) to move its notes so the first C on the keyboard is the first key in the picture */
  function shiftFor(d) {
    if (!d.fit) return 0;
    const r = cb.range ? cb.range() : null, low = lowOf(d); if (!r || low == null) return 0;
    const firstC = low + ((12 - low % 12) % 12);
    return 12 * Math.round((r[0] - firstC) / 12);
  }

  /* ---------- reading the messages ---------- */
  /* event times are on the page's clock; the game wants them on the sound clock */
  function audioTime(t) {
    const c = cb.ctx ? cb.ctx() : null; if (!c) return 0;
    const now = perf.now(), age = t > 0 && now - t >= 0 && now - t < 5000 ? now - t : 0;
    return c.currentTime - age / 1000;
  }
  function noteOn(port, raw, vel, t) {
    /* some keyboards show up as two ports and send everything twice */
    const r = recent.get(raw); if (r && Math.abs(t - r.t) < 12 && r.port !== port.id) return; recent.set(raw, { t, port: port.id });
    const d = port.dev;
    if (d.learn) { d.learn = false; d.low = raw; d.min = d.max = raw; d.moved = false; save(); tell(); if (cb.onLearn) cb.onLearn(info(d), raw); return; }      /* "press the first key on the left": not an answer */
    track(d, raw);
    const m = raw + shiftFor(d); lastNote = perf.now();
    if (m < 0 || m > 127) return;
    held.set(port.id + ':' + raw, m);
    if (cb.onNote) cb.onNote(m, { src: 'midi', raw, vel, when: audioTime(t), id: d.id, kind: d.kind, name: d.label, own: !!d.own });
  }
  function noteOff(port, raw, t) {
    const k = port.id + ':' + raw, m = held.get(k); if (m == null) return; held.delete(k);
    if (cb.onOff) cb.onOff(m, { src: 'midi', raw, when: audioTime(t), id: port.dev.id });
  }
  /* One event normally holds one message, but nothing here relies on that: several messages, a missing status byte
     ("running status"), and clock or heartbeat bytes dropped in anywhere are all read correctly; anything cut short is dropped. */
  function parse(d, port, t) {
    let i = 0, status = port.rs || 0; const n = d ? d.length : 0;
    while (i < n) {
      const b = d[i];
      if (b >= 0xF8) { i++; continue; }                                          /* clock, start/stop, heartbeat */
      if (b >= 0xF0) {                                                           /* system messages: skip them whole */
        status = 0;
        if (b === 0xF0) { while (i < n && d[i] !== 0xF7) i++; i++; } else i += b === 0xF2 ? 3 : b === 0xF1 || b === 0xF3 ? 2 : 1;
        continue;
      }
      if (b & 0x80) { status = b; i++; }
      if (!status) { i++; continue; }                                            /* data with nothing before it */
      const hi = status & 0xF0, need = hi === 0xC0 || hi === 0xD0 ? 1 : 2; let a0 = -1, a1 = -1, got = 0;
      while (got < need && i < n) { const x = d[i]; if (x >= 0xF8) { i++; continue; } if (x & 0x80) break; if (got === 0) a0 = x; else a1 = x; got++; i++; }
      if (got < need) { if (i >= n) break; continue; }                           /* cut short */
      if (hi === 0x90 && a1 > 0) noteOn(port, a0, a1, t);
      else if (hi === 0x80 || hi === 0x90) noteOff(port, a0, t);                 /* key up; Yamaha sends it as key-down with strength 0 */
      else if (hi === 0xB0 && a0 === 64 && cb.onPedal) cb.onPedal(a1 >= 64, { src: 'midi', id: port.dev.id });   /* the sustain pedal */
    }
    port.rs = status;
  }

  /* ---------- keyboards coming and going ---------- */
  function info(d) { return { id: d.id, kind: d.kind, name: d.label, own: !!d.own, asked: d.asked, fit: d.fit, keys: d.keys, low: d.low != null ? d.low : null, first: lowOf(d), sure: d.low != null, learning: d.learn, moved: d.moved, shift: shiftFor(d) }; }
  function list() { const out = []; devices.forEach(d => { if (d.ports > 0) out.push(info(d)); }); return out; }
  function setState(s, w) { state = s; why = w || ''; tell(); }
  function tell() { if (cb.onState) cb.onState(state, list(), why); }
  function scan() {
    if (!access) return;
    const seen = new Set(); let changed = false;
    access.inputs.forEach(inp => {
      const name = inp.name || 'USB keyboard';
      if (inp.state === 'disconnected' || SKIP.test(name)) return;
      seen.add(inp.id);
      if (ports.has(inp.id)) return;
      const dev = deviceFor(name, inp.manufacturer), port = { id: inp.id, inp, dev, rs: 0 };
      ports.set(inp.id, port); dev.ports++; changed = true;
      inp.onmidimessage = e => { try { parse(e.data, port, e.timeStamp); } catch (err) { /* one bad message must not stop the keyboard */ } };
      try { const o = inp.open && inp.open(); if (o && o.catch) o.catch(() => {}); } catch (e) { /* opened by the handler anyway */ }
    });
    ports.forEach((port, id) => {
      if (seen.has(id)) return;
      try { port.inp.onmidimessage = null; } catch (e) { /* already gone */ }
      ports.delete(id); port.dev.ports--; changed = true;
      held.forEach((m, k) => { if (k.indexOf(id + ':') === 0) { held.delete(k); if (cb.onOff) cb.onOff(m, { src: 'midi', id: port.dev.id }); } });      /* unplugged with keys down */
    });
    const s = ports.size ? 'on' : 'waiting';
    if (changed || s !== state) setState(s);
  }

  /* ask the browser for the keyboards. Chrome and Edge show a permission question, so call this from a tap. */
  function connect() {
    if (!supported) { setState('unsupported'); return Promise.resolve(state); }
    if (access) { scan(); return Promise.resolve(state); }
    setState('asking');
    return nav.requestMIDIAccess({ sysex: false }).then(a => {
      access = a; a.onstatechange = scan; try { win.localStorage.setItem(OK, '1'); } catch (e) { /* private window */ }
      timer = win.setInterval(scan, 2000);                                       /* Firefox never says when a keyboard is plugged in */
      scan(); return state;
    }, err => {
      const n = (err && err.name) || '';
      setState(n === 'SecurityError' || n === 'NotAllowedError' ? 'denied' : 'error', (err && err.message) || ''); return state;
    });
  }
  /* opts: onNote(key, info), onOff(key, info), onPedal(down, info), onState(state, keyboards, why), onLearn(keyboard, raw),
     ctx() -> AudioContext, range() -> [lowest, highest] key in the picture, or null to leave every key where it is. Connects by itself only when the browser has already been allowed to. */
  function start(opts) {
    cb = opts || {};
    if (!supported) { setState('unsupported'); return Promise.resolve(state); }
    if (access) { scan(); return Promise.resolve(state); }
    const q = nav.permissions && nav.permissions.query ? nav.permissions.query({ name: 'midi' }) : Promise.reject();
    return Promise.resolve(q).then(p => (p && p.state === 'granted' ? connect() : (setState('off'), state)), () => { setState('off'); return state; });
  }
  function stop() {
    if (timer) win.clearInterval(timer); timer = null;
    ports.forEach(port => { try { port.inp.onmidimessage = null; } catch (e) { /* gone */ } port.dev.ports = 0; });
    ports.clear(); held.clear(); recent.clear();
    if (access) access.onstatechange = null; access = null;
    setState('off');
  }
  /* change what is remembered about one keyboard: { own: true|false, fit: true|false } */
  function set(id, v) {
    const d = devices.get(id); if (!d) return;
    if (v.own != null) { d.own = !!v.own; d.asked = true; }
    if (v.fit != null) d.fit = !!v.fit;
    save(); tell();
  }
  /* "press the first key on the left": the next key pressed on this keyboard is taken as its first key */
  function lineUp(id, on) { const d = devices.get(id); if (!d) return; d.learn = on !== false; if (d.learn) d.fit = true; tell(); }
  /* forget where the keyboard was (after the OCTAVE buttons were pressed on purpose, say) */
  function forget(id) { const d = devices.get(id); if (!d) return; d.low = null; d.min = d.max = null; d.moved = false; const p = PROFILES.find(x => x.kind === d.kind); d.guess = p && p.lowGuess != null ? p.lowGuess : null; save(); tell(); }

  return {
    supported, start, connect, stop, set, lineUp, forget, list,
    /* were USB keyboards allowed on this device before? Then the page connects again at the first tap, even where the
       browser cannot say whether it is still allowed */
    get wasOn() { try { return win.localStorage.getItem(OK) === '1'; } catch (e) { return false; } },
    get state() { return state; }, get why() { return why; },
    /* was a key pressed on a USB keyboard within the last few seconds? (the microphone is ignored then: a digital piano's
       own speakers would count every press twice) */
    active(ms) { return perf.now() - lastNote < (ms || 3000); },
    _parse: parse
  };
});
