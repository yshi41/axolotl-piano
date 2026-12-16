/* Piano Pond save service: node --test test/worker.test.mjs
   The save rules (worker/src/logic.mjs), the Worker's fetch handler (worker/src/index.js) against an in-memory D1, and
   the Playwright stand-in (test/mockcloud.mjs) held to the Worker's answers. The D1 here is Node's own SQLite behind
   the few D1 calls the Worker makes, so the Worker's SQL really runs. Nothing touches the network or the real saves. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { validId, isTestId, clean, mergeSave, sameSave, KIDS, MAX_SAVE } from '../worker/src/logic.mjs';
import { mockCloud } from './mockcloud.mjs';

/* ---------- helpers ---------- */
const save = (id, over = {}) => ({ id, name: 'Axo', morph: 'pink', acc: 'none', owned: ['pink', 'gold', 'none'], xp: 0, shells: 0, lv: {}, badges: [], skip: false, t: 1000, ...over });
const copy = o => JSON.parse(JSON.stringify(o));
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
const CHOICES = ['name', 'morph', 'acc', 'shells', 'skip'];
const choices = s => Object.fromEntries(CHOICES.map(k => [k, s[k]]));
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- ids ---------- */
test('ids: the three kids and qa test ids, nothing else', () => {
  assert.deepEqual(KIDS, ['charlie', 'riley', 'yan']);
  for (const id of ['charlie', 'riley', 'yan', 'qa1', 'qaz', 'qa0twodevices', 'qa' + 'a'.repeat(21)]) assert.equal(validId(id), true, id);
  for (const id of ['', 'qa', 'qa' + 'a'.repeat(22), 'qa-1', 'qa_1', 'qa 1', 'QA1', 'qaA', 'Charlie', 'charlie ', ' yan', 'yan\n', 'qa1\n', 'bob', 'p1abc23', 'charlie/x', '../yan', 'yan%20', 'constructor', null, undefined, 7, {}, ['yan']])
    assert.equal(validId(id), false, JSON.stringify(id));
  for (const id of ['qa1', 'qa' + '9'.repeat(21)]) assert.equal(isTestId(id), true, id);
  for (const id of ['charlie', 'riley', 'yan', 'qa', 'qa-1', 'QA1', 'xqa1', null, undefined, 3]) assert.equal(isTestId(id), false, JSON.stringify(id));
});

/* ---------- clean ---------- */
test('clean: a save from the game comes back as it went in', () => {
  const a = save('charlie', { name: 'Charlie', morph: 'lav', acc: 'crown', owned: ['lav', 'pink', 'gold', 'none', 'crown'], xp: 340, shells: 55,
    lv: { tap: { stars: 3, plays: 4 }, c: { stars: 1, plays: 1 }, constructor: { stars: 2, plays: 2 } }, badges: [0, 1], skip: true, t: 1797379200000 });
  freeze(a);
  assert.deepEqual(clean(a, 'charlie'), a);
  assert.deepEqual(clean(copy(a), 'charlie'), a);
  assert.notEqual(clean(a, 'charlie'), a, 'a copy, not the same object');
  assert.deepEqual(Object.keys(clean(a, 'charlie')), ['id', 'name', 'morph', 'acc', 'owned', 'xp', 'shells', 'lv', 'badges', 'skip', 't']);
});

test('clean: tidies what is merely untidy', () => {
  const messy = freeze({ ...save('qa1'), name: '   ' + 'x'.repeat(60) + '  ', morph: 'm'.repeat(40), acc: 'a'.repeat(40), xp: 10.6, shells: 3.2, t: 1234.5,
    owned: ['pink', 'pink', 7, null, '', 'w'.repeat(25), 'gold', ['x'], { id: 'bow' }], badges: [1, 1, 2.5, -1, '3', null, 0, Infinity, NaN],
    lv: { c: { stars: 9, plays: 0, junk: 1 }, de: { stars: 0, plays: 2.4 }, mood: { stars: 2.5, plays: 7 } }, extra: 'dropped', deleted: true });
  assert.deepEqual(clean(messy, 'qa1'), { id: 'qa1', name: 'x'.repeat(40), morph: 'm'.repeat(24), acc: 'a'.repeat(24), owned: ['pink', 'gold'], xp: 11, shells: 3,
    lv: { c: { stars: 3, plays: 1 }, de: { stars: 1, plays: 2 }, mood: { stars: 3, plays: 7 } }, badges: [1, 0], skip: false, t: 1234.5 });
  /* lists stop at 200, keeping the first ones */
  const long = clean(save('qa1', { owned: Array.from({ length: 300 }, (_, i) => 'look' + i), badges: Array.from({ length: 300 }, (_, i) => i) }), 'qa1');
  assert.equal(long.owned.length, 200); assert.equal(long.owned[199], 'look199');
  assert.equal(long.badges.length, 200); assert.equal(long.badges[199], 199);
  /* 200 levels are fine; an emoji name is cut between characters, not through one */
  const lv = Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['lv' + i, { stars: 1, plays: 1 }]));
  assert.equal(Object.keys(clean(save('qa1', { lv }), 'qa1').lv).length, 200);
  assert.equal(clean(save('qa1', { name: '🦎'.repeat(50) }), 'qa1').name, '🦎'.repeat(40));
  assert.equal(Object.is(clean(save('qa1', { xp: -0, shells: 0.2 }), 'qa1').xp, 0), true, '-0 is stored as 0');
});

