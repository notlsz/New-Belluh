// Database helpers shared by the Belluh agent and its weekly job. Uses the service role,
// so every query here applies the privacy rule itself (see visibleEntries).

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.45.4';
import {
  visibleEntries, entriesBlock, occasionsBlock, systemPrompt, hideUnansweredDaily, factsBlock, notesBlock, weeksBlock,
  plansBlock, sharedBetween, usSystemPrompt, todayIs, rightNow, whenSaid, type EntryRow, type OccasionRow, type NoteRow, type PastWeek, type PlanRow,
} from './agent.ts';
import { localDateParts } from './occasions.ts';
import { weekStart, pairOf, type CheckinStatus } from './weekly.ts';
import { serverKey } from './keys.ts';
import { countryOf, partnerCountryOf, regionBrief } from './region.ts';
import { goalLine, type Goal } from './goals.ts';
import { milestones, skyBlock, noveltyLine, loveCalendar, type DatedOccasion } from './jarvis.ts';
import { kissLine, type KissRow } from './kisses.ts';
import { writtenIn } from './story.ts';
import { runningBlock, type Running } from './errands.ts';
import { bellaPassportBlock, bellaSections, cleanPassport, type StoredPassport } from './passport.ts';

export const db: SupabaseClient = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), {
  auth: { persistSession: false },
});

export interface Ctx {
  userId: string;
  myName: string;
  partnerId: string | null;
  partnerName: string | null;
  partnerIds: string[];
  timezone: string;
  country: string;                 // where they live (region.ts): what they told Bella, else their time zone
  partnerCountry: string | null;   // where their partner lives, when it's somewhere else matters (long distance)
}

const first = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0] || null;

export async function loadCtx(userId: string, timezone: string): Promise<Ctx> {
  const { data: conns } = await db.from('partner_connections')
    .select('user_id, partner_id, created_at').eq('status', 'connected').or(`user_id.eq.${userId},partner_id.eq.${userId}`)
    .order('created_at', { ascending: true });
  const partnerIds = [...new Set((conns ?? []).map(c => (c.user_id === userId ? c.partner_id : c.user_id)))];
  const partnerId = partnerIds[0] ?? null;
  const [{ data: profiles }, { data: settings }] = await Promise.all([
    db.from('profiles').select('id, full_name, partner_name').in('id', [userId, ...partnerIds]),
    db.from('agent_settings').select('user_id, timezone, country').in('user_id', partnerId ? [userId, partnerId] : [userId]),
  ]);
  const me = profiles?.find(p => p.id === userId), partnerProfile = profiles?.find(p => p.id === partnerId);
  const mine = settings?.find(s => s.user_id === userId), theirs = partnerId ? settings?.find(s => s.user_id === partnerId) : null;
  return {
    userId, partnerIds, partnerId, timezone,
    country: countryOf(mine?.country, timezone),
    partnerCountry: partnerCountryOf(mine ?? null, theirs ?? null),
    myName: first(me?.full_name) ?? 'there',
    partnerName: first(partnerProfile?.full_name) ?? first(me?.partner_name) ?? null,
  };
}

/** Came in with one tap and hasn't given an email or a Google account yet (docs/one-tap.md) */
export const isGuest = async (userId: string): Promise<boolean> => (await db.rpc('is_guest', { p_user: userId })).data === true;

export interface WeekAction { id: string; action: string; why: string | null; week_start: string }

/** This week's shared action for the person and their partner, with who has checked in. */
export async function weekAction(ctx: Ctx, start?: string): Promise<{ action: WeekAction | null; checkins: { user_id: string; status: CheckinStatus }[] }> {
  const ws = start ?? weekStart(localDateParts(new Date(), ctx.timezone));
  const pair = pairOf(ctx.userId, ctx.partnerId);
  let q = db.from('weekly_actions').select('id, action, why, week_start').eq('user_a', pair.user_a).eq('week_start', ws);
  q = pair.user_b ? q.eq('user_b', pair.user_b) : q.is('user_b', null);
  const { data: action } = await q.maybeSingle();
  if (!action) return { action: null, checkins: [] };
  const { data: checkins } = await db.from('weekly_checkins').select('user_id, status').eq('action_id', action.id);
  return { action, checkins: (checkins ?? []) as { user_id: string; status: CheckinStatus }[] };
}

/** What the app shows for this week: the shared action plus each person's check-in. */
export async function weekView(ctx: Ctx) {
  const { action, checkins } = await weekAction(ctx);
  if (!action) return null;
  const status = (id: string | null) => (id ? checkins.find(c => c.user_id === id)?.status ?? null : null);
  return { ...action, mine: status(ctx.userId), partner: status(ctx.partnerId), partner_name: ctx.partnerName };
}

