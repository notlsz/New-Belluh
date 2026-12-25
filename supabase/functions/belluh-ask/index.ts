// Plot Twist (docs/plot-twist.md, ../_shared/asks.ts): carries a sealed quiz from one phone to another and says how it's going. Nobody signs
// in for it. No address is kept: limits go by a hash that changes every day (../_shared/halves.ts, whoAsks).
// Deploy with: supabase functions deploy belluh-ask --no-verify-jwt
//
// POST { do: 'leave', sealed, lang?, via? }          → { id, owner }
//      { do: 'open', id }                             → { sealed, picks, step, answer, live, again }, or 404
//      { do: 'step', id, step, maybes, picks? }       → { live }
//      { do: 'say', id, yes, picks? }                 → { answer }
//      { do: 'look', id, owner, full? }               → { opened, here, step, maybes, picks, answer, again, sealed? }
//      { do: 'again', id, yes, owner? }               → { again: 'said' | 'both' }
//      { do: 'drop', id, owner }                      → { ok }

import { db } from '../_shared/agentdb.ts';
import { serverKey } from '../_shared/keys.ts';
import { cors } from '../_shared/origins.ts';
import { A_DAY, isAsk, isOwner, isSealed, LIMITS, SEALED } from '../_shared/asks.ts';
import { DAY, langOf, newId, sha, whoAsks } from '../_shared/halves.ts';

const count = (what: string) => db.rpc('half_count', { p_what: what }).then(() => {}, () => {});
const whole = (v: unknown, max: number) => (Number.isInteger(v) ? Math.max(0, Math.min(max, v as number)) : 0);

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin')), json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (Number(req.headers.get('content-length') ?? 0) > 6000) return json({ error: 'Bad request' }, 400);
  const b = await req.json().catch(() => null), none = () => json({ error: 'Not here' }, 404), bad = () => json({ error: 'Bad request' }, 400), many = () => json({ error: 'Too many at once' }, 429);
  if (!b || typeof b !== 'object' || (b.do !== 'leave' && !isAsk(b.id))) return bad();
  const allowed = async (k: keyof typeof LIMITS) => {
    const asker = await whoAsks(req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ?? '', serverKey());
    return (await db.rpc('half_allowed', { p_key: `ask-${k}:${asker}`, p_max: LIMITS[k][0], p_minutes: LIMITS[k][1] })).data === true;
  };
  const call = async (fn: string, args: Record<string, unknown>) => { const { data, error } = await db.rpc(fn, args); if (error) throw error; return data as any; };
  const picks = isSealed(b.picks, SEALED.picks) ? b.picks : null;
  try {
    switch (b.do) {
      case 'leave': {
        if (!isSealed(b.sealed, SEALED.ask)) return bad();
        const today = async () => (await db.from('asks').select('id', { count: 'estimated', head: true }).gte('created_at', new Date(Date.now() - DAY).toISOString())).count ?? 0;
        if (!await allowed('leave') || await today() >= A_DAY) return many();
        const id = newId(12), owner = newId(32), { error } = await db.from('asks').insert({ id, owner: await sha(owner), sealed: b.sealed, lang: langOf(b.lang) }); if (error) throw error;
        await Promise.all([count('asks'), b.via === true && count('asks_via_quiz')]); return json({ id, owner });
      }
      case 'open': { const r = await call('ask_open', { p_id: b.id }); if (!r) return none(); if (r.first) await count('asks_opened'); const { first: _, ...more } = r; return json(more); }
      case 'step': { const r = await call('ask_step', { p_id: b.id, p_step: whole(b.step, 5), p_maybes: whole(b.maybes, 999), p_picks: picks }); if (r?.told) await count('asks_played'); return r ? json({ live: r.live }) : none(); }
      case 'say': {
        if (typeof b.yes !== 'boolean') return bad(); if (!await allowed('say')) return many();
        const r = await call('ask_say', { p_id: b.id, p_yes: b.yes, p_picks: picks }); if (!r) return none(); if (r.fresh) await count(b.yes ? 'asks_yes' : 'asks_no'); return json({ answer: r.answer }, r.fresh ? 200 : 409);
      }
      case 'look': { if (!isOwner(b.owner)) return bad(); const r = await call('ask_look', { p_id: b.id, p_owner: await sha(b.owner), p_full: b.full === true }); return r ? json(r) : none(); }
      case 'again': {
        if (typeof b.yes !== 'boolean' || (b.owner !== undefined && !isOwner(b.owner))) return bad(); if (!await allowed('again')) return many();
        const r = await call('ask_again', { p_id: b.id, p_owner: b.owner ? await sha(b.owner) : null, p_yes: b.yes }); if (!r) return none(); if (r.fresh) await count('asks_again'); return json({ again: r.again });
      }
      case 'drop': {
        if (!isOwner(b.owner)) return bad(); const { count: n, error } = await db.from('asks').delete({ count: 'exact' }).eq('id', b.id).eq('owner', await sha(b.owner)); if (error) throw error;
        return n ? json({ ok: true }) : none();
      }
      default: return bad();
    }
  } catch (e) { console.error('ask', String(b.do).slice(0, 12), String((e as Error)?.message ?? e).slice(0, 160)); return json({ error: 'Something went wrong' }, 502); }
});