test('clean: refuses what is not a save', () => {
  const good = save('yan', { lv: { c: { stars: 2, plays: 3 } } }), ok = { stars: 1, plays: 1 };
  assert.ok(clean(good, 'yan'));
  for (const x of [null, undefined, 'x', 7, true, [], [good], () => good]) assert.equal(clean(x, 'yan'), null, 'not an object: ' + JSON.stringify(x));
  const cases = [
    ['the id is another player', { id: 'riley' }], ['the id is not a string', { id: 7 }],
    ['name is not a string', { name: 5 }], ['morph is not a string', { morph: null }], ['acc is not a string', { acc: ['none'] }],
    ['skip is not true or false', { skip: 'yes' }], ['skip is a number', { skip: 0 }],
    ['xp is negative', { xp: -1 }], ['xp is NaN', { xp: NaN }], ['xp is Infinity', { xp: Infinity }], ['xp is a string', { xp: '10' }], ['xp is null', { xp: null }],
    ['shells are negative', { shells: -0.5 }], ['shells are a string', { shells: '3' }], ['t is negative', { t: -5 }], ['t is a date string', { t: '2026-12-15' }],
    ['owned is not a list', { owned: 'pink' }], ['owned is an object', { owned: { 0: 'pink' } }], ['badges are not a list', { badges: { 0: 1 } }], ['badges are a number', { badges: 3 }],
    ['lv is a list', { lv: [] }], ['lv is null', { lv: null }], ['lv is a string', { lv: 'c' }],
    ['a level id has a capital', { lv: { Tap: ok } }], ['a level id has a dash', { lv: { 'treb-1': ok } }], ['a level id is 17 long', { lv: { ['a'.repeat(17)]: ok } }],
    ['a level id is empty', { lv: { '': ok } }], ['a level id has a space', { lv: { 'c ': ok } }], ['a level is called __proto__', { lv: JSON.parse('{"__proto__":{"stars":1,"plays":1}}') }],
    ['a level is not an object', { lv: { c: 3 } }], ['a level is null', { lv: { c: null } }], ['a level is a list', { lv: { c: [3, 1] } }],
    ['stars are a string', { lv: { c: { stars: '3', plays: 1 } } }], ['stars are missing', { lv: { c: { plays: 1 } } }], ['stars are NaN', { lv: { c: { stars: NaN, plays: 1 } } }],
    ['plays are negative', { lv: { c: { stars: 1, plays: -2 } } }], ['plays are missing', { lv: { c: { stars: 1 } } }],
    ['there are 201 levels', { lv: Object.fromEntries(Array.from({ length: 201 }, (_, i) => ['lv' + i, ok])) }]
  ];
  for (const [why, over] of cases) assert.equal(clean({ ...good, ...over }, 'yan'), null, why);
  for (const k of Object.keys(good)) assert.equal(clean(without(good, k), 'yan'), null, k + ' is missing');
  assert.equal(clean(without(good, 'id'), undefined), null, 'no id on either side');
  assert.equal(clean(good, 'riley'), null, 'the address names another player');
  /* under 32 KB: one byte under passes, 32 KB does not (bytes, not characters) */
  const pad = n => ({ ...good, pad: 'x'.repeat(n - JSON.stringify({ ...good, pad: '' }).length) });
  assert.equal(JSON.stringify(pad(MAX_SAVE)).length, MAX_SAVE);
  assert.ok(clean(pad(MAX_SAVE - 1), 'yan'), 'one byte under 32 KB');
  assert.equal(clean(pad(MAX_SAVE), 'yan'), null, '32 KB');
  assert.equal(clean({ ...good, pad: 'é'.repeat(MAX_SAVE / 2) }, 'yan'), null, '16 K two-byte characters are 32 KB');
  const loop = { ...good }; loop.self = loop;
  assert.equal(clean(loop, 'yan'), null, 'something JSON cannot write');
});

/* ---------- mergeSave ---------- */
test('mergeSave: with nothing stored, the save is kept as it is', () => {
  const a = freeze(save('yan', { lv: { c: { stars: 2, plays: 3 } }, xp: 40, badges: [0], shells: 7, skip: true }));
  for (const old of [null, undefined]) {
    const m = mergeSave(old, a);
    assert.deepEqual(m, a);
    assert.ok(m !== a && m.lv !== a.lv && m.lv.c !== a.lv.c && m.owned !== a.owned && m.badges !== a.badges, 'a copy all the way down');
  }
});

test('mergeSave: stars, plays and xp never drop; levels from both are kept', () => {
  const old = save('yan', { t: 2000, xp: 120, lv: { c: { stars: 3, plays: 5 }, de: { stars: 1, plays: 9 }, abc: { stars: 2, plays: 2 } } });
  const inc = save('yan', { t: 3000, xp: 80, lv: { c: { stars: 1, plays: 7 }, de: { stars: 2, plays: 4 }, tap: { stars: 3, plays: 1 } } });
  const want = { c: { stars: 3, plays: 7 }, de: { stars: 2, plays: 9 }, abc: { stars: 2, plays: 2 }, tap: { stars: 3, plays: 1 } };
  const m = mergeSave(old, inc);
  assert.deepEqual(m.lv, want);
  assert.deepEqual(Object.keys(m.lv), ['c', 'de', 'abc', 'tap'], 'stored levels first, new ones after');
  assert.equal(m.xp, 120);
  /* the other way round (the stale device is the stored one): the same progress */
  const r = mergeSave(inc, old);
  assert.deepEqual(r.lv, want); assert.equal(r.xp, 120);
  /* a newer save with nothing in it takes nothing away */
  const empty = mergeSave(m, save('yan', { t: 9000, xp: 0, lv: {}, owned: [], badges: [] }));
  assert.deepEqual(empty.lv, want); assert.equal(empty.xp, 120); assert.deepEqual(empty.owned, m.owned);
  /* a level called constructor is a level like any other */
  const c = mergeSave(save('yan', { lv: { constructor: { stars: 1, plays: 2 } } }), save('yan', { lv: { constructor: { stars: 3, plays: 1 }, tap: { stars: 1, plays: 1 } } }));
  assert.deepEqual(c.lv, { constructor: { stars: 3, plays: 2 }, tap: { stars: 1, plays: 1 } });
});

test('mergeSave: owned and badges are joined, once each, in a steady order', () => {
  const old = save('yan', { owned: ['pink', 'gold', 'none', 'wild'], badges: [0, 2] });
  const inc = save('yan', { owned: ['pink', 'none', 'bow', 'gold', 'crown'], badges: [1, 0, 3] });
  const m = mergeSave(old, inc);
  assert.deepEqual(m.owned, ['pink', 'gold', 'none', 'wild', 'bow', 'crown']);
  assert.deepEqual(m.badges, [0, 2, 1, 3]);
  /* joined lists stop at 200 without losing what was stored */
  const a = save('yan', { owned: Array.from({ length: 150 }, (_, i) => 'a' + i) }), b = save('yan', { owned: Array.from({ length: 150 }, (_, i) => 'b' + i) });
  const big = mergeSave(a, b);
  assert.equal(big.owned.length, 200); assert.deepEqual(big.owned.slice(0, 150), a.owned); assert.equal(big.owned[199], 'b49');
  assert.deepEqual(mergeSave(big, b), big);
});

