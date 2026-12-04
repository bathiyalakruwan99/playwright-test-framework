import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { DomainError } from './domain';
import { ShipmentStore } from './store';
import { validateCreateShipment } from './validation';
import { permits, tenants, users, type User, type Action } from './permissions';
import { detail, index, layout, loginPage, newShipment } from './views';

const stores = new Map(tenants.map(t => [t, new ShipmentStore(undefined, t)]));
const sessions = new Map<string, User>();
const password = process.env.DEMO_PASSWORD ?? 'demo-password';

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw new DomainError(413, 'TOO_LARGE', 'Body too large');
  }
  if (req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))
    return Object.fromEntries(new URLSearchParams(raw));
  try {
    const data = JSON.parse(raw || '{}');
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Malformed JSON and non-objects share the INVALID_BODY response. */ }
  throw new DomainError(400, 'INVALID_BODY', 'Expected a JSON object');
}

function send(res: ServerResponse, status: number, data: unknown, html = false) {
  res.writeHead(status, { 'Content-Type': html ? 'text/html; charset=utf-8' : 'application/json',
    'Cache-Control': 'no-store' });
  res.end(html ? data : JSON.stringify(data));
}
function redirect(res: ServerResponse, path: string) {
  res.writeHead(303, { Location: path });
  res.end();
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const api = url.pathname.startsWith('/api/');
  const path = api ? url.pathname.slice(4) : url.pathname;
  const method = req.method;
  try {
    if (!api && path === '/health') return send(res, 200, { status: 'ok' });
    if (!api && ['/', '/login'].includes(path) && method === 'GET') return send(res, 200, loginPage, true);
    if (path === '/login' && method === 'POST') {
      const input = await body(req);
      const user = users.get(String(input.email));
      if (!user || input.password !== password) throw new DomainError(401, 'INVALID_CREDENTIALS', 'Invalid login');
      const token = randomUUID();
      sessions.set(token, user);
      res.setHeader('Set-Cookie', `session=${token}; Path=/; HttpOnly; SameSite=Strict`);
      return api ? send(res, 200, user) : redirect(res, '/shipments');
    }
    const token = req.headers.cookie?.split(/;\s*/).find(c => c.startsWith('session='))?.slice(8);
    const user = sessions.get(token ?? '');
    if (!user) throw new DomainError(401, 'UNAUTHORIZED', 'Sign in required');
    const store = stores.get(user.tenant)!;
    const check = (action: Action) => {
      if (!permits(user.role, action)) throw new DomainError(403, 'FORBIDDEN', 'Permission denied');
    };
    if (!api && path === '/shipments/new' && method === 'GET') {
      check('create'); return send(res, 200, newShipment, true);
    }
    if (path === '/shipments' && method === 'GET') {
      check('list');
      const items = store.list({ q: url.searchParams.get('q') ?? undefined, status: url.searchParams.get('status') ?? undefined });
      return api ? send(res, 200, { items, total: items.length }) : send(res, 200, index(user, items), true);
    }
    if (path === '/shipments' && method === 'POST') {
      check('create');
      const input = await body(req);
      if (!api) input.weightKg = Number(input.weightKg);
      const shipment = store.create(validateCreateShipment(input));
      return api ? send(res, 201, shipment) : redirect(res, '/shipments/' + shipment.shipmentId);
    }
    const match = /^\/shipments\/([^/]+)(?:\/(.+))?$/.exec(path);
    if (!match) throw new DomainError(404, 'NOT_FOUND', 'Unknown route');
    const [, id, suffix] = match;
    const shipment = store.get(id);
    if (!suffix && method === 'GET') {
      check('read'); return api ? send(res, 200, shipment) : send(res, 200, detail(user, shipment), true);
    }
    if ((api && !suffix && method === 'DELETE') || (!api && suffix === 'delete' && method === 'POST')) {
      check('delete'); store.delete(id);
      return api ? send(res, 204, undefined) : redirect(res, '/shipments');
    }
    let updated;
    if (suffix === 'assign' && method === 'POST') {
      check('assign'); updated = store.assign(id, (await body(req)).vehicleId);
    } else if (suffix === 'status' && method === (api ? 'PATCH' : 'POST')) {
      check('status'); updated = store.changeStatus(id, (await body(req)).status);
    } else if (suffix && /^tasks\/[^/]+\/complete$/.test(suffix) && method === 'POST') {
      check('complete'); updated = store.completeTask(id, suffix.split('/')[1]);
    } else throw new DomainError(404, 'NOT_FOUND', 'Unknown route');
    return api ? send(res, 200, updated) : redirect(res, '/shipments/' + id);
  } catch (err) {
    const e = err instanceof DomainError ? err : new DomainError(500, 'INTERNAL_ERROR', 'Unexpected server error');
    if (e !== err) console.error(err);
    return send(res, e.httpStatus, api ? { error: { code: e.code, field: e.field } } :
      layout(e.code, '<a href="/shipments">Shipments</a>'), !api);
  }
}).listen(Number(process.env.DEMO_PORT ?? 4179), '127.0.0.1');