export async function buildSystem(ctx: Ctx): Promise<string> {
  const today = localDateParts(new Date(), ctx.timezone);
  const names: Record<string, string> = { [ctx.userId]: ctx.myName };
  if (ctx.partnerId && ctx.partnerName) names[ctx.partnerId] = ctx.partnerName;
  // Everything she's told is asked for at the same time: somebody is waiting for her answer
  const week = weekAction(ctx).catch(() => ({ action: null, checkins: [] as { user_id: string; status: CheckinStatus }[] }));
  const [{ data: rows }, { data: mem }, { data: occ }, wk, notes, pastWeeks, plans, passport, { data: lastOut }, { data: goalRows }, { data: watchRows }, { data: set }, kissed, { data: errandRows }] = await Promise.all([
    db.from('journal_entries').select('id, user_id, content, title, mood, is_shared, tags, created_at, audio_url, photo_url')
      .in('user_id', [ctx.userId, ...ctx.partnerIds]).order('created_at', { ascending: false }).limit(200),
    db.from('agent_memories').select('fact').eq('user_id', ctx.userId).order('created_at').limit(60),
    db.from('occasions').select('label, month, day, year, repeats_yearly, mentioned_at, source').eq('user_id', ctx.userId),
    week, recentNotes(ctx), week.then(w => earlierWeeks(ctx, names, w.action?.id ?? null)), couplePlans(ctx), passportFor(ctx),
    db.from('bookings').select('starts_at').eq('user_id', ctx.userId).eq('status', 'booked')
      .in('kind', ['table', 'trip', 'experience', 'dinner']).lte('starts_at', new Date().toISOString()).order('starts_at', { ascending: false }).limit(1),
    db.from('couple_goals').select('kind, title, target, progress, currency, period, period_key, due_on, steps').eq('status', 'active').or(`created_by.eq.${ctx.userId},partner_id.eq.${ctx.userId}`).limit(12),
    db.from('watches').select('what, until_on').eq('user_id', ctx.userId).eq('status', 'watching').limit(10),
    db.from('personal_reminders').select('body, due_at').eq('user_id', ctx.userId).eq('status', 'scheduled').order('due_at').limit(8),
    kissesOf(ctx).catch(() => null),
    db.from('errands').select('id, title, every, clock, next_at').eq('user_id', ctx.userId).in('status', ['waiting', 'working']).order('next_at').limit(16),
  ]);
  const all = (rows ?? []) as EntryRow[];
  const entries = hideUnansweredDaily(ctx.userId, visibleEntries(ctx.userId, ctx.partnerIds, all));
  // "About us" notes either of them wrote (shared with the couple by design)
  const facts = factsBlock(all.filter(r => r.user_id === ctx.userId || (r.is_shared && ctx.partnerIds.includes(r.user_id))), names);
  const words: Record<string, string> = { done: 'did it', not_yet: 'not yet', skipped: 'skipped' };
  const weekly = wk.action
    ? `"${wk.action.action}"` + (wk.checkins.length ? ` (${wk.checkins.map(c => `${names[c.user_id] ?? 'Partner'}: ${words[c.status]}`).join(', ')})` : ' (no check-ins yet)')
    : null;

  // What a good assistant keeps an eye on: day counts and the next milestone, the night sky, time since a date
  const chosen = plans.map(p => p.options.find(o => o.id === p.chosen_option)?.starts_at ?? null);
  const goalsBlock = (goalRows ?? []).length ? `Their goals together:\n${(goalRows as Goal[]).map(g => `- ${goalLine(g, today)}`).join('\n')}` : null;
  const watchingBlock = (watchRows ?? []).length ? `You're watching for: ${(watchRows ?? []).map(w => `${w.what} (until ${w.until_on})`).join('; ')}` : null;
  const errandsBlock = (errandRows ?? []).length ? `What you do for them by yourself (do_later; stop_doing ends one):\n${runningBlock(errandRows as Running[], ctx.timezone)}` : null;
  const watch = [kissed, errandsBlock, goalsBlock, watchingBlock, milestones((occ ?? []) as DatedOccasion[], today, ctx.country), loveCalendar(ctx.country, today), skyBlock(today), noveltyLine([...(lastOut ?? []).map(b => b.starts_at), ...chosen])].filter(Boolean).join('\n') || null;

  return systemPrompt({
    myName: ctx.myName,
    partnerName: ctx.partnerName,
    memories: (mem ?? []).map(m => m.fact),
    entries: entriesBlock(entries, names, ctx.userId, ctx.timezone),
    dates: occasionsBlock((occ ?? []) as OccasionRow[], today, ctx.timezone),
    reminders: (set ?? []).map(r => `- ${whenSaid(r.due_at, ctx.timezone)}: ${r.body}`).join('\n') || null,
    today: todayIs(ctx.timezone),
    now: rightNow(ctx.timezone),
    weekly,
    facts,
    notes: notesBlock(notes, names, ctx.timezone),
    plans: plansBlock(plans, names, ctx.timezone),
    pastWeeks: weeksBlock(pastWeeks),
    region: regionBrief(ctx.country, ctx.partnerCountry, ctx.partnerName),
    watch,
    passport,
    writes: writtenIn(entries.map(e => String(e.content))),
  });
}

