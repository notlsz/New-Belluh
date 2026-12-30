// Stand-in for Supabase's API gateway: /realtime/v1 -> realtime.mjs, /rest/v1 -> PostgREST, /auth/v1/user -> JWT check, /functions/v1/<name> -> Deno
import http from 'node:http';
import crypto from 'node:crypto';
import { realtime } from './realtime.mjs';
const SECRET = process.env.JWT_SECRET;
const FN = { 'belluh-agent': 8101, 'gemini-proxy': 8102, 'belluh-weekly': 8103, 'whatsapp-webhook': 8104, 'occasion-reminders': 8105, 'belluh-calendar': 8106, 'sms-webhook': 8107, 'belluh-push': 8108, 'belluh-nudges': 8109, 'telegram-webhook': 8110, 'linq-webhook': 8111, 'vapi-webhook': 8112,
  'belluh-pay': 8113, 'stripe-webhook': 8114, 'delete-account': 8115, 'paid-agent': 8116, 'paid-nudges': 8117, 'belluh-gift': 8118, 'free-gift': 8119, 'belluh-half': 8120, 'belluh-ask': 8121, 'belluh-draw': 8122, 'belluh-wall': 8123, 'belluh-keys': 8124, 'handed-webhook': 8125, 'handed-pay': 8126 };   // paid-*: the same functions with payments on; handed-*: with no key but one that was handed over
