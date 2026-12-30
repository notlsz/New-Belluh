import { signedIn, supabase, supabaseUrl } from '../lib/supabaseClient';
import { supabaseKey } from '../lib/supabaseUrl';
import type { PlanOption } from '../../supabase/functions/_shared/plans';
import type { DayAhead, Idea } from '../../supabase/functions/_shared/ideas';
import type { Goal } from '../../supabase/functions/_shared/goals';

export type { Idea };
import type { DeviceStep } from '../lib/memory/devicechat';
export interface ChatExtras { screenshot?: { intent: string; subject: string; text: string } | null; gaps?: string | null; device?: Record<string, unknown> | null }
export type CoupleGoal = Goal & { id: string; created_by: string; partner_id: string | null; status: 'active' | 'done' | 'stopped' };
export interface BellaActivity { id: string; action: string; detail: string | null; ok: boolean; channel: string | null; created_at: string; /** She can still take it back */ can_undo?: boolean; undone?: boolean }
export interface BellaPlanned { kind: 'reminder' | 'watch' | 'plan' | 'errand'; id: string; detail: string; at: string | null; /** What she does again and again, and what depends on something */ every?: string | null; iffy?: boolean }
/** What she's doing, told while she does it */
export interface BellaStep { name: string; detail: string | null; state: 'start' | 'done' | 'failed' }
/** One part of a day she's laid out (supabase/functions/_shared/moretools.ts) */
export interface DayPart { at: string; day: string; what: string; place: string | null; why: string | null; emoji: string; map: string | null; /** Minutes on foot from the part before */ walk?: number }
export interface DayCard { title: string; day: string; parts: DayPart[] }
export type Proactivity = 'quiet' | 'normal' | 'more';
export interface BellaWatch { id: string; kind: 'event' | 'price'; what: string; until_on: string; status: 'watching' | 'found'; found: { title: string; url: string; price: string | null } | null }

export interface UsMessage { id: string; author: string | null; role: 'user' | 'belluh' | 'plan'; body: string; meta: any; created_at: string }

export type AgentRole = 'user' | 'belluh' | 'partner_note' | 'note_draft' | 'plan';

export interface Plan {
  id: string; created_by: string; partner_id: string; title: string; details: string | null;
  options: PlanOption[]; status: 'proposed' | 'confirmed' | 'declined' | 'cancelled';
  chosen_option: string | null; partner_note: string | null; created_at: string;
  /** The day part by part, when Bella laid it out */
  parts?: DayPart[];
}

export interface AgentMessage {
  id: string;
  role: AgentRole;
  body: string;
  meta: Record<string, any>;
  created_at: string;
}

export type CheckinStatus = 'done' | 'not_yet' | 'skipped';

/** This week's one thing to try together, and where each of you is with it. */
export interface WeekView {
  id: string;
  action: string;
  why: string | null;
  week_start: string;
  mine: CheckinStatus | null;
  partner: CheckinStatus | null;
  partner_name: string | null;
}

/** The Sunday that starts this week, in the person's own time zone. */
export function localWeekStart(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const SEEN_KEY = 'belluh_seen_at';
const DISMISSED_KEY = 'belluh_dismissed';

const tz = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'America/New_York'; }
};

/** Calls the belluh-agent edge function. Returns null when it isn't deployed or fails, so callers can fall back. */
async function call<T>(body: Record<string, unknown>): Promise<T | null> {
  try {
    const { data, error } = await supabase.functions.invoke('belluh-agent', { body: { ...body, timezone: tz() } });
    if (error || !data || (data as any).error) return null;
    return data as T;
  } catch {
    return null;
  }
}

/**
 * The same, answered a line at a time while she works: each step as it begins and ends, and then the answer. She finishes what she began even if
 * the line breaks (a tunnel, a phone put away), so then her answer is looked for in the thread instead of being called lost.
 */
