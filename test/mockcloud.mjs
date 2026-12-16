/* In-memory stand-in for the Piano Pond save service (worker/src/index.js) for Playwright tests, so a test never
   touches the kids' real saves and nothing reaches the network.

     import { mockCloud } from './mockcloud.mjs';
     const { store, calls } = await mockCloud(page, { saves: { charlie: { id: 'charlie', name: 'Charlie', ... } } });

   target is a Playwright BrowserContext or Page. Every request under base is answered here by the Worker's own rules
   (worker/src/logic.mjs): same routes, same answers, same CORS headers. A request to the real service at any address
   that is not under base is blocked.
     store  Map id -> {rev, data, updated_at}: the saves as the service holds them. Change it to play another device.
     calls  [{method, path, body}], one per request answered, in order (body parsed from JSON, null when there is none;
            the browser's OPTIONS preflights are answered but not listed).
     ctl    {down, realHits}: set down = true to play the service being unreachable; realHits counts blocked requests
            to the real service.
   saves seeds the store: {id: save} (stored as rev 1) or {id: {rev, data, updated_at}}. */
import { validId, nextSave, bytes, KIDS } from '../worker/src/logic.mjs';

const REAL = /^piano-pond-saves\.[a-z0-9-]+\.workers\.dev$/;
const MAX_BYTES = 64 * 1024;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const clone = o => JSON.parse(JSON.stringify(o));
const stamp = () => new Date().toISOString();

export async function mockCloud(target, { base = 'https://piano-pond-saves.yshi41.workers.dev', saves = {} } = {}) {
  const root = new URL(base), prefix = root.pathname.replace(/\/+$/, '');
  const store = new Map(), calls = [], ctl = { down: false, realHits: 0 };
  for (const [id, v] of Object.entries(saves || {})) {
    const whole = isObj(v) && isObj(v.data) && Number.isInteger(v.rev);
    store.set(id, { rev: whole ? v.rev : 1, data: clone(whole ? v.data : v), updated_at: whole && typeof v.updated_at === 'string' ? v.updated_at : stamp() });
  }
  const under = u => u.origin === root.origin && (u.pathname === prefix || u.pathname.startsWith(prefix + '/'));
  const row = id => { const r = store.get(id); return { id, rev: r.rev, updated_at: r.updated_at, data: clone(r.data) }; };
  const no = (status, error) => ({ status, body: { error } });

  /* the Worker's fetch handler, step for step */
  function answer(method, path, text) {
    if (path === '/') return { status: 200, text: 'Piano Pond save service' };
    if (path === '/saves') {
      if (method !== 'GET') return no(405, 'method_not_allowed');
      return { status: 200, body: { saves: KIDS.filter(id => store.has(id)).map(row) } };
    }
    const m = path.match(/^\/saves\/([^/]+)$/);
    if (!m) return no(404, 'not_found');
    const id = m[1];
    if (!validId(id)) return no(400, 'bad_id');
    if (method === 'GET') return store.has(id) ? { status: 200, body: row(id) } : no(404, 'not_found');
    if (method !== 'POST') return no(405, 'method_not_allowed');
    if (bytes(text) > MAX_BYTES) return no(413, 'too_big');
    let body;
    try { body = JSON.parse(text); } catch (e) { return no(400, 'bad_json'); }
    const cur = store.get(id), next = nextSave(id, cur ? cur.data : null, body);
    if (next.error) return no(next.status, next.error);
    if (next.changed) store.set(id, { rev: cur ? cur.rev + 1 : 1, data: next.data, updated_at: stamp() });
    return { status: 200, body: row(id) };
  }

  async function handle(route, request) {
    try {
      const u = new URL(request.url()), method = request.method();
      if (!under(u)) { ctl.realHits++; return await route.abort('blockedbyclient'); }
      if (method === 'OPTIONS') return await route.fulfill({ status: 204, headers: CORS });
      const text = request.postData() || '', path = u.pathname.slice(prefix.length) || '/';
      let body = null;
      if (text) { try { body = JSON.parse(text); } catch (e) { body = text; } }
      calls.push({ method, path, body });
      if (ctl.down) return await route.abort('internetdisconnected');
      const a = answer(method, path, text);
      if (a.text !== undefined) return await route.fulfill({ status: a.status, headers: CORS, contentType: 'text/plain', body: a.text });
      return await route.fulfill({ status: a.status, headers: { ...CORS, 'Cache-Control': 'no-store' }, contentType: 'application/json', body: JSON.stringify(a.body) });
    } catch (e) { try { await route.abort(); } catch (e2) {} }
  }
  await target.route(u => under(u) || REAL.test(u.hostname), handle);
  return { store, calls, ctl };
}