test('mergeSave: name, morph, acc, shells and skip follow the save made last; a tie goes to the incoming one', () => {
  const old = save('yan', { name: 'Old', morph: 'wild', acc: 'bow', shells: 90, skip: true, t: 5000 });
  const newer = save('yan', { name: 'New', morph: 'lav', acc: 'crown', shells: 10, skip: false, t: 6000 });
  const stale = save('yan', { name: 'Stale', morph: 'glow', acc: 'top', shells: 500, skip: false, t: 4000 });
  const tie = save('yan', { name: 'Tie', morph: 'mel', acc: 'party', shells: 0, skip: false, t: 5000 });
  let m = mergeSave(old, newer);
  assert.deepEqual(choices(m), choices(newer)); assert.equal(m.t, 6000);
  m = mergeSave(old, stale);
  assert.deepEqual(choices(m), choices(old), 'an older save does not bring its choices back'); assert.equal(m.t, 5000, 't is the later of the two');
  m = mergeSave(old, tie);
  assert.deepEqual(choices(m), choices(tie)); assert.equal(m.t, 5000);
  /* spending is kept: fewer shells in the newer save is what stands */
  assert.equal(mergeSave(save('yan', { shells: 200, t: 1 }), save('yan', { shells: 60, t: 2 })).shells, 60);
});

test('mergeSave: sending a save again changes nothing, and neither save is touched', () => {
  const old = save('yan', { name: 'Old', morph: 'wild', shells: 90, t: 5000, xp: 50, owned: ['pink', 'wild'], badges: [0], lv: { c: { stars: 3, plays: 5 }, de: { stars: 1, plays: 9 } } });
  const inc = save('yan', { name: 'New', morph: 'lav', shells: 10, t: 6000, xp: 70, owned: ['lav', 'pink'], badges: [1], lv: { c: { stars: 1, plays: 7 }, tap: { stars: 2, plays: 1 } } });
  const before = [JSON.stringify(old), JSON.stringify(inc)];
  freeze(old); freeze(inc);   /* a frozen save throws if anything writes to it */
  const m = mergeSave(old, inc);
  assert.deepEqual([JSON.stringify(old), JSON.stringify(inc)], before);
  assert.ok(m.lv !== old.lv && m.lv !== inc.lv && m.lv.c !== old.lv.c && m.lv.tap !== inc.lv.tap && m.owned !== old.owned && m.owned !== inc.owned, 'the result shares nothing with either');
  assert.deepEqual(mergeSave(m, inc), m);
  assert.deepEqual(mergeSave(m, old), m);
  assert.deepEqual(mergeSave(m, m), m);
  assert.deepEqual(mergeSave(old, old), old);
  assert.equal(sameSave(mergeSave(m, inc), m), true);
});

test('mergeSave: the rules hold for 500 random pairs of saves', () => {
  const r = rng(20261215), pickN = a => a.filter(() => r() < .5).sort(() => r() - .5), int = n => Math.floor(r() * n);
  const LEVELS = ['tap', 'c', 'de', 'abc', 'fgab', 'hilo', 'step', 'half', 'sharp', 'staff', 'treb1', 'treb2', 'bass1', 'chord', 'mood', 'buns', 'mary', 'star', 'ode', 'constructor'];
  const LOOKS = ['pink', 'gold', 'wild', 'lav', 'mel', 'copper', 'glow', 'none', 'bow', 'party', 'phones', 'baton', 'top', 'crown'];
  const random = () => save('qa1', { name: 'N' + int(5), morph: LOOKS[int(7)], acc: LOOKS[7 + int(7)], owned: pickN(LOOKS), xp: int(400), shells: int(300),
    lv: Object.fromEntries(pickN(LEVELS).map(k => [k, { stars: 1 + int(3), plays: 1 + int(9) }])), badges: pickN([0, 1, 2, 3, 4]), skip: r() < .5, t: 1000 * (1 + int(3)) });
  for (let i = 0; i < 500; i++) {
    const a = freeze(random()), b = freeze(random()), m = mergeSave(a, b);
    for (const s of [a, b]) {
      for (const k of Object.keys(s.lv)) assert.ok(m.lv[k].stars >= s.lv[k].stars && m.lv[k].plays >= s.lv[k].plays, 'stars and plays never drop');
      assert.ok(m.xp >= s.xp, 'xp never drops');
      assert.ok(s.owned.every(x => m.owned.includes(x)) && s.badges.every(x => m.badges.includes(x)), 'nothing unlocked is lost');
    }
    assert.equal(Object.keys(m.lv).length, new Set([...Object.keys(a.lv), ...Object.keys(b.lv)]).size);
    assert.equal(m.owned.length, new Set([...a.owned, ...b.owned]).size); assert.equal(m.badges.length, new Set([...a.badges, ...b.badges]).size);
    assert.equal(m.xp, Math.max(a.xp, b.xp)); assert.equal(m.t, Math.max(a.t, b.t));
    assert.deepEqual(choices(m), choices(b.t >= a.t ? b : a));
    assert.deepEqual(mergeSave(m, b), m, 'the incoming save again');
    if (a.t !== b.t) assert.deepEqual(mergeSave(m, a), m, 'the stored save again');
    assert.deepEqual(clean(m, 'qa1'), m, 'what is stored is itself a clean save');
  }
});

/* ---------- the Worker, end to end ---------- */
/* D1 as the Worker uses it (prepare, bind, first, all, run, batch) over an in-memory SQLite database.
   log: every statement run; before(sql): called ahead of each one; fail: every statement throws. */
