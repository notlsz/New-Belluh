// The Belluh agent. One ongoing thread per person; remembers, saves dates, and carries approved notes between partners.
// Deploy with: supabase functions deploy belluh-agent   (JWT verification ON: only signed-in users can call it)
//
// POST body: { action: 'history' }
//            { action: 'chat', message: string, mode?: 'chat' | 'mediate', memory?: { question, answer } }   (memory: answered on the phone by Belluh Memory)
//              also, from the app only: screenshot?: { intent, subject, text } (a screenshot turned into a plan, text only),
//              gaps?: string (what happened since the last date), device?: { on: true } | { ticket, rounds } (look_in_photos:
//              the reply may carry device: { calls, parts, ticket }; the app runs the calls on the phone and sends the text back)
//            { action: 'react', entry_id: string }
//            { action: 'drew', day, what?: 'drew' | 'bought' }   today's drawing hangs, or theirs was bought: tells the other one's phone, once
//            { action: 'word', what: 'caught' | 'looked', id }   they were heard saying today's word (which slip), or this one has seen it (which day): the same
//            { action: 'send_note', draft_id: string, text?: string }
//            { action: 'discard_note', draft_id: string }
//            { action: 'checkin', action_id: string, status: 'done' | 'not_yet' | 'skipped' }
//            { action: 'offer_respond', message_id: string, accept: boolean }
//            { action: 'booking', booking_id: string, done: boolean }   ("I booked it" / "Not now")
//            { action: 'ideas' }   what Bella could take on now; { action: 'activity' } what she did and has lined up
//            { action: 'dates' }   the standing date: what's set up, the evening ahead, the ones they've had, and where they stand on Duo
//            { action: 'dates_place', place }   is it on the map? (and has what's around it ready)
//            { action: 'dates_start', every, evenings, hour, budget, place, their_place, avoid }   set it up or change it; only what's sent changes
//            { action: 'dates_answer', night_id, answer: 'in' | 'other' | 'no', hint? } / { action: 'dates_felt', night_id, felt: 'loved' | 'fine' | 'not_us' }
//            { action: 'dates_pause', paused } / { action: 'dates_booked', night_id } / { action: 'dates_call', night_id }   Bella phones the restaurant
//            { action: 'goal_step', goal_id, index, done }   tick a step of a goal's plan
//            { action: 'goal_log', goal_id, amount } / { action: 'goal_stop', goal_id } / { action: 'watch_stop', watch_id }

import { tellDrew } from '../_shared/drawtell.ts';
import { tellWord } from '../_shared/wordtell.ts';
import { notToday } from '../_shared/kisscall.ts';
import { cleanReply, REACT_INSTRUCTION } from '../_shared/agent.ts';
import { jsonAnswer } from '../_shared/gemini.ts';
import { db, loadCtx, buildSystem, addMessage, history, weekView, type Ctx } from '../_shared/agentdb.ts';
import { chat, underLimit, sendNote, planRespond, planCancel, checkin, ownPhoto, usHistory, usSend, offerRespond, bookingDone, placeCall, bookingAnswer, type Result } from '../_shared/agentcore.ts';
import { ideasFor, goalLog, goalStop, watchStop, goalStep, activityFor } from '../_shared/goalsdb.ts';
import { datesView, startDates, answerDate, feltDate, pauseDates, bookedDate, callForDate, lookAround } from '../_shared/datesdb.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const out = (r: Result) => json(r.body, r.status);

async function react(ctx: Ctx, entryId: string) {
  if (!(await underLimit(ctx.userId))) return { message: null };
  const { data: entry } = await db.from('journal_entries').select('id, user_id, content, is_shared, photo_url')
    .eq('id', entryId).maybeSingle();
  if (!entry || entry.user_id !== ctx.userId || (!entry.content?.trim() && !entry.photo_url)) return { message: null };
  const system = await buildSystem(ctx);
  const photo = await ownPhoto(ctx.userId, entry.photo_url);
  const out = await jsonAnswer(system, `${REACT_INSTRUCTION}\n\nEntry:\n${(entry.content ?? '').slice(0, 3000)}${photo ? '\n(Their photo is attached.)' : ''}`,
    { type: 'OBJECT', properties: { reply: { type: 'STRING' } }, required: ['reply'] }, photo ? [photo] : []) as { reply?: string } | null;
  const reply = cleanReply(out?.reply ?? '');
  if (reply.length < 8) return { message: null };
  return { message: await addMessage(ctx.userId, 'belluh', reply, { entry_id: entryId }) };
}

