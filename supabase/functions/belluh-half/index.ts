// Other Half (docs/other-half.md, ../_shared/halves.ts): half a face goes from one phone to the other, sealed, and a picture
// two people put up gets their friends' taps. Nobody signs in for any of it. No address is kept: limits go by a hash that
// changes every day.
// Deploy with: supabase functions deploy belluh-half --no-verify-jwt
//
// POST ?do=leave&proof=&lang=&via=   the sealed left half (bytes)   → { id }
//      ?do=get&id=&side=left|right                                  → the bytes, or 404
//      ?do=look&id=                                                 → { both }
//      ?do=answer&id=                the sealed right half (bytes)  → { ok }, or 409 when somebody already did
//      ?do=drop&id=&proof=                                          → { ok }
//      ?do=open&via=                 a form: facts, picture         → { id, owner }, or 422 when it can't go up
//      ?do=see&v=   { who }                                         → the vote, or 404
//      ?do=tap&v=   { who, side }                                   → the vote
//      ?do=down&v=  { owner? }                                      → { ok }

import { db } from '../_shared/agentdb.ts';
import { jsonAnswer, type Asked } from '../_shared/gemini.ts';
import { serverKey } from '../_shared/keys.ts';
import { A_DAY, CHECK, checkWords, DAY, isId, isPicture, isProof, isVote, isWho, langOf, LIMITS, newId, PACKET, PICTURE, sha, verdict, voteFacts, WEEK, whoAsks } from '../_shared/halves.ts';