async function callLive<T extends { messages: AgentMessage[] }>(body: Record<string, unknown>, onStep: (s: BellaStep) => void): Promise<T | null> {
  const began = Date.now() - 2000; let heard = false;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const res = await fetch(`${supabaseUrl}/functions/v1/belluh-agent`, {
      method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, apikey: supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, live: true, timezone: tz() }),
    });
    if (!res.ok) return null;
    let done: T | null = null, failed = false;
    const read = (line: string) => {
      if (!line.trim()) return;
      let o: any; try { o = JSON.parse(line); } catch { return; }
      heard = true;
      if (o.step) onStep(o.step); else if (o.done) done = o.done; else if (o.messages) done = o; else if (o.error) failed = true;
    };
    if (res.body?.getReader) {
      const from = res.body.getReader(), text = new TextDecoder(); let rest = '';
      for (;;) { const { value, done: end } = await from.read(); rest += text.decode(value ?? new Uint8Array(), { stream: !end }); const lines = rest.split('\n'); rest = lines.pop() ?? ''; lines.forEach(read); if (end) { read(rest); break; } }
    } else (await res.text()).split('\n').forEach(read);
    if (done || failed) return done;
  } catch { /* the line broke: she may still be at it */ }
  return heard ? afterwards<T>(began) : null;
}
async function afterwards<T>(since: number): Promise<T | null> {
  for (let i = 0; i < 24; i++) {
    await new Promise(r => setTimeout(r, i < 4 ? 2500 : 5000));
    const h = await call<{ messages: AgentMessage[] }>({ action: 'history' }), got = (h?.messages ?? []).filter(m => Date.parse(m.created_at) >= since);
    if (got.some(m => m.role === 'belluh')) return { messages: got } as T;
  }
  return null;
}