function validTimeZone(tz: unknown): string | null {
  if (typeof tz !== 'string' || tz.length > 64) return null;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return null; }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Identify the caller from their own login token
  const auth = req.headers.get('Authorization') ?? '';
  const { data: { user } } = await db.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  if (!user) return json({ error: 'Not signed in' }, 401);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const tz = validTimeZone(body.timezone) ?? 'America/New_York';
  const ctx = await loadCtx(user.id, tz);

  try {
    switch (body.action) {
      case 'history': {
        // Remember the person's time zone so the weekly loop arrives at their Sunday morning
        const [messages, week] = await Promise.all([history(user.id), weekView(ctx).catch(() => null), db.from('agent_settings').upsert({ user_id: user.id, timezone: tz, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })]);
        return json({ messages, partner_name: ctx.partnerName, week });
      }
      case 'checkin': return out(await checkin(ctx, String(body.action_id ?? ''), String(body.status ?? '')));
      case 'plan_respond': return out(await planRespond(ctx, String(body.plan_id ?? ''), body.option_id ? String(body.option_id) : null, String(body.note ?? '')));
      case 'plan_cancel': return out(await planCancel(ctx, String(body.plan_id ?? '')));
      case 'chat': if (body.mode === 'mediate') await notToday(ctx.userId, ctx.partnerId, tz).catch(() => {}); return json(await chat(ctx, String(body.message ?? ''), body.mode === 'mediate' ? 'mediate' : 'chat', 'app', typeof body.photo === 'string' ? body.photo : null, body.memory ?? null, { screenshot: body.screenshot, gaps: body.gaps, device: body.device }));
      case 'word': return json({ told: await tellWord(ctx.userId, ctx.partnerId, String(body.id ?? ''), body.what === 'looked' ? 'looked' : 'caught') });
      case 'drew': return json({ told: await tellDrew(ctx.userId, ctx.partnerId, String(body.day ?? ''), body.what === 'bought' ? 'bought' : 'drew') });
      case 'react': return json(await react(ctx, String(body.entry_id ?? '')));
      case 'offer_respond': return out(await offerRespond(ctx, String(body.message_id ?? ''), body.accept === true));
      case 'booking': return out(await bookingDone(ctx, String(body.booking_id ?? ''), body.done !== false));
      case 'booking_call': return out(await placeCall(ctx, String(body.booking_id ?? '')));
      case 'booking_answer': return out(await bookingAnswer(ctx, String(body.booking_id ?? ''), String(body.answer ?? ''), typeof body.message_id === 'string' ? body.message_id : null));
      case 'us_history': return out(await usHistory(ctx));
      case 'us_send': return out(await usSend(ctx, String(body.message ?? ''), body.ask_belluh !== false));
      case 'dates': return json({ dates: await datesView(ctx) });
      case 'dates_place': return out(await lookAround(ctx, String(body.place ?? '')));
      case 'dates_start': return (await underLimit(user.id)) ? out(await startDates(ctx, body)) : json({ error: 'limit' }, 429);
      case 'dates_answer': return body.answer !== 'other' || (await underLimit(user.id)) ? out(await answerDate(ctx, String(body.night_id ?? ''), String(body.answer ?? ''), typeof body.hint === 'string' ? body.hint.slice(0, 120) : null)) : json({ error: 'limit' }, 429);
      case 'dates_felt': return out(await feltDate(ctx, String(body.night_id ?? ''), String(body.felt ?? '')));
      case 'dates_pause': return out(await pauseDates(ctx, body.paused !== false));
      case 'dates_booked': return out(await bookedDate(ctx, String(body.night_id ?? '')));
      case 'dates_call': {
        const booking = await callForDate(ctx, String(body.night_id ?? ''));
        const said = booking ? (await placeCall(ctx, booking)).body?.message?.body ?? null : null;
        return json({ dates: await datesView(ctx), said });
      }
      case 'ideas': return json(await ideasFor(ctx));
      case 'activity': return json(await activityFor(ctx));
      case 'goal_step': return out(await goalStep(ctx, String(body.goal_id ?? ''), Number(body.index), body.done !== false));
      case 'goal_log': return out(await goalLog(ctx, String(body.goal_id ?? ''), Number(body.amount)));
      case 'goal_stop': return out(await goalStop(ctx, String(body.goal_id ?? '')));
      case 'watch_stop': return out(await watchStop(ctx, String(body.watch_id ?? '')));
      case 'send_note': return out(await sendNote(ctx, String(body.draft_id ?? ''), typeof body.text === 'string' ? body.text : undefined));
      case 'discard_note': {
        const { data: d } = await db.from('agent_messages').select('user_id, role, meta').eq('id', String(body.draft_id ?? '')).maybeSingle();
        if (!d || d.user_id !== user.id || d.role !== 'note_draft') return json({ error: 'Draft not found' }, 404);
        await db.from('agent_messages').update({ meta: { ...(d.meta as object), status: 'discarded' } }).eq('id', String(body.draft_id));
        return json({ ok: true });
      }
      default: return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    console.error('belluh-agent error', e);
    return json({ error: 'Something went wrong' }, 500);
  }
});
