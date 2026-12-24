/* The USB keyboard layer, tested with stand-in keyboards (no browser, no hardware):  node --test test/midi.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const makeMidi = createRequire(import.meta.url)('../midi.js');

/* a pretend browser window with pretend USB ports */
function world(o = {}) {
  let now = 1000; const store = new Map(Object.entries(o.kept || {})), timers = [], inputs = new Map();
  const access = { inputs, onstatechange: null };
  const win = {
    performance: { now: () => now },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    setInterval: fn => { timers.push(fn); return timers.length; }, clearInterval: id => { timers[id - 1] = null; },
    navigator: o.noMidi ? {} : {
      requestMIDIAccess: () => (o.deny ? Promise.reject(Object.assign(new Error('no'), { name: o.deny })) : Promise.resolve(access)),
      permissions: { query: () => (o.granted ? Promise.resolve({ state: 'granted' }) : o.noQuery ? Promise.reject(new TypeError('x')) : Promise.resolve({ state: 'prompt' })) }
    }
  };
  const w = {
    win, store, access, notes: [], offs: [], states: [], learned: [], range: [60, 84],
    plug(id, name, manufacturer = '') { const p = { id, name, manufacturer, state: 'connected', onmidimessage: null }; inputs.set(id, p); if (access.onstatechange) access.onstatechange(); return p; },
    unplug(id) { inputs.delete(id); if (access.onstatechange) access.onstatechange(); },
    send(id, bytes, dt = 5) { now += dt; const p = inputs.get(id); if (p && p.onmidimessage) p.onmidimessage({ data: Uint8Array.from(bytes), timeStamp: now }); },
    tick() { for (const t of timers) if (t) t(); },
    advance(ms) { now += ms; }
  };
  w.midi = makeMidi(win);
  w.opts = { onNote: (m, i) => w.notes.push({ m, ...i }), onOff: (m, i) => w.offs.push({ m, ...i }), onState: (s, list, why) => w.states.push({ s, list, why }), onLearn: (d, raw) => w.learned.push({ d, raw }), ctx: () => ({ currentTime: 50 }), range: () => w.range };
  return w;
}
const keys = w => w.notes.map(n => n.m);

test('no USB keyboards in this browser (iPhone, Safari): says so, never throws', async () => {
  const w = world({ noMidi: true });
  assert.equal(w.midi.supported, false);
  assert.equal(await w.midi.start(w.opts), 'unsupported');
  assert.equal(await w.midi.connect(), 'unsupported');
});

test('does not ask for permission on its own; asks when the player taps', async () => {
  const w = world(); let asked = 0; const real = w.win.navigator.requestMIDIAccess; w.win.navigator.requestMIDIAccess = () => { asked++; return real(); };
  assert.equal(await w.midi.start(w.opts), 'off'); assert.equal(asked, 0);
  assert.equal(await w.midi.connect(), 'waiting'); assert.equal(asked, 1);
});

test('already allowed earlier: connects by itself', async () => {
  const w = world({ granted: true }); w.plug('a', 'Digital Piano', 'Yamaha Corporation');
  assert.equal(await w.midi.start(w.opts), 'on');
  assert.equal(w.midi.list()[0].name, 'Yamaha digital piano');
});

test('browser cannot say whether it is allowed (Firefox): waits for the tap', async () => {
  const w = world({ noQuery: true });
  assert.equal(await w.midi.start(w.opts), 'off');
});

test('permission refused', async () => {
  const w = world({ deny: 'SecurityError' }); await w.midi.start(w.opts);
  assert.equal(await w.midi.connect(), 'denied');
});

test('Yamaha P71: true key numbers, key-up sent as key-down with strength 0, heartbeat ignored, own sound', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('p', 'Digital Piano'); await w.midi.connect();
  const d = w.midi.list()[0]; assert.equal(d.kind, 'p71'); assert.equal(d.own, true); assert.equal(d.fit, false);
  w.send('p', [0xFE]);                       /* active sensing */
  w.send('p', [0x90, 60, 80]);               /* middle C down */
  w.send('p', [0xFE]);
  w.send('p', [0x90, 60, 0]);                /* middle C up, the Yamaha way */
  w.send('p', [0x90, 21, 30]); w.send('p', [0x80, 21, 64]);      /* lowest A, ordinary key-up */
  w.send('p', [0x90, 108, 100]);             /* top C */
  assert.deepEqual(keys(w), [60, 21, 108]);
  assert.deepEqual(w.offs.map(o => o.m), [60, 21]);
  assert.equal(w.notes[0].own, true); assert.equal(w.notes[0].vel, 80); assert.equal(w.notes[0].src, 'midi');
  assert.ok(Math.abs(w.notes[0].when - 50) < 0.01);
});

