// The word of the day on a phone (docs/dont-say-it.md): that somebody was caught, that the other one has looked, and in the morning, for two who've been
// playing, that there's a new one. Never at night, never twice about the same thing, nothing to whoever asked for quiet, and never the word itself.
import { db } from './agentdb.ts';
import { notify } from './notify.ts';
import { localDateParts } from './occasions.ts';
import { wordPush } from './wordpush.ts';

type Settings = { user_id: string; lang: string | null; timezone: string | null; reminders_enabled: boolean | null; proactivity: string | null };
const fill = (s: string, name: string) => s.replaceAll('{name}', name), first = (s: unknown): string => String(s ?? '').trim().split(/\s+/)[0] ?? '', MIN = 60_000;
const partsOf = (zone: string | null, now = new Date()) => { try { return localDateParts(now, zone ?? 'America/New_York'); } catch { return localDateParts(now, 'America/New_York'); } };
const dayAt = (zone: string | null, now = new Date()): string => { const l = partsOf(zone, now); return `${l.y}-${String(l.m).padStart(2, '0')}-${String(l.d).padStart(2, '0')}`; };
/** From eight in the morning until ten at night, where they are */
const awake = (zone: string | null) => { const h = partsOf(zone).hour; return h >= 8 && h < 22; };
const push = (to: Settings, what: 'caught' | 'looked' | 'out', name: string): Promise<boolean> => { const w = wordPush(to.lang)[what]; return notify(to.user_id, fill(w[1], name), { pushOnly: true, title: fill(w[0], name), tag: `word-${what === 'caught' ? 'caught' : 'day'}`, url: '/?tab=word' }); };
async function person(id: string): Promise<Settings> { const { data } = await db.from('agent_settings').select('user_id, lang, timezone, reminders_enabled, proactivity').eq('user_id', id).maybeSingle(); return (data as Settings | null) ?? { user_id: id, lang: null, timezone: null, reminders_enabled: true, proactivity: null }; }

/** Called by the phone that caught somebody (`id`: which slip), or that has just looked (`id`: which day). True once the other one's phone was told. */
export async function tellWord(me: string, partner: string | null, id: string, what: 'caught' | 'looked'): Promise<boolean> {
  if (!partner) return false; const now = new Date().toISOString();
  if (what === 'caught') {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
    // A bad evening is one word on the lock screen, not ten: the rest waits inside
    const { data: last } = await db.from('slips').select('id').eq('owner', me).gte('told_at', new Date(Date.now() - 10 * MIN).toISOString()).limit(1);
    const { data: it } = await db.from('slips').update({ told_at: now }).eq('id', id).eq('owner', me).eq('mine', false).is('told_at', null).gte('at', new Date(Date.now() - 10 * MIN).toISOString()).select('id'); if (!it?.length || last?.length) return false;
  } else {
    if (!/^\d{4}-\d\d-\d\d$/.test(id)) return false; const { data: it } = await db.from('word_days').update({ told_at: now }).eq('user_id', me).eq('day', id).is('told_at', null).select('day'); if (!it?.length) return false;
  }
  const [to, { data: p }] = await Promise.all([person(partner), db.from('profiles').select('full_name').eq('id', me).maybeSingle()]), name = first(p?.full_name); if (!name || to.reminders_enabled === false || !awake(to.timezone)) return false;
  // Whoever has looked already needn't be told that the other one has
  if (what === 'looked') { const { data: theirs } = await db.from('word_days').select('day').eq('user_id', partner).eq('day', dayAt(to.timezone)).maybeSingle(); if (theirs) return false; }
  return push(to, what, name);
}

/** At eight in the morning where they are, to whoever hasn't looked yet, as long as both of them have been playing this week */
export async function newWords(people: Settings[], force = false, now = new Date()): Promise<number> {
  const at = people.filter(p => p.reminders_enabled !== false && p.proactivity !== 'quiet' && (force || partsOf(p.timezone, now).hour === 8)); if (!at.length) return 0; let n = 0;
  for (let i = 0; i < at.length; i += 100) {
    const some = at.slice(i, i + 100), ids = some.map(p => p.user_id), list = `(${ids.join(',')})`, { data: ties } = await db.from('partner_connections').select('user_id, partner_id').eq('status', 'connected').or(`user_id.in.${list},partner_id.in.${list}`);
    const pair = new Map<string, string>(); for (const t of ties ?? []) { if (!pair.has(t.user_id)) pair.set(t.user_id, t.partner_id); if (!pair.has(t.partner_id)) pair.set(t.partner_id, t.user_id); }
    const both = [...new Set(ids.flatMap(x => [x, pair.get(x)].filter(Boolean) as string[]))]; if (!pair.size) continue;
    const [{ data: rows }, { data: names }] = await Promise.all([db.from('word_days').select('user_id, day').in('user_id', both).gte('day', new Date(now.getTime() - 4 * 86_400_000).toISOString().slice(0, 10)), db.from('profiles').select('id, full_name').in('id', both)]);
    for (const p of some) {
      const them = pair.get(p.user_id); if (!them) continue; const today = dayAt(p.timezone, now), mine = (rows ?? []).filter(r => r.user_id === p.user_id), name = first(names?.find(x => x.id === them)?.full_name);
      if (!name || !mine.length || mine.some(r => r.day === today) || !(rows ?? []).some(r => r.user_id === them)) continue;
      try { if (await push(p, 'out', name)) n++; } catch (e) { console.error('words', String((e as Error)?.message ?? e).slice(0, 120)); }
    }
  }
  return n;
}
