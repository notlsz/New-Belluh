// The museum's word on a phone (docs/draw-me.md): that the other one has drawn you, that it's ready, that yours was bought; and in the evening, once,
// that a frame is still empty, to the two who aren't told "now" that day (docs/kiss.md): an evening has one call. Never at night, never twice about the same drawing, and nothing to whoever asked for quiet. Belluh's part of it is
// the words in drawwords.ts, written by hand in every language.
import { db } from './agentdb.ts';
import { notify } from './notify.ts';
import { localDateParts } from './occasions.ts';
import { drawWords } from './drawwords.ts';

type Settings = { user_id: string; lang: string | null; timezone: string | null; reminders_enabled: boolean | null; proactivity: string | null };
const fill = (s: string, name: string) => s.replaceAll('{name}', name), first = (s: unknown): string => String(s ?? '').trim().split(/\s+/)[0] ?? '';
const hourOf = (zone: string | null, now = new Date()): number => { try { return localDateParts(now, zone ?? 'America/New_York').hour; } catch { return 12; } };
/** Awake: from eight in the morning until ten at night, where they are */
const awake = (h: number) => h >= 8 && h < 22;
/** Discreet on a lock screen: who, and that there's something to see. What it's called and what was said stays inside. */
async function push(to: Settings, what: 'drew' | 'ready' | 'bought' | 'empty', name: string): Promise<boolean> {
  const w = drawWords(to.lang)[what]; return notify(to.user_id, fill(w[1], name), { pushOnly: true, title: fill(w[0], name), tag: `draw-${what}`, url: what === 'bought' ? '/' : '/?tab=draw' });
}

/** Called by the one who has just drawn, or bought. True once the other one's phone was told. */
export async function tellDrew(me: string, partner: string | null, day: string, what: 'drew' | 'bought'): Promise<boolean> {
  if (!partner || !/^\d{4}-\d\d-\d\d$/.test(day)) return false; const artist = what === 'drew' ? me : partner;
  const [{ data: d }, { data: other }] = await Promise.all([db.from('drawings').select('price, told_at, sold_at').eq('user_id', artist).eq('day', day).eq('slot', 'day').eq('down', false).maybeSingle(), db.from('drawings').select('user_id').eq('user_id', partner).eq('day', day).eq('slot', 'day').eq('down', false).maybeSingle()]);
  if (!d || (what === 'bought' && (d.price === null || !d.sold_at || Date.now() - Date.parse(d.sold_at) > 60_000))) return false;
  // Said once, however often it's asked for
  if (what === 'drew') { const { data: mine } = await db.from('drawings').update({ told_at: new Date().toISOString() }).eq('user_id', me).eq('day', day).eq('slot', 'day').is('told_at', null).select('user_id'); if (!mine?.length) return false; }
  const [{ data: s }, { data: p }] = await Promise.all([db.from('agent_settings').select('user_id, lang, timezone, reminders_enabled, proactivity').eq('user_id', partner).maybeSingle(), db.from('profiles').select('full_name').eq('id', me).maybeSingle()]);
  const to: Settings = (s as Settings | null) ?? { user_id: partner, lang: null, timezone: null, reminders_enabled: true, proactivity: null }, name = first(p?.full_name); if (!name || to.reminders_enabled === false || !awake(hourOf(to.timezone))) return false;
  return push(to, what === 'bought' ? 'bought' : other ? 'ready' : 'drew', name);
}

/** At eight in the evening where they are: to whoever hasn't drawn while the other one has, or while the two of them have been at it this week. Mostly the ones
    who are far apart: two in one place have their moment that evening instead, and this would be the second thing to go off. */
export async function emptyFrames(people: Settings[], force = false, now = new Date()): Promise<number> {
  const at = people.filter(p => p.reminders_enabled !== false && p.proactivity !== 'quiet' && (force || hourOf(p.timezone, now) === 20)); if (!at.length) return 0; let n = 0;
  for (let i = 0; i < at.length; i += 100) {
    const some = at.slice(i, i + 100), ids = some.map(p => p.user_id), list = `(${ids.join(',')})`, { data: ties } = await db.from('partner_connections').select('user_id, partner_id').eq('status', 'connected').or(`user_id.in.${list},partner_id.in.${list}`);
    const pair = new Map<string, string>(); for (const t of ties ?? []) { if (!pair.has(t.user_id)) pair.set(t.user_id, t.partner_id); if (!pair.has(t.partner_id)) pair.set(t.partner_id, t.user_id); }
    const both = [...new Set(ids.flatMap(x => [x, pair.get(x)].filter(Boolean) as string[]))]; if (!pair.size) continue;
    const [{ data: rows }, { data: names }, { data: calls }] = await Promise.all([db.from('drawings').select('user_id, day').in('user_id', both).eq('slot', 'day').eq('down', false).gte('day', new Date(now.getTime() - 5 * 86_400_000).toISOString().slice(0, 10)), db.from('profiles').select('id, full_name').in('id', both), db.from('kiss_calls').select('a, b, day, told_at').in('a', both).gte('day', new Date(now.getTime() - 2 * 86_400_000).toISOString().slice(0, 10))]);
    const drew = (u: string, day?: string) => (rows ?? []).some(r => r.user_id === u && (!day || r.day === day));
    for (const p of some) {
      const them = pair.get(p.user_id); if (!them) continue; let today: string; try { const l = localDateParts(now, p.timezone ?? 'America/New_York'); today = `${l.y}-${String(l.m).padStart(2, '0')}-${String(l.d).padStart(2, '0')}`; } catch { continue; }
      const name = first(names?.find(x => x.id === them)?.full_name); if (!name || drew(p.user_id, today) || (calls ?? []).some(c => (c.day === today || (c.told_at && now.getTime() - Date.parse(c.told_at) < 18 * 3_600_000)) && ((c.a === p.user_id && c.b === them) || (c.b === p.user_id && c.a === them)))) continue; const waits = drew(them, today); if (!waits && !(drew(p.user_id) && drew(them))) continue;
      try { if (await push(p, waits ? 'drew' : 'empty', name)) n++; } catch (e) { console.error('frames', String((e as Error)?.message ?? e).slice(0, 120)); }
    }
  }
  return n;
}