/**
 * Our Afterglow for Bella: the person's sections they share with her, and their partner's that the partner shares with
 * both of them and Bella. Approved text only (memory_passports); photos never reach the server. Each use is noted in
 * the owner's Activity, at most once an hour. The same block serves the app and texting: only the device can look at
 * photos, so texting Bella knows what the Afterglow says and nothing more.
 */
export async function passportFor(ctx: Ctx): Promise<string | null> {
  const ids = ctx.partnerId ? [ctx.userId, ctx.partnerId] : [ctx.userId];
  const { data, error } = await db.from('memory_passports').select('user_id, title, sections, share_partner, share_bella').in('user_id', ids);
  if (error || !data?.length) return null;
  const mine = data.find(r => r.user_id === ctx.userId), theirs = ctx.partnerId ? data.find(r => r.user_id === ctx.partnerId) : null;
  const a: StoredPassport | null = mine ? cleanPassport(mine) : null, b: StoredPassport | null = theirs ? cleanPassport(theirs) : null;
  const block = bellaPassportBlock(a, b, ctx.myName, ctx.partnerName);
  if (!block) return null;
  const since = new Date(Date.now() - 3600_000).toISOString();
  for (const [owner, p, both] of [[ctx.userId, a, false], [ctx.partnerId, b, true]] as const) {
    const sections = bellaSections(p, both);
    if (!owner || !sections.length) continue;
    const { data: recent } = await db.from('passport_activity').select('id').eq('owner_id', owner).eq('actor', 'bella').gte('created_at', since).limit(1);
    if (!recent?.length) await db.from('passport_activity').insert({ owner_id: owner, actor: 'bella', sections });
  }
  return block;
}

/** Belluh's context for the couple's shared thread: only what both of them can see. */
export async function buildUsSystem(ctx: Ctx): Promise<string> {
  if (!ctx.partnerId || !ctx.partnerName) throw new Error('no partner');
  const names: Record<string, string> = { [ctx.userId]: ctx.myName, [ctx.partnerId]: ctx.partnerName };
  const week = weekAction(ctx).catch(() => ({ action: null, checkins: [] as { user_id: string; status: CheckinStatus }[] }));
  const [{ data: rows }, wk, pastWeeks, plans, kissed] = await Promise.all([
    db.from('journal_entries').select('id, user_id, content, title, mood, is_shared, tags, created_at, audio_url, photo_url')
      .in('user_id', [ctx.userId, ctx.partnerId]).eq('is_shared', true).order('created_at', { ascending: false }).limit(200),
    week, week.then(w => earlierWeeks(ctx, names, w.action?.id ?? null)), couplePlans(ctx), kissesOf(ctx).catch(() => null),
  ]);
  const all = (rows ?? []) as EntryRow[];
  const words: Record<string, string> = { done: 'did it', not_yet: 'not yet', skipped: 'skipped' };
  // Entry text is written from nobody's point of view here ("Maya", "Dan"), never "you"
  const neutral = (e: EntryRow[]) => entriesBlock(e, names, '__nobody__', ctx.timezone);
  return usSystemPrompt({
    names: [ctx.myName, ctx.partnerName],
    today: todayIs(ctx.timezone),
    now: rightNow(ctx.timezone),
    facts: [factsBlock(all.filter(r => r.is_shared), names), kissed].filter(Boolean).join('\n') || null,
    weekly: wk.action ? `"${wk.action.action}"` + (wk.checkins.length ? ` (${wk.checkins.map(c => `${names[c.user_id] ?? 'Partner'}: ${words[c.status]}`).join(', ')})` : ' (no check-ins yet)') : null,
    pastWeeks: weeksBlock(pastWeeks),
    plans: plansBlock(plans, names, ctx.timezone),
    entries: neutral(sharedBetween(ctx.userId, ctx.partnerId, all)),
    region: regionBrief(ctx.country, ctx.partnerCountry, ctx.partnerName),
  });
}