test('every channel counts; pedal, pitch wheel, volume knob and program changes are ignored', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('p', 'Digital Piano'); await w.midi.connect();
  w.send('p', [0x93, 62, 70]);               /* channel 4 */
  w.send('p', [0xB0, 64, 127]);              /* sustain pedal */
  w.send('p', [0xE0, 0, 64]);                /* pitch wheel */
  w.send('p', [0xB0, 7, 100]);               /* volume */
  w.send('p', [0xC0, 5]);                    /* program change (one data byte) */
  w.send('p', [0x9F, 64, 70]);               /* channel 16 */
  assert.deepEqual(keys(w), [62, 64]);
});

test('a flood of clock bytes, several messages in one packet, running status, and a message cut short', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('p', 'Digital Piano'); await w.midi.connect();
  for (let i = 0; i < 500; i++) w.send('p', [0xF8], 1);
  w.send('p', [0x90, 60, 70, 0xF8, 62, 70, 64, 0, 0xF8, 0x80, 60, 0]);      /* C down, D down (running status), E "down" with strength 0, C up */
  w.send('p', [0x90, 0xF8, 65, 0xFE, 90]);                                  /* a clock byte in the middle of a message */
  w.send('p', [0xF0, 0x7E, 0x7F, 0x06, 0x01, 0xF7, 0x90, 67, 50]);          /* a system message, then a note */
  w.send('p', [0x90, 69]);                                                  /* cut short: dropped */
  w.send('p', []);                                                          /* empty */
  w.send('p', [0x45, 0x50]);                                                /* stray data after the cut */
  assert.deepEqual(keys(w), [60, 62, 65, 67, 69]);                          /* 69: the stray data completes it by running status, as the standard says */
});

test('a keyboard that shows up as two ports sends each key once', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('a', 'Digital Piano'); w.plug('b', 'MIDIIN2 (Digital Piano)'); await w.midi.connect();
  assert.equal(w.midi.list().length, 1);
  w.send('a', [0x90, 60, 70]); w.send('b', [0x90, 60, 70], 1);
  w.send('a', [0x90, 60, 0]); w.send('b', [0x90, 60, 0], 1);
  w.send('a', [0x90, 60, 70], 300); w.send('b', [0x90, 60, 70], 1);          /* pressed again later: counts again */
  assert.deepEqual(keys(w), [60, 60]);
});

test('unplug and plug back in: followed live, keys held down are let go', async () => {
  const w = world(); await w.midi.start(w.opts); await w.midi.connect();
  assert.equal(w.midi.state, 'waiting');
  w.plug('p', 'Digital Piano'); assert.equal(w.midi.state, 'on');
  w.send('p', [0x90, 60, 70]);
  w.unplug('p'); assert.equal(w.midi.state, 'waiting'); assert.deepEqual(w.offs.map(o => o.m), [60]);
  w.plug('p2', 'Digital Piano'); w.send('p2', [0x90, 62, 70]);
  assert.deepEqual(keys(w), [60, 62]);
});

test('a phone keeps the same port when the keyboard is unplugged and plugged back in: it works again', async () => {
  const w = world({ granted: true }); await w.midi.start(w.opts); const p = w.plug('k', 'Keystation Mini 32 MK3'); let opened = 0; p.open = () => { opened++; return Promise.resolve(p); };
  w.access.onstatechange(); w.send('k', [0x90, 60, 90]); w.send('k', [0x80, 60, 0]);
  p.state = 'disconnected'; w.access.onstatechange(); assert.equal(w.midi.state, 'waiting'); assert.equal(p.onmidimessage, null);
  p.state = 'connected'; w.access.onstatechange(); assert.equal(w.midi.state, 'on'); assert.ok(p.onmidimessage); assert.ok(opened >= 1);
  w.send('k', [0x90, 62, 90]); assert.equal(w.notes.length, 2);
});

