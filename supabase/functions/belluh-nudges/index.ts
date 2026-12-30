// Belluh reaching out on its own. Every 5 minutes:
//   what somebody asked her to do later or again and again (../_shared/errandsdb.ts): "every Sunday", "only if it rains";
//   reminders Belluh set when someone asked ("remind me to call his mom Sunday at 5"), sent when they're due;
//   hourly, the things Bella is watching for (tickets going on sale, a price drop), told the first time they're there;
//   and, checked hourly in the daytime (each sent once), an offer to plan a birthday or anniversary 10 to 14 days out, one nudge on a plan
//   waiting for your answer, and "how was it?" the day after a plan you made together;
//   and in the early evening, at most once a month, a light word to one of them when the two have gone quieter than their
//   own usual, with one small thing to do about it (../_shared/quiet.ts says when, to whom, and when she must not);
//   and the standing date (../_shared/dates.ts): the next evening planned about four days ahead, a word to each of them,
//   a word on the day, and how it was the morning after.
//   and once a day, at a moment nobody knows, on both phones at once: "Now." (../_shared/kisscall.ts), a notification only;
//   and at eight in the evening, that the other one's drawing is waiting (../_shared/drawtell.ts): the same.
//   At eight in the morning, for two who've been playing, that there's a new word (../_shared/wordtell.ts): the same.
//   At nine, that a letter one of them wrote for today opens (../_shared/lettertell.ts): once.
// It also drops what Other Half, Plot Twist, Draw me and Don't say it have kept long enough (../_shared/halves.ts, asks.ts, draws.ts, words.ts), every hour.
// Everything lands in the Belluh tab and on Home, as a notification, and by text if they connected a phone or Telegram.
//
// Deploy with: supabase functions deploy belluh-nudges --no-verify-jwt
// Called by pg_cron with the x-cron-secret header (see docs/belluh-agent.md).
// Testing: ?force=daily&user=<uuid> ignores the time of day; ?force=dates does the standing dates only, ?force=halves
// only drops what Other Half kept long enough, ?force=errands only does what's due of the errands.

import { readyForFollowUp, followUpText } from '../_shared/bookings.ts';
import { cleanReply } from '../_shared/agent.ts';
import { jsonAnswer } from '../_shared/gemini.ts';
import { localDateParts, type StoredOccasion } from '../_shared/occasions.ts';
import { sameSecret } from '../_shared/secret.ts';
import { db, loadCtx, buildSystem, addMessage, type Ctx } from '../_shared/agentdb.ts';
import { notify } from '../_shared/notify.ts';
import { localized } from '../_shared/localize.ts';
// In the reader's own language: what Bella writes here is English until it's rewritten for them
const say = (userId: string, text: string) => localized(db, userId, text);
import { countryOf } from '../_shared/region.ts';
import { searchShopify } from '../_shared/shopify.ts';
import { parseTicketmaster, eventFound, priceFound, ticketmasterUrl, foundText, type Watch } from '../_shared/watches.ts';
import { planChoices, logActivity, askIfDone, checkOpenOrders } from '../_shared/agentcore.ts';
import { proactivityOf, offerWindow, type Proactivity } from '../_shared/activity.ts';
import { quietSpell, maySayQuiet, myTurn, quietHour, quietInstruction, quietLine, quietAsk, type Sign, type PastWord } from '../_shared/quiet.ts';
import { eitherMayBeUnsafe } from '../_shared/unsafe.ts';
import { dateRounds, datePlanIds, renewalRounds, rhythmOf } from '../_shared/datesdb.ts';
import { sweepHalves } from '../_shared/halves.ts';
import { sweepAsks } from '../_shared/asks.ts';
import { sweepDraws } from '../_shared/draws.ts';
import { sweepWords } from '../_shared/words.ts';
import { newWords } from '../_shared/wordtell.ts';
import { emptyFrames } from '../_shared/drawtell.ts';
import { answered, linesOpen, openToday } from '../_shared/lettertell.ts';
import { callThem } from '../_shared/kisscall.ts';
import { runErrands, sweepWorks } from '../_shared/errandsdb.ts';
import {
  occasionToOffer, offerFallback, offerAsk, plansToNudge, plansJustHappened, daytime, type NudgePlan, type OfferOccasion,
} from '../_shared/nudges.ts';