// The site, its preview, the iPhone and Android apps (docs/native-app.md), and a developer's own
const ORIGINS = ['https://belluh.com', 'https://www.belluh.com', 'https://belluh.placetta.pages.dev', 'https://belluh-next.placetta.pages.dev', 'capacitor://localhost', 'https://localhost', 'http://localhost:5173', 'http://localhost:4173'];
const ours = (o: string) => ORIGINS.includes(o) || /^https:\/\/([a-z0-9-]+\.)?belluh\.pages\.dev$/.test(o) || (/^http:\/\/127\.0\.0\.1/.test(Deno.env.get('SUPABASE_URL') ?? '') && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o));
const cors = (origin: string | null) => ({ 'Access-Control-Allow-Origin': origin && ours(origin) ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Vary': 'Origin', 'Cache-Control': 'no-store' });

const packets = db.storage.from('halves'), posters = db.storage.from('posters');
const count = (what: string) => db.rpc('half_count', { p_what: what }).then(() => {}, () => {});
const young = (at: string) => Date.now() - Date.parse(at) < WEEK;
/** The body, unless it's far too much of one. Its own word for how long it is isn't trusted. */
async function bytesOf(req: Request, max: number): Promise<Uint8Array | null> {
  if (Number(req.headers.get('content-length') ?? 0) > max || !req.body) return null;
  const parts: Uint8Array[] = []; let n = 0;
  for await (const p of req.body) { n += p.length; if (n > max) return null; parts.push(p); }
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
const base64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

/** Carries on after the answer is sent, for as long as the server lets it */
const later = (p: Promise<unknown>) => { const quiet = p.catch(e => console.error('half later', String(e?.message ?? e).slice(0, 160))); (globalThis as any).EdgeRuntime?.waitUntil?.(quiet); };

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin')), json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const q = new URL(req.url).searchParams, what = q.get('do'), id = q.get('id'), v = q.get('v'), none = () => json({ error: 'Not here' }, 404), via = isVote(q.get('via'));
  const asker = await whoAsks(req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ?? '', serverKey());
  const allowed = async (k: keyof typeof LIMITS, on = '') => (await db.rpc('half_allowed', { p_key: `${k}:${on}${asker}`, p_max: LIMITS[k][0], p_minutes: LIMITS[k][1] })).data === true;
  const today = async (table: string) => (await db.from(table).select('id', { count: 'estimated', head: true }).gte('created_at', new Date(Date.now() - DAY).toISOString())).count ?? 0;
  const packet = async (x: string | null) => { if (!isId(x)) return null; const { data } = await db.from('half_packets').select('*').eq('id', x).maybeSingle(); return data && young(data.created_at) ? data : null; };
  const view = async (x: string, who: unknown, now?: { taps_a: number; taps_b: number; mine: number | null }) => {
    const { data: r } = await db.from('half_votes').select('*').eq('id', x).maybeSingle(); if (!r || !young(r.created_at)) return null;
    const t = now ?? { taps_a: r.taps_a, taps_b: r.taps_b, mine: isWho(who) ? (await db.from('half_taps').select('side').eq('vote', x).eq('who', who).maybeSingle()).data?.side ?? null : null };
    return { id: x, names: r.names, told: r.told, pair: r.pair, ends: r.ends, top: r.top, clocks: null, picture: posters.getPublicUrl(r.file).data.publicUrl, taps: [t.taps_a, t.taps_b], mine: t.mine, closes: r.closes_at, open: Date.parse(r.closes_at) > Date.now() };
  };
  try {
    switch (what) {
      case 'leave': {
        const proof = q.get('proof'), b = await bytesOf(req, PACKET.max); if (!isProof(proof) || !b || b.length < PACKET.min) return json({ error: 'Bad request' }, 400);
        if (!await allowed('leave') || await today('half_packets') >= A_DAY.packets) return json({ error: 'Too many at once' }, 429);
        const n = newId(12), { error: up } = await packets.upload(`${n}.left`, b, { contentType: 'application/octet-stream' }); if (up) throw up;
        const { error } = await db.from('half_packets').insert({ id: n, proof, lang: langOf(q.get('lang')) }); if (error) { await packets.remove([`${n}.left`]); throw error; }
        await Promise.all([count('left'), via && count('left_via_vote')]); return json({ id: n });
      }
      case 'get': {
        const p = await packet(id), side = q.get('side'); if (!p || (side !== 'left' && side !== 'right') || (side === 'right' && !p.answered_at)) return none();
        const { data, error } = await packets.download(`${p.id}.${side}`); if (error || !data) return none();
        return new Response(await data.arrayBuffer(), { headers: { ...headers, 'Content-Type': 'application/octet-stream' } });
      }
      case 'look': { const p = await packet(id); return p ? json({ both: !!p.answered_at }) : none(); }
      case 'answer': {
        const b = await bytesOf(req, PACKET.max); if (!b || b.length < PACKET.min) return json({ error: 'Bad request' }, 400);
        const p = await packet(id); if (!p) return none(); if (p.answered_at) return json({ error: 'Someone already did' }, 409);
        if (!await allowed('answer')) return json({ error: 'Too many at once' }, 429);
        // The first one in is the other half. The row decides which that is, and the file follows; a file that doesn't make it gives the place back.
        const { data: first } = await db.from('half_packets').update({ answered_at: new Date().toISOString() }).eq('id', p.id).is('answered_at', null).select('id');
        if (!first?.length) return json({ error: 'Someone already did' }, 409);
        const { error } = await packets.upload(`${p.id}.right`, b, { contentType: 'application/octet-stream', upsert: true });
        if (error) { await db.from('half_packets').update({ answered_at: null }).eq('id', p.id); throw error; }
        await count('met'); return json({ ok: true });
      }
      case 'drop': {
        const p = await packet(id); if (!p) return none(); if (p.proof !== q.get('proof')) return json({ error: 'Not yours' }, 403);
        await packets.remove([`${p.id}.left`, `${p.id}.right`]); await db.from('half_packets').delete().eq('id', p.id); return json({ ok: true });
      }
      case 'open': {
        if (Number(req.headers.get('content-length') ?? 0) > PICTURE.max + 8000) return json({ error: 'Bad request' }, 400);
        const f = await req.formData().catch(() => null), file = f?.get('picture'); let facts = null; try { facts = voteFacts(JSON.parse(String(f?.get('facts') ?? ''))); } catch { /* said below */ }
        const b = file instanceof Blob && file.size <= PICTURE.max ? new Uint8Array(await file.arrayBuffer()) : null;
        if (!facts || !b || !isPicture(b)) return json({ error: 'Bad request' }, 400);
        if (!await allowed('open') || await today('half_votes') >= A_DAY.votes) return json({ error: 'Too many at once' }, 429);
        const tried: number[] = [], look = (how: Asked) => jsonAnswer(CHECK.system, checkWords(facts!), CHECK.schema, [{ mimeType: 'image/jpeg', data: base64(b) }], how).catch(() => null);
        const up = verdict(await look({ tried })); if (!up) return json({ error: 'Nobody could look at it', tried }, 503);
        if (up === 'no') { await count('refused'); return json({ error: 'Not this one' }, 422); }
        const n = newId(10), owner = newId(32), name = `${n}-${newId(12)}.jpg`, { error: kept } = await posters.upload(name, b, { contentType: 'image/jpeg', cacheControl: '60' }); if (kept) throw kept;
        const { error } = await db.from('half_votes').insert({ id: n, owner: await sha(owner), ...facts, file: name }); if (error) { await posters.remove([name]); throw error; }
        // It's up on the quick one's word. The most careful one looks as well, and takes it down if it sees what the first one missed.
        later((async () => { if (verdict(await look({ calm: true })) !== 'no') return; await posters.remove([name]); await db.from('half_votes').delete().eq('id', n); await count('refused'); })());
        await Promise.all([count('votes'), via && count('votes_via_vote')]); return json({ id: n, owner });
      }
      case 'see': {
        if (!isVote(v)) return none(); const b = await req.json().catch(() => ({})), r = await view(v, b?.who); return r ? json(r) : none();
      }
      case 'tap': {
        const b = await req.json().catch(() => ({})); if (!isVote(v) || !isWho(b?.who) || (b.side !== 0 && b.side !== 1)) return json({ error: 'Bad request' }, 400);
        if (!await allowed('tap', `${v}:`)) return json({ error: 'Too many at once' }, 429);
        const { data, error } = await db.rpc('half_tap', { p_vote: v, p_who: b.who, p_side: b.side }); if (error) throw error;
        const now = data?.[0]; if (!now) return none(); if (now.fresh) await count('taps');
        const r = await view(v, b.who, now); return r ? json(r) : none();
      }
      case 'down': {
        if (!isVote(v)) return none(); const b = await req.json().catch(() => ({})), { data: r } = await db.from('half_votes').select('id, owner, file').eq('id', v).maybeSingle(); if (!r) return none();
        // Whoever put it up, or whoever says it's them in it: their word is enough, and a script gets only a few
        if (!(typeof b?.owner === 'string' && await sha(b.owner) === r.owner) && !await allowed('down')) return json({ error: 'Too many at once' }, 429);
        await posters.remove([r.file]); await db.from('half_votes').delete().eq('id', r.id); await count('down'); return json({ ok: true });
      }
      default: return json({ error: 'Bad request' }, 400);
    }
  } catch (e) { console.error('half', what, String((e as Error)?.message ?? e).slice(0, 160)); return json({ error: 'Something went wrong' }, 502); }
});