function fakeD1() {
  const sql = new DatabaseSync(':memory:');
  const db = { sql, log: [], before: null, fail: false };
  const use = (text, go) => { if (db.fail) throw new Error('D1_ERROR: the database is away'); db.log.push(text); if (db.before) db.before(text); return go(sql.prepare(text)); };
  const stmt = (text, args = []) => ({
    bind: (...a) => stmt(text, a),
    async first() { return use(text, s => { const r = s.get(...args); return r ? { ...r } : null; }); },
    async all() { return use(text, s => ({ success: true, meta: {}, results: s.all(...args).map(r => ({ ...r })) })); },
    async run() { return use(text, s => { const r = s.run(...args); return { success: true, meta: { changes: Number(r.changes) }, results: [] }; }); }
  });
  db.prepare = text => stmt(text);
  db.batch = async list => {
    sql.exec('BEGIN');
    try { const out = []; for (const s of list) out.push(await s.run()); sql.exec('COMMIT'); return out; } catch (e) { sql.exec('ROLLBACK'); throw e; }
  };
  db.count = (table, id) => sql.prepare(`SELECT COUNT(*) AS c FROM ${table} WHERE id = ?`).get(id).c;
  db.history = id => sql.prepare('SELECT n, id, rev, data, at FROM pp_history WHERE id = ? ORDER BY n').all(id).map(r => ({ ...r }));
  db.writes = () => db.log.filter(s => /^(INSERT|UPDATE|DELETE)/.test(s));
  return db;
}
const ORIGIN = 'https://piano-pond-saves.test';
let loads = 0;
/* a Worker of its own for each test (the Worker remembers that it has made its tables), with an empty database */
async function service() {
  const worker = (await import(new URL('../worker/src/index.js?load=' + (++loads), import.meta.url).href)).default, db = fakeD1();
  /* every answer, whatever its status, must carry the CORS headers */
  async function call(method, path, body, headers = {}) {
    const init = { method, headers };
    if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
    const res = await worker.fetch(new Request(ORIGIN + path, init), { DB: db });
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*', `${method} ${path} -> ${res.status} carries the CORS header`);
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch (e) {}
    return { status: res.status, json, text, headers: res.headers };
  }
  return { db, call, get: path => call('GET', path), post: (path, body, headers) => call('POST', path, body, headers) };
}
const isRow = (r, id, rev) => { assert.deepEqual(Object.keys(r), ['id', 'rev', 'updated_at', 'data']); assert.equal(r.id, id); assert.equal(r.rev, rev); assert.equal(new Date(r.updated_at).toISOString(), r.updated_at); };

test('worker: GET /saves/:id is 404 until something is saved, then the row', async () => {
  const { get, post } = await service();
  let r = await get('/saves/charlie');
  assert.equal(r.status, 404); assert.deepEqual(r.json, { error: 'not_found' });
  const a = save('charlie', { name: 'Charlie', xp: 30, lv: { tap: { stars: 2, plays: 1 } } });
  r = await post('/saves/charlie', { data: a });
  assert.equal(r.status, 200); isRow(r.json, 'charlie', 1); assert.deepEqual(r.json.data, a);
  assert.match(r.headers.get('Content-Type'), /application\/json/); assert.equal(r.headers.get('Cache-Control'), 'no-store');
  const g = await get('/saves/charlie');
  assert.equal(g.status, 200); assert.deepEqual(g.json, r.json);
  assert.equal((await get('/saves/riley')).status, 404, 'the other kids are untouched');
});

test('worker: GET /saves lists the kids that have a save, never test ids', async () => {
  const { get, post } = await service();
  let r = await get('/saves');
  assert.equal(r.status, 200); assert.deepEqual(r.json, { saves: [] });
  await post('/saves/yan', { data: save('yan', { name: 'Yan' }) });
  await post('/saves/qa1', { data: save('qa1', { name: 'Test' }) });
  await post('/saves/charlie', { data: save('charlie', { name: 'Charlie' }) });
  await post('/saves/charlie', { data: save('charlie', { name: 'Charlie', xp: 5, t: 2000 }) });
  r = await get('/saves');
  assert.deepEqual(r.json.saves.map(s => s.id), ['charlie', 'yan']);
  isRow(r.json.saves[0], 'charlie', 2); isRow(r.json.saves[1], 'yan', 1);
  assert.equal(r.json.saves[0].data.xp, 5); assert.equal(r.json.saves[1].data.name, 'Yan');
  assert.equal((await get('/saves/qa1')).json.data.name, 'Test', 'a test id is still there by name');
});

test('worker: POST merges with the stored save and keeps every version in the history', async () => {
  const { db, get, post } = await service();
  const ipad = save('riley', { name: 'Riley', morph: 'wild', shells: 40, xp: 120, t: 5000, owned: ['pink', 'gold', 'none', 'wild'], badges: [0], lv: { tap: { stars: 3, plays: 4 }, c: { stars: 1, plays: 2 } } });
  const laptop = save('riley', { name: 'Ri', morph: 'pink', shells: 15, xp: 90, t: 6000, owned: ['pink', 'gold', 'none', 'bow'], badges: [1], lv: { tap: { stars: 1, plays: 6 }, de: { stars: 2, plays: 1 } } });
  let r = await post('/saves/riley', { data: ipad });
  isRow(r.json, 'riley', 1);
  r = await post('/saves/riley', { data: laptop });
  assert.equal(r.status, 200); isRow(r.json, 'riley', 2);
  const merged = { id: 'riley', name: 'Ri', morph: 'pink', acc: 'none', owned: ['pink', 'gold', 'none', 'wild', 'bow'], xp: 120, shells: 15,
    lv: { tap: { stars: 3, plays: 6 }, c: { stars: 1, plays: 2 }, de: { stars: 2, plays: 1 } }, badges: [0, 1], skip: false, t: 6000 };
  assert.deepEqual(r.json.data, merged);
  assert.deepEqual((await get('/saves/riley')).json, r.json);
  /* the iPad, still on its old copy, saves again: nothing it lacks is taken away and its old choices do not come back */
  r = await post('/saves/riley', { data: { ...ipad, xp: 130, t: 5500, lv: { ...ipad.lv, abc: { stars: 1, plays: 1 } } } });
  isRow(r.json, 'riley', 3);
  assert.deepEqual(r.json.data, { ...merged, xp: 130, lv: { ...merged.lv, abc: { stars: 1, plays: 1 } } });
  const h = db.history('riley');
  assert.deepEqual(h.map(x => x.rev), [1, 2, 3]);
  assert.deepEqual(JSON.parse(h[0].data), ipad); assert.deepEqual(JSON.parse(h[1].data), merged); assert.deepEqual(JSON.parse(h[2].data), r.json.data);
  assert.equal(h[2].at, r.json.updated_at);
  assert.equal(db.count('pp_saves', 'riley'), 1);
});

test('worker: a POST that changes nothing writes nothing and returns the stored row', async () => {
  const { db, get, post } = await service();
  const a = save('yan', { xp: 50, t: 5000, lv: { tap: { stars: 3, plays: 4 } }, badges: [0] });
  const first = (await post('/saves/yan', { data: a })).json;
  db.log.length = 0;
  /* the same save again, the same with its fields in another order, and an older one with less in it */
  const reordered = Object.fromEntries(Object.entries(a).reverse());
  const older = save('yan', { name: 'Before', xp: 10, t: 4000, owned: ['pink'], lv: { tap: { stars: 1, plays: 2 } } });
  for (const data of [a, reordered, older]) {
    const r = await post('/saves/yan', { data });
    assert.equal(r.status, 200); assert.deepEqual(r.json, first);
  }
  assert.deepEqual(db.writes(), [], 'no INSERT, UPDATE or DELETE ran');
  assert.equal(db.history('yan').length, 1);
  assert.deepEqual((await get('/saves/yan')).json, first);
});