async function posted(userId: string, kind: string, key: string) {
  const { count } = await db.from('agent_messages').select('id', { count: 'exact', head: true })
    .eq('user_id', userId).eq('meta->>kind', kind).eq('meta->>week', key);
  return (count ?? 0) > 0;
}

/** Reminders that are due, each sent once even if two runs overlap. */
async function dueReminders(onlyUser: string | null): Promise<number> {
  let q = db.from('personal_reminders').select('id, user_id, body, due_at').eq('status', 'scheduled')
    .lte('due_at', new Date().toISOString()).order('due_at').limit(200);
  if (onlyUser) q = q.eq('user_id', onlyUser);
  const { data } = await q;
  let sent = 0;
  for (const r of data ?? []) {
    const { data: claimed } = await db.from('personal_reminders').update({ status: 'sending' }).eq('id', r.id).eq('status', 'scheduled').select('id');
    if (!claimed?.length) continue;
    const body = await say(r.user_id, `Reminder: ${r.body}`);
    await addMessage(r.user_id, 'belluh', body, { kind: 'remind', week: r.id, reminder_id: r.id });
    await notify(r.user_id, body, { title: 'Belluh reminder', push: r.body, tag: `remind-${r.id}` });
    await db.from('personal_reminders').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', r.id);
    await logActivity(r.user_id, 'sent_reminder', r.body);
    sent++;
  }
  return sent;
}

/**
 * Things Bella is watching for (tickets going on sale, a price dropping), checked once an hour, oldest check first.
 * The first time one is there, Bella tells them and stops watching it. Ticketmaster allows 5 calls a second.
 */
async function checkWatches(onlyUser: string | null): Promise<{ checked: number; found: number }> {
  const today = new Date().toISOString().slice(0, 10);
  await db.from('watches').update({ status: 'expired' }).eq('status', 'watching').lt('until_on', today);
  let q = db.from('watches').select('id, user_id, kind, what, place, max_cents, until_on').eq('status', 'watching')
    .order('checked_at', { ascending: true, nullsFirst: true }).limit(150);
  if (onlyUser) q = q.eq('user_id', onlyUser);
  const { data } = await q;
  const key = Deno.env.get('TICKETMASTER_API_KEY');
  let checked = 0, found = 0;
  for (const w of (data ?? []) as (Watch & { id: string; user_id: string })[]) {
    let hit = null;
    try {
      if (w.kind === 'event') {
        if (!key) continue;
        const { data: st } = await db.from('agent_settings').select('timezone, country').eq('user_id', w.user_id).maybeSingle();
        const r = await fetch(ticketmasterUrl(w, countryOf(st?.country ?? null, st?.timezone ?? 'America/New_York'), key), { signal: AbortSignal.timeout(8000) });
        if (!r.ok) { if (r.status === 429) break; continue; }
        hit = eventFound(w, parseTicketmaster(await r.json()));
        await new Promise(res => setTimeout(res, 220));
      } else {
        hit = priceFound(w, await searchShopify(w.what, w.max_cents ? w.max_cents / 100 : null, 8));
      }
    } catch (e) { console.error('watch', w.id, e); continue; }
    checked++;
    if (!hit) { await db.from('watches').update({ checked_at: new Date().toISOString() }).eq('id', w.id); continue; }
    // Claim it, so two overlapping runs can't both send it
    const { data: claimed } = await db.from('watches').update({ status: 'found', found: hit, checked_at: new Date().toISOString() }).eq('id', w.id).eq('status', 'watching').select('id');
    if (!claimed?.length) continue;
    const body = await say(w.user_id, foundText(w, hit));
    await addMessage(w.user_id, 'belluh', body, { kind: 'watch_found', week: w.id, watch_id: w.id, links: [{ label: hit.title.slice(0, 80), url: hit.url }] });
    await logActivity(w.user_id, 'watch_found', hit.title);
    await notify(w.user_id, `${body}\n${hit.url}`, { title: 'Bella', push: body, tag: `watch-${w.id}` });
    found++;
  }
  return { checked, found };
}