test('plugged in before the page asked: found as soon as the player taps Connect', async () => {
  const w = world(); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.start(w.opts); assert.equal(w.midi.state, 'off'); assert.equal(w.midi.wasOn, false);
  assert.equal(await w.midi.connect(), 'on'); assert.equal(w.midi.list()[0].kind, 'mini32'); assert.equal(w.midi.wasOn, true);
});

test('the Keystation found by other names a phone may give it', async () => {
  for (const n of ['Keystation Mini 32 MK3 MIDI 1', 'M-Audio Keystation Mini', 'Keystation Mini 32']) { const w = world({ granted: true }); w.plug('k', n, 'M-Audio'); await w.midi.start(w.opts); assert.equal(w.midi.list()[0].kind, 'mini32', n); }
  const w = world({ granted: true }); w.plug('k', 'Keystation 49 MK3', 'M-Audio'); await w.midi.start(w.opts); assert.equal(w.midi.list()[0].kind, 'other');
});

test('a browser that never announces new keyboards (Firefox): found by looking again', async () => {
  const w = world(); await w.midi.start(w.opts); await w.midi.connect();
  w.access.onstatechange = null; w.access.inputs.set('p', { id: 'p', name: 'Digital Piano', state: 'connected', onmidimessage: null });
  assert.equal(w.midi.state, 'waiting'); w.tick(); assert.equal(w.midi.state, 'on');
});

test('the system loop-back port is not a keyboard', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('t', 'Midi Through Port-0'); w.plug('g', 'Microsoft GS Wavetable Synth'); await w.midi.connect();
  assert.equal(w.midi.state, 'waiting');
});

test('Keystation Mini 32: no sound of its own; its first two octaves line up with the picture', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.connect();
  const d = w.midi.list()[0]; assert.equal(d.kind, 'mini32'); assert.equal(d.own, false); assert.equal(d.fit, true);
  assert.equal(d.first, 48);                 /* its keys run C3-G5 (48-79) at its usual octave */
  /* the picture shows C4-C6 (60-84): its first C (48) is the first key of the picture */
  w.range = [60, 84]; w.send('k', [0x90, 48, 70]); w.send('k', [0x90, 72, 70]);
  /* the picture shows C3-C5 (48-72): nothing to move */
  w.range = [48, 72]; w.send('k', [0x90, 48, 70]); w.send('k', [0x90, 72, 70]);
  /* the bass keys C2-C4 (36-60); its top G lands just above the picture */
  w.range = [36, 60]; w.send('k', [0x90, 48, 70]); w.send('k', [0x90, 79, 70]);
  /* no picture to line up with (free play): every key stays where it is */
  w.range = null; w.send('k', [0x90, 48, 70]); w.send('k', [0x90, 79, 70]);
  assert.deepEqual(keys(w), [60, 84, 48, 72, 36, 67, 48, 79]);
  assert.equal(w.notes[0].own, false);
});

test('Keystation Mini 32 an octave lower than guessed: found from the keys played', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.connect();
  w.range = [60, 84];
  /* OCTAVE - was pressed: its keys really send 36-67 */
  w.send('k', [0x90, 60, 70]);               /* could be either: taken with the guess (first key 48), so shown as 72 */
  w.send('k', [0x90, 40, 70]);               /* below 48: the first key must be 36. From now on 36 is the first key of the picture */
  w.send('k', [0x90, 36, 70]); w.send('k', [0x90, 60, 70]);
  assert.deepEqual(keys(w), [72, 64, 60, 84]);
  assert.equal(w.midi.list()[0].first, 36);
  assert.equal(JSON.parse(w.store.get('apond.midi')).mini32.guess, 36);      /* remembered for next time */
});

test('a guess kept by the older version (keys from an F) is dropped', async () => {
  const w = world({ kept: { 'apond.midi': JSON.stringify({ mini32: { guess: 53, low: null, own: false, fit: true, asked: true } }) } });
  await w.midi.start(w.opts); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.connect();
  assert.equal(w.midi.list()[0].first, 48);
});

