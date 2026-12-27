// What Bella does later or again and again (errands.ts), when its time has come. belluh-nudges calls this every five minutes. A plain
// reminder is sent as it is. Anything else is thought about, on the person's own hourly limit, and may end in nothing to say. When the
// model can't be reached it's tried again ten minutes later, three times, and then she says plainly that she couldn't look into it.

import { addMessage, db, loadCtx } from './agentdb.ts';
import { errandTurn, logActivity, underLimit } from './agentcore.ts';
import { errandAsk, nextRun, type Repeat } from './errands.ts';
import { localized } from './localize.ts';
import { notify } from './notify.ts';

interface Row { id: string; user_id: string; title: string; say: string | null; todo: string | null; only_if: string | null; next_at: string; first_day: string; every: Repeat | null; clock: string; tz: string; until_on: string | null; runs: number; tries: number; last_said: string | null }
const COLS = 'id, user_id, title, say, todo, only_if, next_at, first_day, every, clock, tz, until_on, runs, tries, last_said';
const TRIES = 3, AT_ONCE = 3;

/** Done for this time: when it comes next, or that it's over */
async function onTo(e: Row, said: string | null) {
  const next = nextRun({ next_at: e.next_at, every: e.every, clock: e.clock, until_on: e.until_on, anchor: e.first_day }, e.tz), now = new Date().toISOString();
  await db.from('errands').update({ status: next ? 'waiting' : 'done', ...(next ? { next_at: next } : {}), runs: e.runs + 1, tries: 0, last_at: now, ...(said ? { last_said: said.slice(0, 600) } : {}), updated_at: now }).eq('id', e.id).eq('status', 'working');
}
async function tell(e: Row, body: string) {
  await notify(e.user_id, body, { title: 'Bella', push: body, tag: `errand-${e.id}` });
  await logActivity(e.user_id, 'did_errand', e.title);
}

async function run(e: Row): Promise<'said' | 'quiet' | 'later'> {
  if (e.say && !e.todo) {
    await addMessage(e.user_id, 'belluh', e.say, { kind: 'errand', errand_id: e.id, title: e.title });
    await tell(e, e.say); await onTo(e, e.say); return 'said';
  }
  const again = async (why: string) => {
    if (e.tries + 1 < TRIES) { await db.from('errands').update({ status: 'waiting', tries: e.tries + 1, updated_at: new Date().toISOString() }).eq('id', e.id); console.error('errand later', why); return 'later' as const; }
    // With a condition, not finding out is not a yes: they're told so, not told that it is so
    const body = await localized(db, e.user_id, e.only_if ? `You asked me to look into this: "${e.title}". I tried three times and couldn't find out, so please check it yourself this time.` : `It's time for this: "${e.title}". I wanted to do more with it, but I couldn't just now.`);
    await addMessage(e.user_id, 'belluh', body, { kind: 'errand', errand_id: e.id, title: e.title }); await tell(e, body); await onTo(e, null); return 'said' as const;
  };
  if (!(await underLimit(e.user_id))) return again('limit');
  const ctx = await loadCtx(e.user_id, e.tz);
  const r = await errandTurn(ctx, e, errandAsk({ title: e.title, todo: e.todo ?? e.title, only_if: e.only_if, every: e.every, last_said: e.last_said }, ctx.myName, ctx.partnerName)).catch(x => { console.error('errand', String(x?.message ?? x).slice(0, 160)); return null; });
  if (!r) return again('no answer');
  if ('quiet' in r) { await onTo(e, null); await logActivity(e.user_id, 'looked_quietly', e.title); return 'quiet'; }
  await tell(e, r.body); await onTo(e, r.body); return 'said';
}

/** Everything that's due, a few at a time, until the time is up; what's left waits five minutes. */
export async function runErrands(onlyUser: string | null, budget = 90_000, now = new Date()): Promise<Record<string, number>> {
  const out: Record<string, number> = { errands_said: 0, errands_quiet: 0, errands_later: 0 }, end = Date.now() + budget;
  // One that was cut off in the middle (the server went away) is taken up again
  await db.from('errands').update({ status: 'waiting' }).eq('status', 'working').lt('updated_at', new Date(now.getTime() - 10 * 60_000).toISOString());
  let q = db.from('errands').select(COLS).eq('status', 'waiting').lte('next_at', now.toISOString()).order('next_at').limit(60);
  if (onlyUser) q = q.eq('user_id', onlyUser);
  const { data } = await q, due = ((data ?? []) as Row[]).filter(e => !e.tries || Date.parse(e.next_at) + e.tries * 10 * 60_000 <= now.getTime());
  const worker = async () => {
    for (let e = due.shift(); e && Date.now() < end; e = due.shift()) {
      const { data: mine } = await db.from('errands').update({ status: 'working', updated_at: new Date().toISOString() }).eq('id', e.id).eq('status', 'waiting').select('id');
      if (!mine?.length) continue;
      const r = await run(e).catch(async x => { console.error('errand', String(x?.message ?? x).slice(0, 160)); await db.from('errands').update({ status: 'waiting', tries: Math.min(9, e!.tries + 1) }).eq('id', e!.id); return 'later' as const; });
      out[`errands_${r}`]++;
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return out;
}

/** What nobody needs any more. How to take something back goes after the day it can be: what somebody asked her to forget is in there. What they swiped goes after a week, an errand
 *  that's over after a month, a forecast after two days. Once an hour. */
export async function sweepWorks(now = new Date()): Promise<number> {
  const ago = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
  const all = await Promise.all([
    db.from('agent_activity').update({ undo: null }, { count: 'exact' }).not('undo', 'is', null).lt('created_at', ago(1)),
    db.from('settles').delete({ count: 'exact' }).lt('created_at', ago(8)),
    db.from('errands').delete({ count: 'exact' }).in('status', ['done', 'stopped']).lt('updated_at', ago(30)),
    db.from('date_areas').delete({ count: 'exact' }).like('key', 'sky:%').lt('fetched_at', ago(2)),
  ]);
  for (const r of all) if (r.error) console.error('sweep works', r.error.message.slice(0, 160));
  return all.reduce((n, r) => n + (r.count ?? 0), 0);
}