test('worker: reset replaces the save, for test ids and the test player only', async () => {
  const { db, get, post } = await service();
  const full = save('qa7', { xp: 500, shells: 80, t: 9000, owned: ['pink', 'gold', 'none', 'crown'], badges: [0, 1, 2], lv: { tap: { stars: 3, plays: 9 }, c: { stars: 3, plays: 3 } } });
  const blank = save('qa7', { t: 100 });
  await post('/saves/qa7', { data: full });
  /* without reset, the blank save changes nothing */
  let r = await post('/saves/qa7', { data: blank });
  isRow(r.json, 'qa7', 1); assert.deepEqual(r.json.data, full);
  r = await post('/saves/qa7', { data: blank, reset: true });
  assert.equal(r.status, 200); isRow(r.json, 'qa7', 2); assert.deepEqual(r.json.data, blank);
  assert.deepEqual((await get('/saves/qa7')).json.data, blank);
  assert.deepEqual(db.history('qa7').map(h => h.rev), [1, 2], 'the save that was replaced is still in the history');
  /* a reset to what is already there writes nothing; only reset: true is a reset */
  r = await post('/saves/qa7', { data: blank, reset: true }); isRow(r.json, 'qa7', 2);
  r = await post('/saves/qa7', { data: full, reset: 'yes' }); isRow(r.json, 'qa7', 3); assert.deepEqual(r.json.data, { ...full });
  /* the test player's tools take progress away on purpose, so that save may be reset too */
  const big = save('yan', { xp: 300, t: 9000, lv: { tap: { stars: 3, plays: 9 } } }), egg = save('yan', { t: 9500 });
  await post('/saves/yan', { data: big });
  r = await post('/saves/yan', { data: egg, reset: true });
  assert.equal(r.status, 200); isRow(r.json, 'yan', 2); assert.deepEqual(r.json.data, egg);
  assert.deepEqual(db.history('yan').map(h => h.rev), [1, 2], 'what was there before is still in the history');
  /* a kid's save cannot be reset: refused, nothing written */
  for (const id of KIDS.filter(k => k !== 'yan')) {
    const mine = save(id, { xp: 300, t: 9000, lv: { tap: { stars: 3, plays: 9 } } });
    await post('/saves/' + id, { data: mine });
    db.log.length = 0;
    r = await post('/saves/' + id, { data: save(id, { t: 9999 }), reset: true });
    assert.equal(r.status, 403, id); assert.deepEqual(r.json, { error: 'reset_not_allowed' });
    assert.deepEqual(db.writes(), []);
    const g = (await get('/saves/' + id)).json;
    isRow(g, id, 1); assert.deepEqual(g.data, mine);
  }
});

test('worker: an id that is not allowed is 400', async () => {
  const { db, call } = await service();
  for (const id of ['bob', 'Charlie', 'qa', 'qa-1', 'QA1', 'qa' + 'a'.repeat(22), 'yan%20', 'p1abc23', '__proto__', 'constructor']) {
    for (const [method, body] of [['GET'], ['POST', { data: save(id) }], ['PUT', { data: save(id) }]]) {
      const r = await call(method, '/saves/' + id, body);
      assert.equal(r.status, 400, method + ' ' + id); assert.deepEqual(r.json, { error: 'bad_id' });
    }
  }
  assert.deepEqual(db.writes(), []);
  assert.equal(db.sql.prepare('SELECT COUNT(*) AS c FROM pp_saves').get().c, 0);
});

test('worker: a body that is not a save is 400', async () => {
  const { db, get, post } = await service();
  const good = save('qa1');
  const bodies = [
    ['bad_json', ''], ['bad_json', 'not json'], ['bad_json', '{"data":'],
    ['bad_request', 'null'], ['bad_request', '7'], ['bad_request', '[]'], ['bad_request', {}], ['bad_request', { data: null }], ['bad_request', { data: 'x' }], ['bad_request', { data: [good] }],
    ['bad_request', good],   /* the save itself, not wrapped in {data} */
    ['bad_save', { data: {} }], ['bad_save', { data: save('qa2') }], ['bad_save', { data: save('yan') }], ['bad_save', { data: { ...good, xp: -1 } }],
    ['bad_save', { data: { ...good, lv: { 'Bad Key': { stars: 1, plays: 1 } } } }], ['bad_save', { data: without(good, 'badges') }],
    ['bad_save', { data: { ...good, pad: 'x'.repeat(40000) } }]   /* a 40 KB save in a body under 64 KB */
  ];
  for (const [error, body] of bodies) {
    const r = await post('/saves/qa1', body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 60)); assert.deepEqual(r.json, { error });
  }
  assert.deepEqual(db.writes(), []);
  assert.equal((await get('/saves/qa1')).status, 404);
});

test('worker: a body over 64 KB is 413', async () => {
  const { db, get, post } = await service();
  const fat = n => { const b = { data: save('qa1'), pad: '' }; b.pad = 'x'.repeat(n - JSON.stringify(b).length); return JSON.stringify(b); };
  assert.equal(fat(65536).length, 65536);
  let r = await post('/saves/qa1', fat(65537));
  assert.equal(r.status, 413); assert.deepEqual(r.json, { error: 'too_big' });
  r = await post('/saves/qa1', 'x'.repeat(300000));
  assert.equal(r.status, 413, 'big and not even JSON');
  r = await post('/saves/qa1', JSON.stringify({ data: save('qa1'), pad: 'é'.repeat(33000) }));
  assert.equal(r.status, 413, 'counted in bytes: 33 K two-byte characters');
  assert.deepEqual(db.writes(), []);
  assert.equal((await get('/saves/qa1')).status, 404);
  /* a body that says it is too long is refused before it is read */
  r = await post('/saves/qa1', { data: save('qa1') }, { 'Content-Length': '70000' });
  assert.equal(r.status, 413); assert.equal((await get('/saves/qa1')).status, 404);
  /* exactly 64 KB is let through */
  r = await post('/saves/qa1', fat(65536));
  assert.equal(r.status, 200); isRow(r.json, 'qa1', 1);
});