test('"press the first key on the left" makes it exact, is not an answer, and is remembered', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.connect();
  w.range = [48, 72]; w.midi.lineUp('mini32'); assert.equal(w.midi.list()[0].learning, true);
  w.send('k', [0x90, 36, 70]);
  assert.deepEqual(keys(w), []); assert.equal(w.learned[0].raw, 36);
  assert.equal(w.midi.list()[0].low, 36); assert.equal(w.midi.list()[0].sure, true); assert.equal(w.midi.list()[0].first, 36);
  w.send('k', [0x90, 36, 70]); w.send('k', [0x90, 60, 70]);
  assert.deepEqual(keys(w), [48, 72]);
  /* a new visit: still lined up */
  const w2 = world({ kept: { 'apond.midi': w.store.get('apond.midi') } }); await w2.midi.start(w2.opts); w2.plug('k', 'Keystation Mini 32 MK3'); await w2.midi.connect();
  w2.range = [60, 84]; w2.send('k', [0x90, 36, 70]);
  assert.deepEqual(keys(w2), [60]);
});

test('the OCTAVE buttons were pressed: a key outside the keyboard gives it away and the page follows', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.connect();
  w.range = [60, 84]; w.midi.lineUp('mini32'); w.send('k', [0x90, 48, 70]);  /* first key = 48, keys run 48-79 */
  w.send('k', [0x90, 48, 70]);               /* 60 */
  /* OCTAVE + once: every key now sends 12 more (60-91). Its 25th key, the top C of the picture, sends 84. */
  w.send('k', [0x90, 84, 70]);               /* outside 48-79: the keyboard moved up an octave */
  w.send('k', [0x90, 60, 70]);               /* its first key now sends 60 */
  assert.deepEqual(keys(w), [60, 84, 60]);
  assert.equal(w.midi.list()[0].moved, true); assert.equal(w.midi.list()[0].low, 60); assert.equal(w.midi.list()[0].first, 60);
  /* OCTAVE - twice */
  w.send('k', [0x90, 36, 70]);               /* its first key, now sending 36 */
  w.send('k', [0x90, 48, 70]);
  assert.deepEqual(keys(w).slice(3), [60, 72]);
  assert.equal(w.midi.list()[0].first, 36);
  w.midi.forget('mini32'); assert.equal(w.midi.list()[0].sure, false);
});

test('the sustain pedal is passed on, down and up', async () => {
  const w = world(); const ped = []; await w.midi.start({ ...w.opts, onPedal: (on, i) => ped.push(on) }); w.plug('k', 'Keystation Mini 32 MK3'); await w.midi.connect();
  w.send('k', [0xB0, 64, 127]); w.send('k', [0xB0, 7, 100]); w.send('k', [0xB0, 64, 0]);
  assert.deepEqual(ped, [true, false]);
});

test('any other keyboard: plain key numbers, the player is asked once whether it makes its own sound', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('x', 'Some Brand 61'); await w.midi.connect();
  const d = w.midi.list()[0]; assert.equal(d.kind, 'other'); assert.equal(d.asked, false); assert.equal(d.fit, false);
  w.send('x', [0x90, 36, 70]); assert.deepEqual(keys(w), [36]); assert.equal(w.notes[0].own, false);
  w.midi.set(d.id, { own: true }); assert.equal(w.midi.list()[0].asked, true);
  w.send('x', [0x90, 38, 70]); assert.equal(w.notes[1].own, true);
  /* a small one can be lined up too: after pressing its first key (a C sending 48) the picture's first key is that C */
  w.midi.lineUp(d.id); w.send('x', [0x90, 48, 70]); w.range = [36, 60]; w.send('x', [0x90, 50, 70]);
  assert.deepEqual(keys(w), [36, 38, 38]);
});

test('"a USB key was just pressed" lasts a few seconds (the microphone is ignored meanwhile)', async () => {
  const w = world(); await w.midi.start(w.opts); w.plug('p', 'Digital Piano'); await w.midi.connect();
  assert.equal(w.midi.active(), false); w.send('p', [0x90, 60, 70]); assert.equal(w.midi.active(), true);
  w.advance(4000); assert.equal(w.midi.active(), false);
});

test('stop lets go of everything', async () => {
  const w = world(); await w.midi.start(w.opts); const p = w.plug('p', 'Digital Piano'); await w.midi.connect();
  w.midi.stop(); assert.equal(w.midi.state, 'off'); assert.equal(p.onmidimessage, null);
  w.send('p', [0x90, 60, 70]); assert.deepEqual(keys(w), []);
});
