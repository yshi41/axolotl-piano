/* Piano Pond save service. One row per player. A save sent here is merged with the stored copy (logic.mjs): stars,
   plays and xp never drop, looks and badges from every device are kept, choices follow the copy saved last. So two
   devices can never undo each other, and every stored save is also kept in a history table for recovery. Shares the
   D1 database with Spelling Worlds and Math Worlds, in its own tables. */
import { validId, nextSave, bytes, KIDS } from './logic.mjs';

const MAX_BYTES = 64 * 1024;
const KEEP_HISTORY = 300;
const TRIES = 4;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS pp_saves (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pp_history (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, rev INTEGER NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS pp_history_id ON pp_history (id, n)'
];
let ready = null;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
/* the tables are also in schema.sql; creating them here means a fresh deploy works before anyone runs it */
async function ensure(db) {
  if (!ready) ready = (async () => { for (const s of SCHEMA) { try { await db.prepare(s).run(); } catch (e) { ready = null; throw e; } } })();
  return ready;
}
const row = r => ({ id: r.id, rev: r.rev, updated_at: r.updated_at, data: JSON.parse(r.data) });
async function current(db, id) {
  const r = await db.prepare('SELECT id, rev, data, updated_at FROM pp_saves WHERE id = ?').bind(id).first();
  return r ? row(r) : null;
}

async function handle(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url), db = env.DB;
  if (url.pathname === '/') return new Response('Piano Pond save service', { headers: { ...CORS, 'Content-Type': 'text/plain' } });
  await ensure(db);
  if (url.pathname === '/saves') {
    if (req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
    /* the kids only: test ids are never listed */
    const { results } = await db.prepare(`SELECT id, rev, data, updated_at FROM pp_saves WHERE id IN (${KIDS.map(() => '?').join(', ')})`).bind(...KIDS).all();
    return json({ saves: results.map(row).sort((a, b) => KIDS.indexOf(a.id) - KIDS.indexOf(b.id)) });
  }
  const m = url.pathname.match(/^\/saves\/([^/]+)$/);
  if (!m) return json({ error: 'not_found' }, 404);
  const id = m[1];
  if (!validId(id)) return json({ error: 'bad_id' }, 400);
  if (req.method === 'GET') { const cur = await current(db, id); return cur ? json(cur) : json({ error: 'not_found' }, 404); }
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  if (Number(req.headers.get('Content-Length')) > MAX_BYTES) return json({ error: 'too_big' }, 413);
  const text = await req.text();
  if (bytes(text) > MAX_BYTES) return json({ error: 'too_big' }, 413);
  let body;
  try { body = JSON.parse(text); } catch (e) { return json({ error: 'bad_json' }, 400); }

  for (let i = 0; i < TRIES; i++) {
    const cur = await current(db, id);
    const next = nextSave(id, cur && cur.data, body);
    if (next.error) return json({ error: next.error }, next.status);
    if (!next.changed) return json(cur);
    const now = new Date().toISOString(), s = JSON.stringify(next.data);
    const res = cur
      ? await db.prepare('UPDATE pp_saves SET rev = rev + 1, data = ?, updated_at = ? WHERE id = ? AND rev = ?').bind(s, now, id, cur.rev).run()
      : await db.prepare('INSERT INTO pp_saves (id, rev, data, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT(id) DO NOTHING').bind(id, s, now).run();
    /* another device saved in between: go round again and merge onto its copy */
    if (!res.meta.changes) continue;
    const rev = cur ? cur.rev + 1 : 1;
    const writes = [db.prepare('INSERT INTO pp_history (id, rev, data, at) VALUES (?, ?, ?, ?)').bind(id, rev, s, now)];
    if (rev % 25 === 0) writes.push(db.prepare('DELETE FROM pp_history WHERE id = ? AND n NOT IN (SELECT n FROM pp_history WHERE id = ? ORDER BY n DESC LIMIT ?)').bind(id, id, KEEP_HISTORY));
    await db.batch(writes);
    return json({ id, rev, updated_at: now, data: next.data });
  }
  return json({ error: 'busy' }, 503);
}

export default {
  async fetch(req, env) {
    /* a failure still answers with the CORS headers, so the page can read what went wrong */
    try { return await handle(req, env); } catch (e) { return json({ error: 'server_error' }, 500); }
  }
};