test('worker: two saves that fit but do not fit together are refused, and the stored one stays', async () => {
  const { db, get, post } = await service();
  /* 200 looks of 24 unpaired surrogates each (6 bytes apiece once written as JSON), then 200 levels with long counts */
  const looks = save('qa1', { owned: Array.from({ length: 200 }, (_, i) => String.fromCharCode(0xd800 + i).repeat(24)) });
  const levels = save('qa1', { t: 2000, lv: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['lv' + String(i).padStart(14, '0'), { stars: 3, plays: 1.2345678901234567e300 }])) });
  assert.ok(clean(looks, 'qa1') && clean(levels, 'qa1'));
  let r = await post('/saves/qa1', { data: looks });
  assert.equal(r.status, 200); isRow(r.json, 'qa1', 1);
  r = await post('/saves/qa1', { data: levels });
  assert.equal(r.status, 413); assert.deepEqual(r.json, { error: 'too_big' });
  const g = (await get('/saves/qa1')).json;
  isRow(g, 'qa1', 1); assert.equal(g.data.owned.length, 200); assert.deepEqual(g.data.lv, {});
  assert.equal(db.history('qa1').length, 1);
});

test('worker: other methods are 405, other paths 404', async () => {
  const { db, call } = await service();
  for (const method of ['PUT', 'DELETE', 'PATCH', 'HEAD']) {
    const body = method === 'HEAD' ? undefined : { data: save('yan') };
    let r = await call(method, '/saves/yan', body);
    assert.equal(r.status, 405, method + ' /saves/yan');
    if (method !== 'HEAD') assert.deepEqual(r.json, { error: 'method_not_allowed' });
    r = await call(method, '/saves', body);
    assert.equal(r.status, 405, method + ' /saves');
  }
  const p = await call('POST', '/saves', { data: save('yan') });
  assert.equal(p.status, 405); assert.deepEqual(p.json, { error: 'method_not_allowed' });
  for (const path of ['/save', '/saves/', '/saves/yan/', '/saves/yan/history', '/blocks/yan', '/favicon.ico']) {
    const r = await call('GET', path);
    assert.equal(r.status, 404, path); assert.deepEqual(r.json, { error: 'not_found' });
  }
  assert.deepEqual(db.writes(), []);
  const home = await call('GET', '/');
  assert.equal(home.status, 200); assert.equal(home.text, 'Piano Pond save service');
});

test('worker: OPTIONS is answered on every path, and every answer allows any origin', async () => {
  const { db, call } = await service();
  for (const path of ['/', '/saves', '/saves/yan', '/saves/qa1', '/saves/not-an-id', '/anything/else']) {
    const r = await call('OPTIONS', path, undefined, { Origin: 'https://claude.ai', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' });
    assert.equal(r.status, 204, path); assert.equal(r.text, '');
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), '*');
    assert.match(r.headers.get('Access-Control-Allow-Methods'), /GET/); assert.match(r.headers.get('Access-Control-Allow-Methods'), /POST/); assert.match(r.headers.get('Access-Control-Allow-Methods'), /OPTIONS/);
    assert.match(r.headers.get('Access-Control-Allow-Headers'), /Content-Type/i);
  }
  assert.deepEqual(db.log, [], 'a preflight never reaches the database');
  /* call() has already checked the header on each of these: a good answer and every kind of refusal */
  const seen = [];
  for (const [method, path, body] of [['GET', '/saves'], ['GET', '/saves/yan'], ['POST', '/saves/yan', { data: save('yan') }], ['GET', '/saves/yan'], ['GET', '/saves/nope!'], ['POST', '/saves/yan', 'junk'],
    ['POST', '/saves/riley', { data: save('riley'), reset: true }], ['POST', '/saves/yan', 'x'.repeat(70000)], ['DELETE', '/saves/yan'], ['GET', '/nowhere']])
    seen.push((await call(method, path, body)).status);
  assert.deepEqual(seen, [200, 404, 200, 200, 400, 400, 403, 413, 405, 404]);
});

test('worker: the history grows with every stored save and is held to the last 300', async () => {
  const { db, get, post } = await service();
  let most = 0;
  for (let i = 1; i <= 350; i++) {
    const r = await post('/saves/qa1', { data: save('qa1', { xp: i, t: 1000 + i }) });
    assert.equal(r.json.rev, i);
    const n = db.count('pp_history', 'qa1');
    if (i <= 324) assert.equal(n, i, 'one row for each stored save');
    if (i === 325) assert.equal(n, 300, 'trimmed to 300 at a 25th save');
    most = Math.max(most, n);
  }
  assert.equal(most, 324, 'never more than 300 and the 24 saves up to the next trim');
  const h = db.history('qa1');
  assert.equal(h.length, 300);
  assert.deepEqual([h[0].rev, h[299].rev], [51, 350], 'the newest 300 are the ones kept');
  assert.equal(JSON.parse(h[299].data).xp, 350);
  assert.equal((await get('/saves/qa1')).json.rev, 350);
  /* a save that changes nothing adds no row; another player's history is its own */
  await post('/saves/qa1', { data: save('qa1', { xp: 350, t: 1350 }) });
  assert.equal(db.count('pp_history', 'qa1'), 300);
  for (let i = 1; i <= 30; i++) await post('/saves/qa2', { data: save('qa2', { xp: i, t: 1000 + i }) });
  assert.equal(db.count('pp_history', 'qa2'), 30); assert.equal(db.count('pp_history', 'qa1'), 300);
});