async function plansFor(ctx: Ctx): Promise<NudgePlan[]> {
  const { data } = await db.from('plans').select('id, created_by, partner_id, title, status, options, chosen_option, created_at')
    .or(`created_by.eq.${ctx.userId},partner_id.eq.${ctx.userId}`).order('created_at', { ascending: false }).limit(30);
  return (data ?? []) as NudgePlan[];
}

/** Offer to plan a birthday or anniversary, in one specific line drawn from their journal when Belluh has one. */
async function offer(ctx: Ctx, plans: NudgePlan[], today: ReturnType<typeof localDateParts>, level: Proactivity): Promise<boolean> {
  const { data: occ } = await db.from('occasions').select('id, label, kind, month, day, year, repeats_yearly, mentioned_at').eq('user_id', ctx.userId);
  const pick = occasionToOffer((occ ?? []) as OfferOccasion[], plans, today, ctx.timezone, offerWindow(level));
  if (!pick || await posted(ctx.userId, 'offer', pick.key)) return false;
  const fallback = offerFallback(pick.occasion.label, pick.days, pick.date);
  const out = await jsonAnswer(await buildSystem(ctx),
    `${pick.occasion.label} is in ${pick.days} days. In one or two short sentences, offer to help plan it. Mention one specific thing from their journal or what you remember that would make it personal (a place, something ${ctx.partnerName ?? 'their partner'} said they love). If you know nothing specific, return an empty string. No questions about logistics. Return JSON: {"line": string}.`,
    { type: 'OBJECT', properties: { line: { type: 'STRING' } }, required: ['line'] }, [], { calm: true }).catch(() => null) as { line?: string } | null;
  const line = cleanReply(out?.line ?? '');
  const body = await say(ctx.userId, line.length >= 20 ? line : fallback);
  const msg = await addMessage(ctx.userId, 'belluh', body, {
    kind: 'offer', week: pick.key, status: 'open', occasion_id: pick.occasion.id, ask: offerAsk(pick.occasion.label, pick.date),
    actions: ['Help me plan it', 'Not now'],
  });
  if (msg) { await notify(ctx.userId, `${body}\n\n${await say(ctx.userId, 'Reply PLAN IT or NOT NOW.')}`, { push: body, tag: 'offer' }); await logActivity(ctx.userId, 'offered_plan', pick.occasion.label); }
  return !!msg;
}

type Said = { user_id: string; created_at: string; meta: { kind?: string; status?: string; week?: string } | null };
const word = (m: Said): PastWord => ({ at: m.created_at, status: m.meta?.status });