const STORE = new Map(); // bucket/path -> { type, body }
const NO_VERIFY_JWT = new Set(['belluh-agent', 'belluh-weekly', 'whatsapp-webhook', 'occasion-reminders', 'belluh-calendar', 'sms-webhook', 'belluh-nudges', 'telegram-webhook', 'linq-webhook', 'vapi-webhook', 'stripe-webhook', 'paid-nudges', 'belluh-gift', 'free-gift', 'belluh-half', 'belluh-ask', 'belluh-draw', 'belluh-wall', 'belluh-keys', 'handed-webhook']); // as the workflow deploys them: they check who's asking themselves, cron jobs their own secret, the calendar feed its token
const verify = (tok) => {
  const [h, p, s] = (tok || '').split('.');
  if (!s) return null;
  const sig = crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url');
  if (sig !== s) return null;
  return JSON.parse(Buffer.from(p, 'base64url').toString());
};
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = claims => { const x = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}`; return `${x}.${crypto.createHmac('sha256', SECRET).update(x).digest('base64url')}`; };
/** A database function, called the way Supabase's own sign-in reaches its tables */
const rest = (fn, body) => fetch(`http://127.0.0.1:3001/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token({ role: 'service_role', exp: Math.floor(Date.now() / 1000) + 60 })}` }, body: JSON.stringify(body) }).then(r => { if (!r.ok) return r.text().then(t => console.error(fn, r.status, t)); });
const forward = (req, res, port, path) => {
  const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
    const body = Buffer.concat(chunks);
    const r = http.request({ host: '127.0.0.1', port, path, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${port}` } }, up => {
      res.writeHead(up.statusCode, up.headers); up.pipe(res);
    });
    r.on('error', e => { res.writeHead(502); res.end(String(e)); });
    r.end(body);
  });
};
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, prefer, accept-profile, content-profile, range, x-supabase-api-version, x-upsert, cache-control', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': 'content-range' };
const server = http.createServer((req, res) => {
  // Like Supabase's gateway: answer browser preflights and allow cross-origin calls
  const wh = res.writeHead.bind(res);
  res.writeHead = (code, headers = {}) => wh(code, { ...headers, ...CORS });
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const u = new URL(req.url, 'http://x');
  // Minimal storage stand-in (service role only), enough to test moving old media
  const st = /^\/storage\/v1\/object\/(?:(public)\/)?([\w-]+)\/(.+)$/.exec(u.pathname);
  if (st && st[2] !== 'sign') {
    const [, isPublic, bucket, rawPath] = st;
    const key = `${bucket}/${decodeURIComponent(rawPath)}`;
    const claims = verify((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (!(isPublic && req.method === 'GET' && ['journal-media', 'posters'].includes(bucket)) && claims?.role !== 'service_role' && !(req.method === 'POST' && bucket === 'journal-private' && claims?.sub && rawPath.startsWith(`${claims.sub}/`))) { res.writeHead(403); return res.end('forbidden'); }
    if (req.method === 'GET') {
      const o = STORE.get(key);
      if (!o) { res.writeHead(404); return res.end('{"error":"not_found"}'); }
      res.writeHead(200, { 'content-type': o.type }); return res.end(o.body);
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
        if (STORE.has(key) && req.headers['x-upsert'] !== 'true') { res.writeHead(409); return res.end('exists'); }
        let type = req.headers['content-type'] || 'application/octet-stream', body = Buffer.concat(chunks);
        // From a browser it comes as a form: the file is the part without a name
        const edge = /boundary=(.+)$/.exec(type)?.[1];
        if (edge) { const at = body.indexOf('name=""'), from = body.indexOf('\r\n\r\n', at) + 4; type = /Content-Type: (\S+)/i.exec(body.subarray(at, from).toString())?.[1] ?? 'application/octet-stream'; body = body.subarray(from, body.indexOf(`\r\n--${edge}`, from)); }
        STORE.set(key, { type, body });
        res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ Key: key }));
      });
      return;
    }
    if (req.method === 'DELETE') { const had = STORE.delete(key); res.writeHead(had ? 200 : 404); return res.end(); }
  }
  // Links to private files, the way storage-js asks for them
  const sign = /^\/storage\/v1\/object\/sign\/([\w-]+)(?:\/(.+))?$/.exec(u.pathname);
  if (sign) {
    if (req.method === 'GET') { const o = STORE.get(`${sign[1]}/${decodeURIComponent(sign[2] ?? '')}`); if (!o || u.searchParams.get('token') !== 'local') { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': o.type }); return res.end(o.body); }
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
      const { paths = [] } = JSON.parse(Buffer.concat(chunks).toString() || '{}');
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(paths.map(path => ({ path, error: STORE.has(`${sign[1]}/${path}`) ? null : 'not found', signedURL: STORE.has(`${sign[1]}/${path}`) ? `/object/sign/${sign[1]}/${path}?token=local` : null }))));
    });
    return;
  }
  // Many at once, the way storage-js removes them
  const rm = /^\/storage\/v1\/object\/([\w-]+)$/.exec(u.pathname);
  if (rm && req.method === 'DELETE') {
    if (verify((req.headers.authorization || '').replace(/^Bearer /, ''))?.role !== 'service_role') { res.writeHead(403); return res.end('forbidden'); }
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
      const { prefixes = [] } = JSON.parse(Buffer.concat(chunks).toString() || '{}'), had = prefixes.filter(p => STORE.delete(`${rm[1]}/${p}`));
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(had.map(name => ({ name }))));
    });
    return;
  }
  if (u.pathname === '/__storage') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify([...STORE.keys()])); }
  if (u.pathname.startsWith('/rest/v1')) return forward(req, res, 3001, req.url.replace('/rest/v1', '') || '/');
  // Password sign-in for the login-screen test (local test accounts only, one shared test password)
  if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') {
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', async () => {
      const { email, password } = JSON.parse(Buffer.concat(chunks).toString() || '{}');
      const ids = { 'maya@test.com': '11111111-1111-1111-1111-111111111111', 'dan@test.com': '22222222-2222-2222-2222-222222222222', 'jimmy@test.com': 'aaaaaaaa-0000-0000-0000-000000000001' };
      if (!ids[email] || password !== process.env.TEST_PASSWORD) { res.writeHead(400, { 'content-type': 'application/json' }); return res.end('{"error":"invalid_grant","error_description":"Invalid login credentials"}'); }
      const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
      const exp = Math.floor(Date.now() / 1000) + 3600, h = b({ alg: 'HS256', typ: 'JWT' }), pl = b({ sub: ids[email], email, role: 'authenticated', aud: 'authenticated', exp });
      const access_token = `${h}.${pl}.${crypto.createHmac('sha256', SECRET).update(`${h}.${pl}`).digest('base64url')}`;
      // Like the real network: sign-in takes a moment, so overlapping sign-ins can race
      await new Promise(r => setTimeout(r, Number(process.env.TOKEN_DELAY_MS || 0)));
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ access_token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'local', user: { id: ids[email], email, aud: 'authenticated', role: 'authenticated', created_at: '2025-04-04T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {} } }));
    });
    return;
  }
  // Sign-up with an email that already has an account: like Supabase, answer with an empty identities list and no session
  if (u.pathname === '/auth/v1/signup') {
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', async () => {
      const { email, data } = JSON.parse(Buffer.concat(chunks).toString() || '{}');
      res.writeHead(200, { 'content-type': 'application/json' });
      // No email: somebody coming in with one tap (Supabase's anonymous sign-in)
      if (!email) {
        const id = crypto.randomUUID(), now = Math.floor(Date.now() / 1000), user = { id, aud: 'authenticated', role: 'authenticated', email: '', is_anonymous: true, app_metadata: {}, user_metadata: data ?? {}, identities: [], created_at: new Date().toISOString() };
        await rest('test_guest', { p_id: id, p_data: data ?? {} });
        return res.end(JSON.stringify({ access_token: token({ sub: id, role: 'authenticated', aud: 'authenticated', is_anonymous: true, user_metadata: data ?? {}, exp: now + 3600 }), token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token: 'local', user }));
      }
      res.end(JSON.stringify({ id: crypto.randomUUID(), aud: 'authenticated', role: 'authenticated', email, identities: [], user_metadata: {}, app_metadata: {}, created_at: new Date().toISOString() }));
    });
    return;
  }
  if (u.pathname === '/auth/v1/logout') { res.writeHead(204); return res.end(); }
  // Somebody's account is deleted (delete-account), and everything that hangs on it goes along
  const drop = /^\/auth\/v1\/admin\/users\/([\da-f-]{36})$/.exec(u.pathname); if (drop && req.method === 'DELETE') { if (verify((req.headers.authorization || '').replace(/^Bearer /, ''))?.role !== 'service_role') { res.writeHead(403); return res.end('{}'); } return void rest('test_drop', { p_id: drop[1] }).then(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}'); }); }
  // A guest keeps it with Google: Supabase answers with Google's address, signed in as they are
  if (u.pathname === '/auth/v1/user/identities/authorize') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ url: `http://127.0.0.1:3000/__google?${u.searchParams}` })); }
  if (u.pathname === '/__google') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<p>Google</p>'); }
  if (u.pathname === '/auth/v1/user') {
    const c = verify((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (!c || !c.sub) { res.writeHead(401, { 'content-type': 'application/json' }); return res.end('{"message":"invalid"}'); }
    const me = { id: c.sub, aud: 'authenticated', role: 'authenticated', email: c.email ?? '', is_anonymous: c.is_anonymous === true, user_metadata: c.user_metadata ?? {}, app_metadata: {}, created_at: new Date().toISOString() };
    if (req.method !== 'PUT') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(me)); }
    // ... or with an email: the address waits until the link in it is opened (a test opens it by calling test_keep)
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => { const { email } = JSON.parse(Buffer.concat(chunks).toString() || '{}'); if (/^taken@/.test(email ?? '')) { res.writeHead(422, { 'content-type': 'application/json', 'x-sb-error-code': 'email_exists' }); return res.end('{"code":"email_exists","error_code":"email_exists","msg":"A user with this email address has already been registered","message":"A user with this email address has already been registered"}'); } res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ...me, ...(email ? { new_email: email } : {}) })); });
    return;
  }
  const m = /^\/functions\/v1\/([\w-]+)/.exec(u.pathname);
  if (m && FN[m[1]]) {
    if (req.method !== 'OPTIONS' && !NO_VERIFY_JWT.has(m[1])) {
      const c = verify((req.headers.authorization || '').replace(/^Bearer /, ''));
      if (!c) { res.writeHead(401); return res.end('Invalid JWT'); } // Supabase verifies JWTs before functions run
    }
    return forward(req, res, FN[m[1]], '/' + u.search);
  }
  res.writeHead(404); res.end('no route');
});
realtime(server); server.listen(3000, () => console.log('gateway on 3000'));