test('worker: a save from another device that lands mid-request is merged, not overwritten', async () => {
  const { db, get, post } = await service();
  const other = (id, n, lv) => JSON.stringify(save(id, { name: 'Other', xp: 77, t: 3000 + n, lv }));
  /* stored save, then another device's update slips in just before this request's UPDATE */
  await post('/saves/qa1', { data: save('qa1', { xp: 10, lv: { tap: { stars: 1, plays: 1 } } }) });
  let slipped = 0;
  db.before = text => { if (/^UPDATE pp_saves/.test(text) && !slipped++) db.sql.prepare("UPDATE pp_saves SET rev = rev + 1, data = ?, updated_at = 'then' WHERE id = 'qa1'").run(other('qa1', 0, { c: { stars: 3, plays: 2 } })); };
  let r = await post('/saves/qa1', { data: save('qa1', { name: 'Mine', xp: 20, t: 2000, lv: { de: { stars: 2, plays: 1 } } }) });
  assert.equal(r.status, 200); isRow(r.json, 'qa1', 3);
  assert.deepEqual(r.json.data.lv, { c: { stars: 3, plays: 2 }, de: { stars: 2, plays: 1 } });
  assert.equal(r.json.data.xp, 77); assert.equal(r.json.data.name, 'Other', 'the other device saved later, so its name stands');
  assert.deepEqual((await get('/saves/qa1')).json, r.json);
  /* the same for a first save: another device creates the row first */
  slipped = 0;
  db.before = text => { if (/^INSERT INTO pp_saves/.test(text) && !slipped++) db.sql.prepare("INSERT INTO pp_saves (id, rev, data, updated_at) VALUES ('qa2', 1, ?, 'then')").run(other('qa2', 0, { c: { stars: 3, plays: 2 } })); };
  r = await post('/saves/qa2', { data: save('qa2', { xp: 99, t: 9000, lv: { de: { stars: 2, plays: 1 } } }) });
  assert.equal(r.status, 200); isRow(r.json, 'qa2', 2);
  assert.deepEqual(r.json.data.lv, { c: { stars: 3, plays: 2 }, de: { stars: 2, plays: 1 } }); assert.equal(r.json.data.xp, 99);
  /* when it keeps happening the request gives up with 503 and has overwritten nothing */
  let n = 0;
  db.before = text => { if (/^UPDATE pp_saves/.test(text)) db.sql.prepare("UPDATE pp_saves SET rev = rev + 1, data = ?, updated_at = 'then' WHERE id = 'qa1'").run(other('qa1', ++n, { c: { stars: 3, plays: 2 } })); };
  r = await post('/saves/qa1', { data: save('qa1', { xp: 500, t: 2000 }) });
  assert.equal(r.status, 503); assert.deepEqual(r.json, { error: 'busy' }); assert.equal(n, 4);
  db.before = null;
  assert.equal((await get('/saves/qa1')).json.data.xp, 77);
});

test('worker: a database failure is a 500 that still carries the CORS headers', async () => {
  const { db, get, post } = await service();
  await post('/saves/yan', { data: save('yan', { xp: 5 }) });
  db.fail = true;
  for (const r of [await get('/saves'), await get('/saves/yan'), await post('/saves/yan', { data: save('yan', { xp: 9, t: 2000 }) })]) {
    assert.equal(r.status, 500); assert.deepEqual(r.json, { error: 'server_error' });
  }
  db.fail = false;
  assert.equal((await get('/saves/yan')).json.data.xp, 5);
});

test('worker: it makes its own tables, the same ones as schema.sql', async () => {
  const { db, get } = await service();
  await get('/saves');
  assert.equal(db.log.filter(s => /^CREATE /.test(s)).length, 3);
  await get('/saves'); await get('/saves/yan');
  assert.equal(db.log.filter(s => /^CREATE /.test(s)).length, 3, 'made once, not on every request');
  const byHand = new DatabaseSync(':memory:'), file = readFileSync(new URL('../worker/schema.sql', import.meta.url), 'utf8');
  byHand.exec(file); byHand.exec(file);   /* safe to run twice */
  const shape = d => d.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name LIKE 'pp!_%' ESCAPE '!' ORDER BY name").all().map(r => ({ ...r }));
  assert.deepEqual(shape(byHand).map(r => r.name), ['pp_history', 'pp_history_id', 'pp_saves']);
  assert.deepEqual(shape(byHand), shape(db.sql));
});

test('wrangler.jsonc: its own name, the same database as Math Worlds', t => {
  const read = url => JSON.parse(readFileSync(url, 'utf8'));
  const mine = read(new URL('../worker/wrangler.jsonc', import.meta.url));
  assert.equal(mine.name, 'piano-pond-saves'); assert.equal(mine.main, 'src/index.js');
  assert.ok(existsSync(new URL('../worker/' + mine.main, import.meta.url)));
  assert.equal(mine.d1_databases.length, 1); assert.equal(mine.d1_databases[0].binding, 'DB');
  const model = new URL('../../math-worlds/worker/wrangler.jsonc', import.meta.url);
  if (!existsSync(model)) return t.skip('Math Worlds is not next to this folder');
  const theirs = read(model);
  assert.deepEqual(without(mine, 'name'), without(theirs, 'name'));
  assert.notEqual(mine.name, theirs.name);
});

/* ---------- the Playwright stand-in ---------- */
/* what mockCloud needs of a Playwright Page or BrowserContext: route(matcher, handler). send() plays one request the
   way Playwright would and returns what the handler did with it. */
function fakeTarget() {
  const routes = [];
  return {
    routes,
    async route(match, handler) { routes.push({ match, handler }); },
    async send(method, url, body) {
      const hit = routes.findLast(r => r.match(new URL(url)));
      if (!hit) return { network: true };
      let out = null;
      const route = { fulfill: async o => { out = { ...o }; }, abort: async code => { out = { aborted: code || 'failed' }; }, continue: async () => { out = { network: true }; } };
      const request = { url: () => url, method: () => method, postData: () => body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body) };
      await hit.handler(route, request);
      assert.ok(out, 'every routed request is answered or blocked');
      return out;
    }
  };
}
const REAL = 'https://piano-pond-saves.yshi41.workers.dev';