/** "It's been quieter here than usual for the two of you", to one of them, with one small thing to do about it. */
async function quiet(ctx: Ctx, plans: NudgePlan[], today: string, timezone: string, level: Proactivity): Promise<boolean> {
  const me = ctx.userId, them = ctx.partnerId;
  if (!them || !ctx.partnerName) return false;
  const ours = plans.filter(p => p.created_by === them || p.partner_id === them);
  const coming = (p: NudgePlan) => p.status !== 'declined' && p.status !== 'cancelled' && p.options.some(o => Date.parse(o.starts_at) > Date.now() && (p.status !== 'confirmed' || o.id === p.chosen_option));
  if (ours.some(coming)) return false; // something is already ahead of them, or waiting for a yes
  const standing = await rhythmOf(ctx);
  if (standing && !standing.paused_at) return false; // she's already planning their evenings
  const [{ data: days, error }, { data: conn }] = await Promise.all([
    db.rpc('couple_days', { p_a: me, p_b: them, p_tz: timezone }),
    db.from('partner_connections').select('created_at').eq('status', 'connected')
      .or(`and(user_id.eq.${me},partner_id.eq.${them}),and(user_id.eq.${them},partner_id.eq.${me})`).order('created_at').limit(1).maybeSingle(),
  ]);
  if (error) return false;
  const signs: Sign[] = (days ?? []).map((d: { day: string; by_user: string }) => ({ day: d.day, by: d.by_user }));
  const spell = quietSpell(signs, { people: [me, them], today, together: conn?.created_at ?? null, weeks: level === 'more' ? 1 : 2 });
  if (!spell) return false;

  const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const [{ data: before }, { data: lately }, { data: theirs }] = await Promise.all([
    db.from('agent_messages').select('user_id, created_at, meta').in('user_id', [me, them]).eq('meta->>why', 'quiet').order('created_at', { ascending: false }).limit(8),
    db.from('agent_messages').select('user_id, created_at, meta').eq('user_id', me).eq('role', 'belluh').not('meta->>week', 'is', null).gte('created_at', ago(3)).limit(20),
    db.from('agent_settings').select('reminders_enabled, proactivity').eq('user_id', them).maybeSingle(),
  ]);
  // One thing at a time: she already wrote today, or an offer of hers is still waiting for an answer
  if (((lately ?? []) as Said[]).some(m => m.created_at > ago(0.5) || (m.meta?.kind === 'offer' && m.meta.status === 'open'))) return false;
  const past = (before ?? []) as Said[];
  if (!maySayQuiet(past.filter(m => m.user_id === me).map(word))) return false;
  const theirLast = past.find(m => m.user_id === them);
  if (!myTurn({
    iPlannedLast: ours[0]?.created_by === me, partnerAsked: theirLast ? word(theirLast) : null,
    partnerReachable: !!theirs && theirs.reminders_enabled !== false && proactivityOf(theirs.proactivity) !== 'quiet',
  })) return false;
  if (await eitherMayBeUnsafe([me, them])) return false;

  const apart = !!ctx.partnerCountry && ctx.partnerCountry !== ctx.country;
  const out = await jsonAnswer(await buildSystem(ctx), quietInstruction(ctx.myName, ctx.partnerName, apart),
    { type: 'OBJECT', properties: { line: { type: 'STRING' } }, required: ['line'] }, [], { calm: true }).catch(() => null) as { line?: string } | null;
  const body = await say(me, quietLine(cleanReply(out?.line ?? ''), ctx.partnerName, apart));
  // An offer like any other: the same two buttons in the app, the same PLAN IT or NOT NOW by text
  const msg = await addMessage(me, 'belluh', body, {
    kind: 'offer', why: 'quiet', week: `quiet:${spell.since}`, status: 'open', ask: quietAsk(ctx.partnerName, apart), actions: ['Help me plan it', 'Not now'],
  });
  if (msg) { await notify(me, `${body}\n\n${await say(me, 'Reply PLAN IT or NOT NOW.')}`, { title: 'Bella', push: body, tag: 'offer' }); await logActivity(me, 'offered_plan', null); }
  return !!msg;
}

async function nudgePlans(ctx: Ctx, plans: NudgePlan[]): Promise<number> {
  let n = 0;
  for (const p of plansToNudge(plans, ctx.userId)) {
    if (await posted(ctx.userId, 'plan_nudge', p.id)) continue;
    const { data: from } = await db.from('profiles').select('full_name').eq('id', p.created_by).maybeSingle();
    const name = (from?.full_name ?? '').trim().split(/\s+/)[0] || ctx.partnerName || 'Your partner';
    const raw = `${name} is still waiting on a time for "${p.title}".`;
    const body = await say(ctx.userId, raw);
    const msg = await addMessage(ctx.userId, 'belluh', body, { kind: 'plan_nudge', week: p.id, plan_id: p.id });
    if (msg) {
      n++;
      await logActivity(ctx.userId, 'nudged_plan', p.title);
      await notify(ctx.userId, await say(ctx.userId, `${raw} Pick one:\n${planChoices(p.options, ctx.timezone)}\n\nReply ${p.options.map((_, i) => i + 1).join(', ')}, or NONE.`), { push: body, tag: 'plan' });
    }
  }
  return n;
}

