// Draw me (docs/draw-me.md, ../_shared/draws.ts): carries sealed drawings from one phone to another, and holds the ones on somebody's wall. Nobody
// signs in for it. No address is kept: limits go by a hash that changes every day (../_shared/halves.ts, whoAsks).
// Deploy with: supabase functions deploy belluh-draw --no-verify-jwt
//
// POST { do: 'leave', kind: 'two', card, work, lang?, via? }   → { id, owner }
//      { do: 'leave', kind: 'many', card, lang?, via? }        → { id, owner }
//   for two:
//      { do: 'open', id }                                      → { card, done, paid, invite, first?, answer? }, or 404; first and answer only once both have drawn
//      { do: 'start', id }                                     → { ok }                they're drawing right now
//      { do: 'answer', id, work }                              → { first, answer }, 409 if somebody already has
//      { do: 'look', id, owner, full? }                        → { opened, here, step, done, paid, invite, answer?, first?, card? }
//      { do: 'pay', id, sealed, owner? }                       → { ok }                what this one paid for the other one's
//      { do: 'invite', id, sealed }                            → { ok }                the way into the Belluh of whoever has one now, for the other
//   for a wall:
//      { do: 'add', id, work, via? }                           → { n, mine }, 409 when it's full
//      { do: 'wall', id, owner? | mine? }                      → { card, all, full, works: [{ n, sealed, hung }] }: all of them for its owner, what hangs for whoever drew on it
//      { do: 'hang', id, owner, n, yes }                       → { ok }
//      { do: 'drop', id, owner }                               → { ok }

import { db } from '../_shared/agentdb.ts';
import { serverKey } from '../_shared/keys.ts';
import { cors } from '../_shared/origins.ts';
import { A_DAY, isDraw, isOwn, isSealed, LIMITS, ON_A_WALL } from '../_shared/draws.ts';
import { DAY, langOf, newId, sha, whoAsks } from '../_shared/halves.ts';

const count = (what: string) => db.rpc('half_count', { p_what: what }).then(() => {}, () => {});

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin')), json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (Number(req.headers.get('content-length') ?? 0) > 20_000) return json({ error: 'Bad request' }, 400);
  const b = await req.json().catch(() => null), none = () => json({ error: 'Not here' }, 404), bad = () => json({ error: 'Bad request' }, 400), many = () => json({ error: 'Too many at once' }, 429);
  if (!b || typeof b !== 'object' || (b.do !== 'leave' && !isDraw(b.id)) || (b.owner !== undefined && !isOwn(b.owner))) return bad();
  const allowed = async (k: keyof typeof LIMITS) => {
    const asker = await whoAsks(req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ?? '', serverKey());
    return (await db.rpc('half_allowed', { p_key: `draw-${k}:${asker}`, p_max: LIMITS[k][0], p_minutes: LIMITS[k][1] })).data === true;
  };
  const call = async (fn: string, args: Record<string, unknown>) => { const { data, error } = await db.rpc(fn, args); if (error) throw error; return data as any; };
  const own = async () => (b.owner ? await sha(b.owner) : null);
  try {
    switch (b.do) {
      case 'leave': {
        const two = b.kind === 'two'; if ((!two && b.kind !== 'many') || !isSealed(b.card, 'card') || (two && !isSealed(b.work, 'work'))) return bad();
        const today = async () => (await db.from('draws').select('id', { count: 'estimated', head: true }).gte('created_at', new Date(Date.now() - DAY).toISOString())).count ?? 0;
        if (!await allowed('leave') || await today() >= A_DAY) return many();
        const id = newId(12), owner = newId(32), { error } = await db.from('draws').insert({ id, owner: await sha(owner), kind: b.kind, card: b.card, first: two ? b.work : null, lang: langOf(b.lang) }); if (error) throw error;
        await Promise.all([count(two ? 'draws' : 'draws_walls'), b.via === true && count('draws_via')]); return json({ id, owner });
      }
      case 'open': { const r = await call('draw_open', { p_id: b.id }); if (!r) return none(); if (r.fresh) await count('draws_opened'); const { fresh: _, ...more } = r; return json(more); }
      case 'start': return (await call('draw_start', { p_id: b.id })) ? json({ ok: true }) : none();
      case 'answer': {
        if (!isSealed(b.work, 'work')) return bad(); if (!await allowed('work')) return many();
        const r = await call('draw_answer', { p_id: b.id, p_work: b.work }); if (!r) return none(); if (r.fresh) await count('draws_both'); return json({ first: r.first, answer: r.answer }, r.fresh ? 200 : 409);
      }
      case 'look': { if (!b.owner) return bad(); const r = await call('draw_look', { p_id: b.id, p_owner: await own(), p_full: b.full === true }); return r ? json(r) : none(); }
      case 'pay': { if (!isSealed(b.sealed, 'paid')) return bad(); if (!await allowed('pay')) return many(); const r = await call('draw_pay', { p_id: b.id, p_owner: await own(), p_sealed: b.sealed }); if (!r) return none(); if (r.fresh) await count('draws_sold'); return json({ ok: true }); }
      case 'invite': { if (!isSealed(b.sealed, 'paid')) return bad(); if (!await allowed('pay')) return many(); return (await call('draw_invite', { p_id: b.id, p_sealed: b.sealed })) ? json({ ok: true }) : none(); }
      case 'add': {
        if (!isSealed(b.work, 'work')) return bad(); if (!await allowed('work')) return many();
        const mine = newId(32), r = await call('draw_add', { p_id: b.id, p_work: b.work, p_mine: await sha(mine), p_max: ON_A_WALL }); if (!r) return none(); if (r.full) return json({ error: 'Full' }, 409); await Promise.all([count('draws_hung'), b.via === true && count('draws_via')]); return json({ n: r.n, mine });
      }
      case 'wall': { if (b.mine !== undefined && !isOwn(b.mine)) return bad(); const r = await call('draw_wall', { p_id: b.id, p_owner: await own(), p_mine: b.mine ? await sha(b.mine) : null, p_max: ON_A_WALL }); return r ? json(r) : none(); }
      case 'hang': { if (!b.owner || !Number.isInteger(b.n) || typeof b.yes !== 'boolean') return bad(); return (await call('draw_hang', { p_id: b.id, p_owner: await own(), p_n: b.n, p_yes: b.yes })) ? json({ ok: true }) : none(); }
      case 'drop': { if (!b.owner) return bad(); const { count: n, error } = await db.from('draws').delete({ count: 'exact' }).eq('id', b.id).eq('owner', await own()); if (error) throw error; return n ? json({ ok: true }) : none(); }
      default: return bad();
    }
  } catch (e) { console.error('draw', String(b.do).slice(0, 12), String((e as Error)?.message ?? e).slice(0, 160)); return json({ error: 'Something went wrong' }, 502); }
});