test('mock: answers every request the way the Worker does', async () => {
  const { call } = await service(), page = fakeTarget();
  const { store, calls } = await mockCloud(page);
  const a = save('yan', { name: 'Yan', xp: 40, t: 5000, lv: { tap: { stars: 2, plays: 3 } }, badges: [0] });
  const script = [
    ['GET', '/'], ['GET', '/saves'], ['GET', '/saves/yan'], ['GET', '/saves/Nope'], ['GET', '/saves/'], ['GET', '/nowhere'],
    ['POST', '/saves/yan', { data: a }], ['POST', '/saves/yan', { data: a }], ['GET', '/saves/yan'],
    ['POST', '/saves/yan', { data: save('yan', { name: 'Older', xp: 90, t: 4000, owned: ['pink', 'crown'], lv: { tap: { stars: 3, plays: 1 }, c: { stars: 1, plays: 1 } } }) }],
    ['POST', '/saves/yan', { data: save('yan', { name: 'Newer', shells: 12, t: 7000 }) }],
    ['POST', '/saves/riley', { data: save('riley', { t: 9999 }), reset: true }],
    ['POST', '/saves/charlie', { data: save('charlie', { name: '  Charlie  ', xp: 3.7, extra: 1 }) }],
    ['POST', '/saves/qa1', { data: save('qa1', { xp: 500, lv: { tap: { stars: 3, plays: 9 } } }) }], ['POST', '/saves/qa1', { data: save('qa1', { t: 5 }) }],
    ['POST', '/saves/qa1', { data: save('qa1', { t: 5 }), reset: true }], ['POST', '/saves/qa1', { data: save('qa1', { t: 5 }), reset: true }],
    ['POST', '/saves/qa1', 'not json'], ['POST', '/saves/qa1'], ['POST', '/saves/qa1', {}], ['POST', '/saves/qa1', { data: save('qa2') }], ['POST', '/saves/qa1', { data: { ...save('qa1'), xp: -1 } }],
    ['POST', '/saves/qa1', 'x'.repeat(70000)], ['POST', '/saves/bob', { data: save('bob') }], ['POST', '/saves', { data: a }],
    ['PUT', '/saves/qa1', { data: save('qa1') }], ['DELETE', '/saves/qa1'], ['DELETE', '/saves'], ['GET', '/saves/qa1'], ['GET', '/saves/charlie'], ['GET', '/saves'], ['OPTIONS', '/saves/qa1'], ['OPTIONS', '/saves']
  ];
  const tidy = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'updated_at' ? (assert.equal(new Date(x).toISOString(), x), 'when') : x));
  for (const [method, path, body] of script) {
    const real = await call(method, path, body), fake = await page.send(method, REAL + path, body), what = method + ' ' + path;
    assert.equal(fake.status, real.status, what);
    assert.equal(fake.headers['Access-Control-Allow-Origin'], '*', what);
    for (const h of ['Access-Control-Allow-Methods', 'Access-Control-Allow-Headers', 'Access-Control-Max-Age']) assert.equal(fake.headers[h], real.headers.get(h), what + ' ' + h);
    if (real.json === null) { assert.equal(fake.body || '', real.text, what); continue; }
    assert.equal(fake.contentType, 'application/json', what);
    assert.deepEqual(tidy(JSON.parse(fake.body)), tidy(real.json), what);
  }
  /* calls: every request but the preflights, with its parsed body */
  const sent = script.filter(s => s[0] !== 'OPTIONS');
  assert.equal(calls.length, sent.length);
  assert.deepEqual(calls.map(c => [c.method, c.path]), sent.map(s => [s[0], s[1]]));
  assert.deepEqual(calls[6], { method: 'POST', path: '/saves/yan', body: { data: a } });
  assert.deepEqual(calls[0], { method: 'GET', path: '/', body: null });
  assert.equal(calls.find(c => c.body === 'not json').path, '/saves/qa1');
  /* store: the saves as the service holds them */
  assert.ok(store instanceof Map);
  assert.deepEqual([...store.keys()].sort(), ['charlie', 'qa1', 'yan']);
  assert.deepEqual(Object.keys(store.get('yan')).sort(), ['data', 'rev', 'updated_at']);
  assert.equal(store.get('yan').rev, 3); assert.equal(store.get('yan').data.name, 'Newer'); assert.equal(store.get('yan').data.xp, 90);
  assert.deepEqual(store.get('qa1').data, save('qa1', { t: 5 }));
});

test('mock: seeds, another device through the store, an unreachable service, and the real service kept out', async () => {
  const page = fakeTarget(), base = 'https://cloud.test/pond/';
  const charlie = save('charlie', { name: 'Charlie', xp: 10 });
  const { store, calls, ctl } = await mockCloud(page, { base, saves: { charlie, riley: { rev: 7, updated_at: '2026-12-01T00:00:00.000Z', data: save('riley', { name: 'Riley' }) }, qa1: save('qa1') } });
  assert.equal(page.routes.length, 1);
  charlie.xp = 999;   /* the seed was copied */
  assert.deepEqual(store.get('charlie'), { rev: 1, data: save('charlie', { name: 'Charlie', xp: 10 }), updated_at: store.get('charlie').updated_at });
  let r = await page.send('GET', 'https://cloud.test/pond/saves');
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(r.body).saves.map(s => [s.id, s.rev]), [['charlie', 1], ['riley', 7]]);
  assert.equal(JSON.parse(r.body).saves[1].updated_at, '2026-12-01T00:00:00.000Z');
  assert.deepEqual(calls, [{ method: 'GET', path: '/saves', body: null }], 'the path is counted from base');
  /* another device, played by changing the store: the next save from the page is merged onto it */
  store.get('charlie').data.lv = { tap: { stars: 3, plays: 2 } };
  r = await page.send('POST', 'https://cloud.test/pond/saves/charlie?from=test', { data: save('charlie', { name: 'Charlie', xp: 25, t: 2000 }) });
  assert.equal(JSON.parse(r.body).rev, 2);
  assert.deepEqual(JSON.parse(r.body).data.lv, { tap: { stars: 3, plays: 2 } }); assert.equal(store.get('charlie').data.xp, 25);
  /* what the page gets back is a copy: changing it does not change the store */
  assert.notEqual(JSON.parse(r.body).data, store.get('charlie').data);
  /* unreachable */
  ctl.down = true;
  r = await page.send('GET', 'https://cloud.test/pond/saves/charlie');
  assert.deepEqual(r, { aborted: 'internetdisconnected' }); assert.equal(calls.length, 3);
  ctl.down = false;
  assert.equal((await page.send('GET', 'https://cloud.test/pond/saves/charlie')).status, 200);
  /* the real service is not under this base: blocked, counted, never answered; other sites are not routed at all */
  for (const url of [REAL + '/saves', REAL + '/saves/charlie', 'https://piano-pond-saves.someone-else.workers.dev/saves']) {
    r = await page.send(url.endsWith('charlie') ? 'POST' : 'GET', url, url.endsWith('charlie') ? { data: save('charlie') } : undefined);
    assert.deepEqual(r, { aborted: 'blockedbyclient' }, url);
  }
  assert.equal(ctl.realHits, 3); assert.equal(calls.length, 4);
  for (const url of ['https://cloud.test/', 'https://cloud.test/pondlife/saves', 'https://cloud.test.evil.example/pond/saves', 'http://cloud.test/pond/saves', 'https://math-worlds-saves.yshi41.workers.dev/saves', 'https://example.com/'])
    assert.deepEqual(await page.send('GET', url), { network: true }, url + ' is not this mock\'s business');
  /* with the default base, the real address is the one answered in memory */
  const page2 = fakeTarget(), m2 = await mockCloud(page2);
  r = await page2.send('GET', REAL + '/saves');
  assert.equal(r.status, 200); assert.deepEqual(JSON.parse(r.body), { saves: [] }); assert.equal(m2.ctl.realHits, 0);
  assert.deepEqual(m2.calls, [{ method: 'GET', path: '/saves', body: null }]);
});