/** The kiss of the day (docs/kiss.md), in numbers: how many, today's, the longest, what's owed. Nothing until there's been one. */
async function kissesOf(ctx: Ctx): Promise<string | null> {
  if (!ctx.partnerId || !ctx.partnerName) return null; const two = [ctx.userId, ctx.partnerId], cols = 'owner, day, ms, line', d = localDateParts(new Date(), ctx.timezone);
  const [{ data: rows, count, error }, { data: best }, { data: away, count: open }, { data: owed }] = await Promise.all([
    db.from('kisses').select(cols, { count: 'exact' }).in('owner', two).is('far', null).order('at', { ascending: false }).limit(20), db.from('kisses').select(cols).in('owner', two).is('far', null).order('ms', { ascending: false }).limit(1),
    db.from('kisses').select(`${cols}, closed_at`, { count: 'exact' }).in('owner', two).not('far', 'is', null).order('at', { ascending: false }).limit(200), db.rpc('kiss_owed', { p_me: ctx.userId, p_them: ctx.partnerId }),
  ]);
  if (error) return null; const due = (who: string) => ((owed ?? []) as { who: string }[]).filter(o => o.who === who).length;
  return kissLine((rows ?? []) as KissRow[], count ?? 0, (best?.[0] as KissRow | undefined) ?? null, [{ name: ctx.myName, n: due(ctx.userId) }, { name: ctx.partnerName, n: due(ctx.partnerId) }], { [ctx.userId]: ctx.myName, [ctx.partnerId]: ctx.partnerName }, `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`,
    open ? { open: (away ?? []).filter(k => !k.closed_at).length, last: (away?.[0] as KissRow | undefined) ?? null } : null);
}

export async function couplePlans(ctx: Ctx): Promise<PlanRow[]> {
  if (!ctx.partnerId) return [];
  const me = ctx.userId, p = ctx.partnerId;
  const { data } = await db.from('plans').select('id, created_by, partner_id, title, status, options, chosen_option, partner_note, created_at')
    .or(`and(created_by.eq.${me},partner_id.eq.${p}),and(created_by.eq.${p},partner_id.eq.${me})`)
    .order('created_at', { ascending: false }).limit(10);
  return (data ?? []) as PlanRow[];
}

async function recentNotes(ctx: Ctx): Promise<NoteRow[]> {
  if (!ctx.partnerId) return [];
  const p = ctx.partnerId, me = ctx.userId;
  const { data } = await db.from('partner_notes').select('from_user, to_user, body, created_at')
    .or(`and(from_user.eq.${me},to_user.eq.${p}),and(from_user.eq.${p},to_user.eq.${me})`)
    .order('created_at', { ascending: false }).limit(6);
  return (data ?? []) as NoteRow[];
}

async function earlierWeeks(ctx: Ctx, names: Record<string, string>, currentId: string | null): Promise<PastWeek[]> {
  const pair = pairOf(ctx.userId, ctx.partnerId);
  let q = db.from('weekly_actions').select('id, action, week_start').eq('user_a', pair.user_a);
  q = pair.user_b ? q.eq('user_b', pair.user_b) : q.is('user_b', null);
  const { data: weeks } = await q.order('week_start', { ascending: false }).limit(5);
  const past = (weeks ?? []).filter(w => w.id !== currentId).slice(0, 4);
  if (!past.length) return [];
  const { data: cs } = await db.from('weekly_checkins').select('action_id, user_id, status').in('action_id', past.map(w => w.id));
  return past.map(w => ({
    week_start: w.week_start, action: w.action,
    checkins: (cs ?? []).filter(c => c.action_id === w.id).map(c => ({ name: names[c.user_id] ?? 'Partner', status: c.status })),
  }));
}

export async function addMessage(userId: string, role: string, body: string, meta: Record<string, unknown> = {}) {
  const { data } = await db.from('agent_messages').insert({ user_id: userId, role, body, meta }).select().single();
  return data;
}

export async function history(userId: string, limit = 60) {
  const { data } = await db.from('agent_messages').select('id, role, body, meta, created_at')
    .eq('user_id', userId).order('created_at', { ascending: false }).limit(limit);
  return (data ?? []).reverse();
}
