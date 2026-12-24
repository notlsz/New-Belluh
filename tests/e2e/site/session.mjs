// A signed-in couple on this machine only: a made-up session, and every call to Belluh's backend answered here.
export const ME = '11111111-1111-4111-8111-111111111111', THEM = '22222222-2222-4222-8222-222222222222';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const user = { id: ME, aud: 'authenticated', role: 'authenticated', email: 'sam@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {}, identities: [], created_at: '2026-01-01T00:00:00Z' };
export async function signIn(ctx, opt = {}) {
  const exp = Math.floor(Date.now() / 1000) + 86400 * 30; const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ME, role: 'authenticated', aud: 'authenticated', exp })}.x`;
  const session = { access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 86400 * 30, expires_at: exp, user };
  await ctx.addInitScript(s => { localStorage.setItem('sb-ctbsycrlakdanfzbaqmz-auth-token', JSON.stringify(s)); localStorage.setItem('belluh_consent', localStorage.getItem('belluh_consent') || ''); }, session);
  const calls = []; const now = Date.now(), day = 86400e3;
  const entry = (n, who, days, content, mood, extra = {}) => ({ id: `e${n}`, user_id: who, content, mood, type: 'text', created_at: new Date(now - days * day).toISOString(), is_private: false, is_favorite: false, likes: 0, circle_id: 'c1', ...extra });
  const T = {
    profiles: [{ id: ME, email: 'sam@example.com', full_name: 'Sam', avatar_url: '', journal_streak: 4, has_completed_onboarding: true, onboarding_completed: true, partner_id: THEM, created_at: '2026-01-01T00:00:00Z' }, { id: THEM, full_name: 'Maya', avatar_url: '', journal_streak: 3, has_completed_onboarding: true }],
    partner_connections: opt.alone ? [] : [{ id: 'pc1', status: 'connected', user_id: ME, partner_id: THEM, requester_id: ME, receiver_id: THEM, inviter_id: ME, created_at: '2026-02-01T00:00:00Z' }],
    journal_entries: opt.alone ? [] : [entry(1, THEM, 1, 'He made soup when I was sick. I never said thank you.', 'grateful'), entry(2, ME, 2, 'We watched the rain from the roof and said nothing for an hour. Best night in weeks.', 'happy'), entry(3, THEM, 9, 'Missed him at dinner again.', 'sad')],
    ...opt.tables,
  };
  await ctx.route('**://ctbsycrlakdanfzbaqmz.supabase.co/**', async r => {
    const q = r.request(), u = new URL(q.url()), one = (q.headers().accept || '').includes('vnd.pgrst.object'); calls.push(q.method() + ' ' + u.pathname + u.search.slice(0, 120));
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: cors });
    const send = (b, s = 200) => r.fulfill({ status: s, headers: { ...cors, 'content-type': 'application/json', 'content-range': `0-${Math.max(0, (b?.length ?? 1) - 1)}/${b?.length ?? 1}` }, body: JSON.stringify(b) });
    if (u.pathname.startsWith('/auth/v1/user')) return send(user);
    if (u.pathname.startsWith('/auth/v1/token')) return send(session);
    if (u.pathname.startsWith('/functions/v1/')) { const body = q.postDataJSON?.() ?? {}; const h = opt.fn?.(u.pathname.split('/')[3], body); return send(h ?? { messages: [], partner_name: 'Maya', week: null, ideas: [], done: [], planned: [], proactivity: 'balanced', ok: true }); }
    if (u.pathname.startsWith('/rest/v1/rpc/')) return send(opt.rpc?.(u.pathname.split('/').pop()) ?? null);
    const t = u.pathname.split('/')[3]; let rows = T[t] ?? []; const id = u.searchParams.get('id'); if (id?.startsWith('eq.')) rows = rows.filter(x => x.id === id.slice(3));
    if (q.method() !== 'GET') return send(rows.slice(0, 1), 201);
    if (one) return rows[0] ? send(rows[0]) : send({ code: 'PGRST116', message: 'no rows' }, 406);
    return send(rows);
  });
  return calls;
}
