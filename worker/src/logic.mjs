/* Rules for Piano Pond saves, shared by the Worker (index.js) and the test stand-in (test/mockcloud.mjs).
   A save is one player's profile as norm() in index.html makes it:
   {id, name, morph, acc, owned: [ids], xp, shells, lv: {level: {stars, plays}}, badges: [ints], skip, t}.
   mergeSave lays an incoming save onto the stored copy so that no device can undo another: a level's stars and plays
   and the xp never drop, looks and badges unlocked on either device are kept, and the choices and the purse (name,
   morph, acc, shells, skip) follow whichever copy was saved last. */
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const num = v => (typeof v === 'number' && isFinite(v) && v > 0) ? v : 0;
const str = v => typeof v === 'string' ? v : '';
const okNum = v => typeof v === 'number' && isFinite(v) && v >= 0;
const whole = v => Math.round(v) || 0;   /* || 0 also turns -0 into 0 */
const uniq = a => [...new Set(a)];

export const KIDS = ['charlie', 'riley', 'yan'];
const TEST_RE = /^qa[a-z0-9]{1,21}$/;
const LEVEL_RE = /^[a-z0-9]{1,16}$/;
export const MAX_SAVE = 32 * 1024;   /* one save, as JSON, stays under this many bytes */
export const MAX_LEVELS = 200, MAX_LIST = 200, MAX_NAME = 40, MAX_WORD = 24;

export const bytes = s => new TextEncoder().encode(String(s)).length;
/* test ids (qa1, qatwodevices, ...) are for checks against the live service: they never show in GET /saves. They may
   be reset, and so may the test player (the game's test tools take progress away on purpose); the kids' saves never. */
export const TESTER = 'yan';
export const isTestId = id => typeof id === 'string' && TEST_RE.test(id);
export const validId = id => KIDS.includes(id) || isTestId(id);
export const canReset = id => isTestId(id) || id === TESTER;

const isWord = x => typeof x === 'string' && x.length > 0 && x.length <= MAX_WORD;
const isBadge = x => Number.isSafeInteger(x) && x >= 0;
const list = (a, ok) => Array.isArray(a) ? a.filter(ok) : [];

/* A save as it may be stored, or null when it is not one. Every field must be there with the right type, the id must
   be the one in the address, numbers finite and not negative, level ids plain, at most 200 levels, under 32 KB.
   What is merely untidy is tidied: strings are cut to length, xp, shells, stars and plays rounded (stars held to
   1..3, plays to 1 or more), lists lose repeats and anything that is not an id (owned) or a whole number (badges) and
   stop at 200, fields this file does not know are left out. */
export function clean(data, id) {
  if (!isObj(data) || typeof id !== 'string' || data.id !== id) return null;
  try { if (bytes(JSON.stringify(data)) >= MAX_SAVE) return null; } catch (e) { return null; }
  const { name, morph, acc, owned, xp, shells, lv, badges, skip, t } = data;
  if (typeof name !== 'string' || typeof morph !== 'string' || typeof acc !== 'string' || typeof skip !== 'boolean') return null;
  if (!okNum(xp) || !okNum(shells) || !okNum(t)) return null;
  if (!Array.isArray(owned) || !Array.isArray(badges) || !isObj(lv)) return null;
  const keys = Object.keys(lv), levels = [];
  if (keys.length > MAX_LEVELS) return null;
  for (const k of keys) {
    const v = lv[k];
    if (!LEVEL_RE.test(k) || !isObj(v) || !okNum(v.stars) || !okNum(v.plays)) return null;
    levels.push([k, { stars: Math.min(3, Math.max(1, whole(v.stars))), plays: Math.max(1, whole(v.plays)) }]);
  }
  return { id, name: [...name.trim()].slice(0, MAX_NAME).join(''), morph: morph.slice(0, MAX_WORD), acc: acc.slice(0, MAX_WORD),
    owned: uniq(owned.filter(isWord)).slice(0, MAX_LIST), xp: whole(xp), shells: whole(shells), lv: Object.fromEntries(levels),
    badges: uniq(badges.filter(isBadge)).slice(0, MAX_LIST), skip, t };
}

/* old is the stored copy (null when there is none), incoming the save a device just sent. Neither is changed.
   Sending the same save again changes nothing: mergeSave(mergeSave(a, b), b) equals mergeSave(a, b). */
export function mergeSave(old, incoming) {
  const b = isObj(incoming) ? incoming : {}, o = isObj(old) ? old : {};
  /* the copy saved last decides the choices; when both were saved at the same moment, the incoming one */
  const newer = !isObj(old) || num(b.t) >= num(o.t) ? b : o, other = newer === b ? o : b;
  const pick = k => newer[k] !== undefined ? newer[k] : other[k];
  /* levels from both copies, the stored copy's first; each keeps its best stars and its highest count of plays.
     A Map, so a level called "constructor" or "__proto__" is only ever a name. */
  const lv = new Map();
  for (const src of [o.lv, b.lv]) {
    if (!isObj(src)) continue;
    for (const k of Object.keys(src)) {
      const v = src[k], have = lv.get(k);
      if (!isObj(v)) continue;
      if (have) { have.stars = Math.max(have.stars, num(v.stars)); have.plays = Math.max(have.plays, num(v.plays)); }
      else if (lv.size < MAX_LEVELS) lv.set(k, { stars: num(v.stars), plays: num(v.plays) });
    }
  }
  return { id: str(b.id !== undefined ? b.id : o.id), name: str(pick('name')), morph: str(pick('morph')), acc: str(pick('acc')),
    owned: uniq([...list(o.owned, isWord), ...list(b.owned, isWord)]).slice(0, MAX_LIST),
    xp: Math.max(num(o.xp), num(b.xp)), shells: num(pick('shells')), lv: Object.fromEntries(lv),
    badges: uniq([...list(o.badges, isBadge), ...list(b.badges, isBadge)]).slice(0, MAX_LIST),
    skip: !!pick('skip'), t: Math.max(num(o.t), num(b.t)) };
}

/* the same save, whatever order its fields and levels are written in (lists keep their order) */
const canon = v => Array.isArray(v) ? v.map(canon) : isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
export const sameSave = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

/* What POST /saves/:id does with a parsed request body {data, reset}, given the stored save (or null). Returns
   {status, error} when the request is refused, or {data, changed}: the save to keep, and whether it differs from the
   stored one (when it does not, nothing is written). A test id and the test player may be reset: the save is replaced,
   not merged. */
export function nextSave(id, stored, body) {
  if (!isObj(body) || !isObj(body.data)) return { status: 400, error: 'bad_request' };
  const reset = body.reset === true;
  if (reset && !canReset(id)) return { status: 403, error: 'reset_not_allowed' };
  const data = clean(body.data, id);
  if (!data) return { status: 400, error: 'bad_save' };
  const next = reset ? data : mergeSave(isObj(stored) ? stored : null, data);
  if (bytes(JSON.stringify(next)) >= MAX_SAVE) return { status: 413, error: 'too_big' };
  return { data: next, changed: !isObj(stored) || !sameSave(next, stored) };
}