/** After something they booked through Belluh: "How was it?", so the moment lands in the journal. */
async function afterBookings(ctx: Ctx): Promise<number> {
  let n = 0;
  const since = new Date(Date.now() - 10 * 86_400_000).toISOString();
  const { data } = await db.from('bookings').select('id, user_id, kind, title, starts_at, ends_at, all_day, surprise').eq('status', 'booked').is('night_id', null)
    .gte('starts_at', since).or(`user_id.eq.${ctx.userId},and(partner_id.eq.${ctx.userId},surprise.eq.false)`);
  for (const b of data ?? []) {
    if (!readyForFollowUp(b)) continue;
    if (await posted(ctx.userId, 'after_plan', b.id)) continue;
    const body = await say(ctx.userId, followUpText(b, b.user_id === ctx.userId ? ctx.partnerName : null));
    const msg = await addMessage(ctx.userId, 'belluh', body, { kind: 'after_plan', week: b.id, booking_id: b.id, prompt: `How was ${b.title}?` });
    if (msg) { n++; await logActivity(ctx.userId, 'asked_how_it_went', b.title); await notify(ctx.userId, body, { push: body, tag: 'after-plan' }); }
  }
  return n;
}

async function afterPlans(ctx: Ctx, plans: NudgePlan[]): Promise<number> {
  let n = 0;
  const happened = plansJustHappened(plans, ctx.userId), standing = await datePlanIds(happened.map(p => p.id));
  for (const p of happened) {
    if (standing.has(p.id)) continue; // a standing date asks in its own way (datesdb.ts)
    if (await posted(ctx.userId, 'after_plan', p.id)) continue;
    const body = await say(ctx.userId, `How was "${p.title}"? Tell me a line or two while it's fresh and I'll keep it in your journal.`);
    const msg = await addMessage(ctx.userId, 'belluh', body, { kind: 'after_plan', week: p.id, plan_id: p.id, prompt: `How was ${p.title}?` });
    if (msg) { n++; await logActivity(ctx.userId, 'asked_how_it_went', p.title); await notify(ctx.userId, body, { push: body, tag: 'after-plan' }); }
  }
  return n;
}

