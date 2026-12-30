// A letter whose day it is (docs/day.md, "A letter for a later day"): told once, at nine in the morning where they are, to whoever it's for. Who wrote it and that it opens today, never what
// it's about. Nothing to whoever has turned reminders off or asked for quiet: then it's on Home when they look. And nothing where one of the two may be afraid of the other (unsafe.ts).
import { db } from './agentdb.ts';
import { notify } from './notify.ts';
import { localDateParts } from './occasions.ts';
import { eitherMayBeUnsafe } from './unsafe.ts';
import { letterWords, lineWords, talkWords } from './letterwords.ts';

type Settings = { user_id: string; lang: string | null; timezone: string | null; reminders_enabled: boolean | null; proactivity: string | null };
const partsOf = (zone: string | null, now: Date) => { try { return localDateParts(now, zone ?? 'America/New_York'); } catch { return localDateParts(now, 'America/New_York'); } };

export async function openToday(people: Settings[], force = false, now = new Date()): Promise<number> {
  const at = people.filter(p => p.reminders_enabled !== false && p.proactivity !== 'quiet' && (force || partsOf(p.timezone, now).hour === 9)); if (!at.length) return 0; let n = 0;
  for (let i = 0; i < at.length; i += 200) {
    const some = new Map(at.slice(i, i + 200).map(p => [p.user_id, p]));
    const { data: waiting } = await db.from('couple_letters').select('id, by_user, for_user, day_letters!inner(opens, opened_at)').in('for_user', [...some.keys()]).is('told_at', null).is('day_letters.opened_at', null).gte('day_letters.opens', new Date(now.getTime() - 3 * 86_400_000).toISOString().slice(0, 10)).lte('day_letters.opens', new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10)).limit(1000);
    for (const l of (waiting ?? []) as any[]) {
      const p = some.get(l.for_user)!, d = partsOf(p.timezone, now), today = `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; if (l.day_letters.opens > today) continue;
      try {
        const { data: tie } = await db.from('partner_connections').select('user_id').eq('status', 'connected').or(`and(user_id.eq.${l.by_user},partner_id.eq.${l.for_user}),and(user_id.eq.${l.for_user},partner_id.eq.${l.by_user})`).limit(1); if (!tie?.length || await eitherMayBeUnsafe([l.by_user, l.for_user])) continue;
        const { data: mine } = await db.from('couple_letters').update({ told_at: now.toISOString() }).eq('id', l.id).is('told_at', null).select('id'); if (!mine?.length) continue;
        const { data: who } = await db.from('profiles').select('full_name').eq('id', l.by_user).maybeSingle(), name = String(who?.full_name ?? '').trim().split(/\s+/)[0]; if (!name) continue; const w = letterWords(p.lang);
        if (await notify(p.user_id, w[1], { pushOnly: true, title: w[0].replaceAll('{name}', name), tag: 'letter', url: '/' })) n++;
      } catch (e) { console.error('letters', String((e as Error)?.message ?? e).slice(0, 120)); }
    }
  }
  return n;
}

/** A line out of their book whose day it is (docs/day.md, "The book"): each of the two is told once, at nine in the morning where they are, that there's one and not whose. The same rules. */
export async function linesOpen(people: Settings[], force = false, now = new Date()): Promise<number> {
  const at = people.filter(p => p.reminders_enabled !== false && p.proactivity !== 'quiet' && (force || partsOf(p.timezone, now).hour === 9)); if (!at.length) return 0; let n = 0;
  for (let i = 0; i < at.length; i += 200) {
    const some = new Map(at.slice(i, i + 200).map(p => [p.user_id, p])), { data } = await db.rpc('lines_today', { p_users: [...some.keys()] });
    for (const x of (data ?? []) as { id: string; a: string | null; b: string | null; opens: string; told_a: string | null; told_b: string | null }[]) for (const side of ['a', 'b'] as const) {
      const p = x[side] && some.get(x[side]!), d = p ? partsOf(p.timezone, now) : null, today = d && `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`, told = side === 'a' ? 'told_a' : 'told_b'; if (!p || !today || x.opens !== today || x[told] === today) continue;
      try {
        if (x.a && x.b) { const { data: tie } = await db.from('partner_connections').select('user_id').eq('status', 'connected').or(`and(user_id.eq.${x.a},partner_id.eq.${x.b}),and(user_id.eq.${x.b},partner_id.eq.${x.a})`).limit(1); if (!tie?.length || await eitherMayBeUnsafe([x.a, x.b])) continue; }
        const { data: mine } = await db.from('couple_books').update({ [told]: today }).eq('id', x.id).or(`${told}.is.null,${told}.lt.${today}`).select(`id, ${told}`); if (!mine?.length) continue; const w = lineWords(p.lang);   // PostgREST only filters a change by what it's asked to give back
        if (await notify(p.user_id, w[1], { pushOnly: true, title: w[0], tag: 'line', url: '/' })) n++;
      } catch (e) { console.error('lines', String((e as Error)?.message ?? e).slice(0, 120)); }
    }
  }
  return n;
}

/** Whoever runs Belluh has answered what one of them wrote (docs/numbers.md): only that one is told, once */
export async function answered(people: Settings[], force = false, now = new Date()): Promise<number> {
  const at = people.filter(p => p.reminders_enabled !== false && p.proactivity !== 'quiet' && (force || partsOf(p.timezone, now).hour === 9)); let n = 0;
  for (let i = 0; i < at.length; i += 200) {
    const some = new Map(at.slice(i, i + 200).map(p => [p.user_id, p])), { data } = await db.from('miss_talk').update({ told_at: now.toISOString() }).in('user_id', [...some.keys()]).eq('ours', true).is('read_at', null).is('told_at', null).select('user_id');
    for (const id of new Set((data ?? []).map((x: any) => x.user_id as string))) try { const p = some.get(id)!, w = talkWords(p.lang); if (await notify(id, w[1], { pushOnly: true, title: w[0], tag: 'talk', url: '/' })) n++; } catch (e) { console.error('talk', String((e as Error)?.message ?? e).slice(0, 120)); }
  }
  return n;
}