export const belluhAgent = {
  history: () => call<{ messages: AgentMessage[]; partner_name: string | null; week: WeekView | null }>({ action: 'history' }),
  usHistory: () => call<{ messages: UsMessage[]; partner_name: string | null; partner_id?: string }>({ action: 'us_history' }),
  usSend: (message: string, askBelluh = true) => call<{ messages: UsMessage[] }>({ action: 'us_send', message, ask_belluh: askBelluh }),
  planRespond: (planId: string, optionId: string | null, note = '') => call<{ plan: Plan; messages: AgentMessage[] }>({ action: 'plan_respond', plan_id: planId, option_id: optionId, note }),
  planCancel: (planId: string) => call<{ plan: Plan }>({ action: 'plan_cancel', plan_id: planId }),
  checkin: (actionId: string, status: CheckinStatus) => call<{ messages: AgentMessage[]; week: WeekView | null }>({ action: 'checkin', action_id: actionId, status }),
  /**
   * extras, from the app only and each after the person's yes: a screenshot turned into a plan (its words, never the
   * image), what happened since the last date, and device (look_in_photos: { on: true }, or { ticket, rounds } to go on)
   */
  chat: (message: string, mode: 'chat' | 'mediate' = 'chat', photo: string | null = null, memory: { question: string; answer: string } | null = null, extras: ChatExtras = {}, onStep?: (s: BellaStep) => void) => {
    const body = { action: 'chat', message, mode, ...(photo ? { photo } : {}), ...(memory ? { memory } : {}),
      ...(extras.screenshot ? { screenshot: extras.screenshot } : {}), ...(extras.gaps ? { gaps: extras.gaps } : {}), ...(extras.device ? { device: extras.device } : {}) };
    return onStep ? callLive<{ messages: AgentMessage[]; device?: DeviceStep }>(body, onStep) : call<{ messages: AgentMessage[]; device?: DeviceStep }>(body);
  },
  /** Take back something she did (within a day, once). `go`: what changes on the screen with it, a color say */
  undo: (id: string) => call<{ ok: boolean; go?: { color?: string } }>({ action: 'undo', id }),
  /** "Ask Dan", under a day she laid out: it goes to the other one's phone, part by part */
  proposeDay: (messageId: string) => call<{ messages: AgentMessage[]; asked: boolean }>({ action: 'propose_day', message_id: messageId }),
  errandStop: (errandId: string) => call<{ ok: boolean }>({ action: 'errand_stop', errand_id: errandId }),
  /** Both have swiped: the other one's phone hears it, once, and here's how it's said */
  settleGo: (id: string) => call<{ sent: boolean }>({ action: 'settle_go', id }),
  settled: (id: string) => call<{ told: boolean; line: string | null }>({ action: 'settled', id }),
  calendarIn: () => call<{ calendar: { host: string; ok: boolean } | null }>({ action: 'calendar_in' }),
  /** Reads their own calendar for when they're taken. Says what was wrong with the link when it can't. */
  async calendarLink(url: string): Promise<{ host?: string; error?: string }> {
    const { data, error } = await supabase.functions.invoke('belluh-agent', { body: { action: 'calendar_link', url, timezone: tz() } });
    if (!error) return data ?? {};
    try { return await (error as any).context.json(); } catch { return { error: 'calendar' }; }
  },
  calendarUnlink: () => call<{ calendar: null }>({ action: 'calendar_unlink' }),
  /** Today's drawing hangs, or theirs was bought: the other one's phone is told, once (docs/draw-me.md) */
  drew: (day: string, what: 'drew' | 'bought' = 'drew') => call<{ told: boolean }>({ action: 'drew', day, what }),
  /** This one's thumb is there, on another phone (docs/afar.md): the other one's phone says so, unless it's the middle of the night there */
  farCall: () => call<{ told: boolean; asleep?: string }>({ action: 'far_call' }),
  /** Don't say it: the other one's phone hears that they were caught (which one), or that this one has looked at today's word. Never the word. */
  word: (what: 'caught' | 'looked', id: string) => call<{ told: boolean }>({ action: 'word', what, id }),
  react: (entryId: string) => call<{ message: AgentMessage | null }>({ action: 'react', entry_id: entryId }),
  sendNote: (draftId: string, text?: string) => call<{ ok: boolean }>({ action: 'send_note', draft_id: draftId, text }),
  discardNote: (draftId: string) => call<{ ok: boolean }>({ action: 'discard_note', draft_id: draftId }),
  /** Yes or not now to something Belluh offered on its own (a birthday coming up, say). Yes runs it like a request. */
  bookingDone: (bookingId: string, done: boolean) => call<{ booking: any; message: AgentMessage | null }>({ action: 'booking', booking_id: bookingId, done }),
  /** Belluh phones the restaurant and books the table; the outcome arrives as a message in the thread. */
  /** Their answer to Bella's one "Did it go through?" for something she can't confirm herself. */
  bookingAnswer: (bookingId: string, answer: 'yes' | 'not_yet' | 'no', messageId?: string) => call<{ booking: any; message: AgentMessage | null }>({ action: 'booking_answer', booking_id: bookingId, answer, ...(messageId ? { message_id: messageId } : {}) }),
  bookingCall: (bookingId: string) => call<{ booking: any; message: AgentMessage | null; called: boolean }>({ action: 'booking_call', booking_id: bookingId }),
  ideas: () => call<{ ideas: Idea[]; /** What's coming up that isn't one of their own numbers (docs/day.md) */ days?: DayAhead[] }>({ action: 'ideas' }),
  goalLog: (goalId: string, amount: number) => call<{ goal: CoupleGoal; reached: boolean }>({ action: 'goal_log', goal_id: goalId, amount }),
  goalStep: (goalId: string, index: number, done: boolean) => call<{ goal: CoupleGoal }>({ action: 'goal_step', goal_id: goalId, index, done }),
  activity: () => call<{ done: BellaActivity[]; planned: BellaPlanned[]; proactivity: Proactivity }>({ action: 'activity' }),
  /** How often Bella reaches out on her own. Quiet also keeps her proactive messages off; reminders you asked for still come. */
  async setProactivity(level: Proactivity): Promise<boolean> {
    const user = await signedIn();
    if (!user) return false;
    const { error } = await supabase.from('agent_settings').upsert({ user_id: user.id, proactivity: level, ...(level !== 'quiet' ? { reminders_enabled: true } : {}), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    return !error;
  },
  goalStop: (goalId: string) => call<{ ok: boolean }>({ action: 'goal_stop', goal_id: goalId }),
  watchStop: (watchId: string) => call<{ ok: boolean }>({ action: 'watch_stop', watch_id: watchId }),
  /** Goals the two of them share (both see them), newest first. */
  async goals(): Promise<CoupleGoal[]> {
    const { data } = await supabase.from('couple_goals').select('*').in('status', ['active', 'done']).order('created_at', { ascending: false }).limit(20);
    return (data ?? []) as CoupleGoal[];
  },
  /** What Bella is watching for you, and what she found. */
  async watches(): Promise<BellaWatch[]> {
    const { data } = await supabase.from('watches').select('id, kind, what, until_on, status, found').in('status', ['watching', 'found']).order('created_at', { ascending: false }).limit(20);
    return (data ?? []) as BellaWatch[];
  },
  offerRespond: (messageId: string, accept: boolean) => call<{ messages: AgentMessage[]; status: string }>({ action: 'offer_respond', message_id: messageId, accept }),

  async memories(): Promise<{ id: string; fact: string }[]> {
    const { data, error } = await supabase.from('agent_memories').select('id, fact').order('created_at', { ascending: false });
    return error ? [] : (data ?? []);
  },
  async forget(id: string): Promise<boolean> {
    const { error } = await supabase.from('agent_memories').delete().eq('id', id);
    return !error;
  },
  async unreadNotes(): Promise<number> {
    const user = await signedIn();
    if (!user) return 0;
    const { count, error } = await supabase.from('partner_notes').select('id', { count: 'exact', head: true })
      .eq('to_user', user.id).is('read_at', null);
    return error ? 0 : (count ?? 0);
  },
  /** This week's shared action, read directly (row-level security limits it to the couple). */
  async thisWeek(myId: string, partnerName: string | null): Promise<WeekView | null> {
    const { data: a, error } = await supabase.from('weekly_actions').select('id, action, why, week_start, user_a, user_b')
      .eq('week_start', localWeekStart()).or(`user_a.eq.${myId},user_b.eq.${myId}`)
      .order('user_b', { ascending: true, nullsFirst: false }).limit(1).maybeSingle();
    if (error || !a) return null;
    const { data: cs } = await supabase.from('weekly_checkins').select('user_id, status').eq('action_id', a.id);
    const partnerId = a.user_a === myId ? a.user_b : a.user_a;
    const status = (id: string | null) => (id ? (cs ?? []).find(c => c.user_id === id)?.status ?? null : null) as CheckinStatus | null;
    return { id: a.id, action: a.action, why: a.why, week_start: a.week_start, mine: status(myId), partner: status(partnerId), partner_name: partnerId ? partnerName : null };
  },
  async myId(): Promise<string | null> {
    const user = await signedIn();
    return user?.id ?? null;
  },
  async plan(id: string): Promise<Plan | null> {
    const { data, error } = await supabase.from('plans').select('*').eq('id', id).maybeSingle();
    return error ? null : (data as Plan | null);
  },
  /** Plans waiting for you to pick a time, and confirmed plans coming up, for the top of Home. */
  async homePlans(): Promise<Plan[]> {
    const me = await this.myId();
    if (!me) return [];
    const { data, error } = await supabase.from('plans').select('*').in('status', ['proposed', 'confirmed'])
      .order('created_at', { ascending: false }).limit(10);
    if (error || !data) return [];
    const now = Date.now();
    return (data as Plan[]).filter(p => p.status === 'proposed'
      ? p.partner_id === me
      : (() => { const o = p.options.find(x => x.id === p.chosen_option); return !!o && new Date(o.starts_at).getTime() > now && new Date(o.starts_at).getTime() - now < 14 * 86400000; })());
  },
  /** Your private calendar feed (Google, Apple, Outlook). Reset revokes the old link. */
  async calendarFeed(reset = false): Promise<{ https: string; webcal: string; google: string } | null> {
    const { data, error } = await supabase.rpc('my_calendar_token', { p_reset: reset });
    if (error || !data) return null;
    const https = `${supabaseUrl}/functions/v1/belluh-calendar?token=${data}`;
    const webcal = https.replace(/^https?:/, 'webcal:');
    return { https, webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` };
  },
  /** Belluh's latest word to you, for the top of Home. `live` is false before Belluh's server is set up. */
  /** Belluh's reply to each of your entries, by entry id (shown under the entry on Home). */
  async entryReplies(): Promise<Record<string, AgentMessage>> {
    const { data, error } = await supabase.from('agent_messages').select('id, role, body, meta, created_at')
      .eq('role', 'belluh').not('meta->>entry_id', 'is', null).order('created_at', { ascending: false }).limit(60);
    if (error || !data) return {};
    const out: Record<string, AgentMessage> = {};
    for (const m of data as AgentMessage[]) if (!out[m.meta.entry_id]) out[m.meta.entry_id] = m;
    return out;
  },
  /** Hide a card from Home's stack (only on this device). */
  dismiss(id: string) {
    try {
      const seen = JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]') as string[];
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([id, ...seen].slice(0, 200)));
    } catch { /* ignore */ }
  },
  async latest(): Promise<{ live: boolean; message: AgentMessage | null; waiting: AgentMessage[] }> {
    const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
    const [last, open] = await Promise.all([
      // What she says about their date is the date card's to show, above this (src/components/dates)
      supabase.from('agent_messages').select('id, role, body, meta, created_at').eq('role', 'belluh').or('meta->>kind.is.null,meta->>kind.neq.date').order('created_at', { ascending: false }).limit(1),
      // Something Belluh is waiting on you for (an offer, a plan to pick, how last night went, a reminder) stays on Home for a few days
      supabase.from('agent_messages').select('id, role, body, meta, created_at').eq('role', 'belluh').gte('created_at', since)
        .in('meta->>kind', ['offer', 'plan_nudge', 'after_plan', 'remind', 'errand']).order('created_at', { ascending: false }).limit(12),
    ]);
    if (last.error) return { live: false, message: null, waiting: [] };
    let dismissed: string[] = [];
    try { dismissed = JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]'); } catch { /* ignore */ }
    const waiting = ((open.data ?? []) as AgentMessage[])
      .filter(m => !dismissed.includes(m.id) && (m.meta?.kind !== 'offer' || m.meta?.status === 'open')).slice(0, 3);
    const rows = (last.data ?? []) as AgentMessage[];
    return { live: true, message: waiting[0] ?? rows[0] ?? null, waiting };
  },
  /** True when Belluh has posted a weekly insight or check-in since you last opened the Belluh tab. */
  async hasNewFromBelluh(): Promise<boolean> {
    let since = '';
    try { since = localStorage.getItem(SEEN_KEY) ?? ''; } catch { /* ignore */ }
    let q = supabase.from('agent_messages').select('id', { count: 'exact', head: true })
      .or('role.eq.plan,and(role.eq.belluh,meta->>kind.in.(weekly,checkin,reminder,plan_confirmed,plan_declined,plan_cancelled,offer,remind,plan_nudge,after_plan,errand,settled))');
    if (since) q = q.gt('created_at', since);
    const { count, error } = await q;
    return !error && (count ?? 0) > 0;
  },
  /** Saves your time zone so Belluh's Sunday and Wednesday arrive at the right local time. Silent, no setup. */
  /** When they switch language, Bella's own messages switch with it (signed in only). */
  async saveLanguage(): Promise<void> {
    try { const user = await signedIn(); if (user) await this.saveTimeZone(user.id); } catch { /* signed out */ }
  },
  /** Saves their time zone and the language they read Belluh in, so what Bella sends on her own arrives in it. */
  async saveTimeZone(userId: string): Promise<void> {
    const timezone = tz();
    let lang: string | null = null;
    try { const t = document.documentElement.lang; if (/^[a-z]{2}(-[A-Z]{2})?$/.test(t)) lang = t; } catch { /* no document */ }
    const key = `${userId}:${timezone}:${lang ?? ''}`;
    try {
      if (localStorage.getItem('belluh_tz') === key) return;
    } catch { /* ignore */ }
    const { error } = await supabase.from('agent_settings').upsert({ user_id: userId, timezone, ...(lang ? { lang } : {}), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (!error) { try { localStorage.setItem('belluh_tz', key); } catch { /* ignore */ } }
  },
  markBelluhSeen() {
    try { localStorage.setItem(SEEN_KEY, new Date().toISOString()); } catch { /* ignore */ }
  },
  async markNotesRead(): Promise<void> {
    const user = await signedIn();
    if (!user) return;
    await supabase.from('partner_notes').update({ read_at: new Date().toISOString() }).eq('to_user', user.id).is('read_at', null);
  },
};