Deno.serve(async (req) => {
  if (!(await sameSecret(req.headers.get('x-cron-secret'), Deno.env.get('CRON_SECRET')))) return new Response('Forbidden', { status: 403 });
  const url = new URL(req.url);
  const force = url.searchParams.get('force');
  const onlyUser = url.searchParams.get('user');

  // Thinking takes its time, and nothing else waits for it
  const errands = !force || force === 'errands' ? runErrands(onlyUser).catch(e => { console.error('errands', String((e as Error)?.message ?? e).slice(0, 160)); return {}; }) : null;
  if (errands) (globalThis as any).EdgeRuntime?.waitUntil?.(errands);
  if (force === 'errands') return Response.json({ people: 0, ...(await errands) });

  const results: Record<string, number> = { reminders_sent: await dueReminders(onlyUser) };

  // Once a day both phones say so, at a moment nobody knows
  if (!onlyUser && (!force || force === 'kiss')) { try { results.called = await callThem(force === 'kiss' ? url.searchParams.get('at') ?? undefined : undefined); } catch (e) { console.error('kiss', String((e as Error)?.message ?? e).slice(0, 160)); } }
  if (force === 'kiss') return Response.json({ people: 0, ...results });

  let q = db.from('agent_settings').select('user_id, timezone, reminders_enabled, proactivity, lang');
  if (onlyUser) q = q.eq('user_id', onlyUser);
  const { data: people, error } = await q;
  if (error) return new Response(error.message, { status: 500 });
  const now = new Date();
  // The daily checks run once an hour (the job itself runs every 5 minutes for reminders)
  if (force !== 'daily' && force !== 'dates' && force !== 'halves' && now.getUTCMinutes() >= 5) return Response.json({ people: 0, ...results });
  // Other Half keeps a sealed half and a vote for a week and no longer
  if (!onlyUser) { try { const s = await sweepHalves(db); results.halves_dropped = s.packets; results.votes_dropped = s.votes; } catch (e) { console.error('halves', e); } }
  if (!onlyUser) { try { results.draws_dropped = await sweepDraws(db); } catch (e) { console.error('sweep draws', String((e as Error)?.message ?? e).slice(0, 160)); } }
  if (!onlyUser) { try { results.tables_dropped = await sweepWords(db); } catch (e) { console.error('sweep words', String((e as Error)?.message ?? e).slice(0, 160)); } }
  if (!onlyUser) { try { results.asks_dropped = await sweepAsks(db); } catch (e) { console.error('sweep asks', String((e as Error)?.message ?? e).slice(0, 160)); } }
  if (!onlyUser) { try { results.works_dropped = await sweepWorks(); } catch (e) { console.error('sweep works', String((e as Error)?.message ?? e).slice(0, 160)); } }
  // Someone who came in with a tap, left nothing and never came back
  if (!onlyUser) { const { data } = await db.rpc('sweep_guests'); results.guests_dropped = Number(data ?? 0); }
  if (force === 'halves') return Response.json({ people: 0, ...results });
  { const w = await checkWatches(onlyUser); results.watches_checked = w.checked; results.watches_found = w.found; }
  // The standing dates, couple by couple
  try { Object.assign(results, await dateRounds(onlyUser, force === 'daily' || force === 'dates')); } catch (e) { console.error('dates', e); }
  try { results.renewals_told = await renewalRounds(onlyUser, force === 'dates'); } catch (e) { console.error('renewals', e); }
  if (force === 'dates') return Response.json({ people: 0, ...results });
  // Orders Bella opened a checkout for: the shop's word that they're placed, if its webhook hasn't come
  try { results.orders_confirmed = await checkOpenOrders(onlyUser); } catch (e) { console.error('order check', e); }
  // Today's word is out, at eight in the morning (docs/dont-say-it.md)
  try { results.words_told = await newWords((people ?? []) as any, force === 'daily'); } catch (e) { console.error('words', e); }
  // A letter whose day it is, at nine in the morning (docs/day.md)
  try { results.letters_told = await openToday((people ?? []) as any, force === 'daily'); } catch (e) { console.error('letters', e); }
  // And a line out of their book
  try { results.lines_told = await linesOpen((people ?? []) as any, force === 'daily'); } catch (e) { console.error('lines', e); }
  // Somebody who told us what they'd miss has been written back to
  try { results.talks_told = await answered((people ?? []) as any, force === 'daily'); } catch (e) { console.error('talks', e); }
  // A frame that's still empty at eight in the evening (docs/draw-me.md)
  try { results.frames_told = await emptyFrames((people ?? []) as any, force === 'daily'); } catch (e) { console.error('frames', e); }
  for (const p of people ?? []) {
    // Quiet: only what they asked for (reminders and watches, above); nothing Bella thinks of herself
    const level = proactivityOf((p as any).proactivity);
    if (p.reminders_enabled === false || level === 'quiet') continue;
    let local, zone = p.timezone;
    try { local = localDateParts(now, zone); } catch { zone = 'America/New_York'; local = localDateParts(now, zone); }
    if (force !== 'daily' && !daytime(local.hour)) continue;
    try {
      const ctx = await loadCtx(p.user_id, p.timezone);
      const plans = await plansFor(ctx);
      const offered = await offer(ctx, plans, local, level);
      if (offered) results.offers = (results.offers ?? 0) + 1;
      else if ((force === 'daily' || quietHour(local.hour)) && await quiet(ctx, plans, new Date(Date.UTC(local.y, local.m - 1, local.d)).toISOString().slice(0, 10), zone, level)) results.quiet = (results.quiet ?? 0) + 1;
      results.plan_nudges = (results.plan_nudges ?? 0) + await nudgePlans(ctx, plans);
      results.after_plans = (results.after_plans ?? 0) + await afterPlans(ctx, plans);
      results.after_bookings = (results.after_bookings ?? 0) + await afterBookings(ctx);
      results.asked_if_done = (results.asked_if_done ?? 0) + await askIfDone(ctx);
    } catch (e) {
      console.error('belluh-nudges', p.user_id, e);
      results.error = (results.error ?? 0) + 1;
    }
  }
  return Response.json({ people: people?.length ?? 0, ...results });
});
