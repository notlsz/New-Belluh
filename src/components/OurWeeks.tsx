import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { belluhAgent, type Plan } from '../services/belluhAgent';
import { useI18n, useUi } from '../i18n';
import storyUi from '../i18n/ui/story';
import { ground } from '../lib/deck';
import { stickerFor } from '../lib/sticker';
import { Emoji } from '../lib/emoji3d';
import Page from './deck/Sheet';

/** Theirs, wherever yours is in ink */
const PINK = '#f7a8d3';

interface Week { id: string; action: string; why: string | null; week_start: string }
interface Checkin { action_id: string; user_id: string; status: 'done' | 'not_yet' | 'skipped' }

const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'America/New_York'; } };

// What you've actually tried together, week by week, and the plans you've made. Real history, no made-up scores.
const OurWeeks: React.FC<{ onClose: () => void; partnerName?: string | null }> = ({ onClose, partnerName }) => {
  const [weeks, setWeeks] = useState<Week[] | null>(null);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const { f, date } = useI18n();
  const T = useUi(storyUi);
  const WORDS = { done: T.done, not_yet: T.notYet, skipped: T.skipped } as const;
  const day = (iso: string, o: Intl.DateTimeFormatOptions) => date(new Date(`${iso}T12:00:00`), o);

  useEffect(() => {
    (async () => {
      setMe(await belluhAgent.myId());
      const { data: w } = await supabase.from('weekly_actions').select('id, action, why, week_start').order('week_start', { ascending: false }).limit(12);
      const list = (w ?? []) as Week[];
      setWeeks(list);
      if (list.length) {
        const { data: c } = await supabase.from('weekly_checkins').select('action_id, user_id, status').in('action_id', list.map(x => x.id));
        setCheckins((c ?? []) as Checkin[]);
      }
      const { data: p } = await supabase.from('plans').select('*').eq('status', 'confirmed').order('created_at', { ascending: false }).limit(8);
      setPlans((p ?? []) as Plan[]);
    })();
  }, []);

  const other = partnerName || T.partner;
  const doneBy = (w: Week, mine: boolean) => checkins.some(c => c.action_id === w.id && c.status === 'done' && (c.user_id === me) === mine);
  // Weeks in a row (newest first) where both of you tried it; this week doesn't break the streak while it's still going
  const streak = (() => {
    let n = 0;
    for (const [i, w] of (weeks ?? []).entries()) {
      const both = doneBy(w, true) && doneBy(w, false);
      if (both) n++; else if (i === 0) continue; else break;
    }
    return n;
  })();
  const did = (mine: boolean) => (weeks ?? []).filter(w => checkins.some(c => c.action_id === w.id && c.status === 'done' && (c.user_id === me) === mine)).length;

  const card = 'rounded-[1.7rem] bg-white p-5', title = 'font-display text-[1.6rem] leading-[1.08] text-slate-900';
  /** Whether one of you did it: filled in that person's color, or left pale */
  const mark = (yes: boolean, color: string) => <span aria-hidden className="block h-11 rounded-[.8rem]" style={{ background: yes ? color : '#eef1f4' }} />;

  return (
    <Page title={T.ourWeeks} onClose={onClose} bg={ground('mint')}>
      {weeks && weeks.length > 0 && <p className="-mt-2 mb-5 text-[16.5px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{f(weeks.length === 1 ? T.tallyOne : T.tally, { n: weeks.length, mine: did(true), partner: other, theirs: did(false) })}</p>}
      <div className="space-y-2.5">
          {weeks === null && <div className="h-32 rounded-[1.7rem] bg-white/50 animate-pulse" />}
          {weeks && weeks.length === 0 && <p className={`${card} text-[16.5px] text-slate-700 leading-[1.45]`}>{T.weeksEmpty}</p>}

          {weeks && weeks.length > 1 && (
            <section aria-label={T.glanceLabel} className={card}>
              <div className="flex items-baseline justify-between gap-3 mb-4">
                <h3 className={title}>{T.atAGlance}</h3>
                {streak > 1 && <p className="text-[15px] font-semibold text-slate-900">{f(T.inARow, { n: streak })}</p>}
              </div>
              <div className="flex gap-1.5">
                {[...weeks].slice(0, 8).reverse().map(w => (
                  <div key={w.id} className="flex-1 min-w-0 space-y-1.5" title={f(T.weekTitle, { date: day(w.week_start, { month: 'long', day: 'numeric' }), action: w.action })}>
                    {mark(doneBy(w, true), '#0f172a')}{mark(doneBy(w, false), PINK)}
                    <p className="text-[12.5px] text-slate-600 text-center">{day(w.week_start, { month: 'numeric', day: 'numeric' })}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-5 mt-3 text-[15px] font-medium text-slate-900">
                <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full bg-slate-900" />{T.you}</span>
                <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full" style={{ background: PINK }} />{other}</span>
              </div>
            </section>
          )}

          {plans.length > 0 && (
            <section className={card}>
              <h3 className={`mb-1.5 ${title}`}>{T.plansMade}</h3>
              <ul>
                {plans.map(p => {
                  const o = p.options.find(x => x.id === p.chosen_option);
                  return (
                    <li key={p.id} className="flex items-center gap-4 py-2.5">
                      <Emoji e={stickerFor(p.title)} size={34} className="shrink-0" />
                      <div className="min-w-0"><p className="text-[16.5px] leading-snug font-semibold text-slate-900">{p.title}</p>{o && <p className="text-[15px] leading-snug text-slate-600">{date(new Date(o.starts_at), { timeZone: tz(), weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>}</div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {weeks && weeks.length > 0 && (
            <section>
              <h3 className={`mt-7 mb-3 ${title}`}>{T.weekByWeek}</h3>
              <ol className="space-y-2.5">
                {weeks.map(w => {
                  const mine = checkins.find(c => c.action_id === w.id && c.user_id === me)?.status;
                  const theirs = checkins.find(c => c.action_id === w.id && c.user_id !== me)?.status;
                  const chip = (name: string, st: Checkin['status'] | undefined, on: string) => <span className={`inline-flex items-center min-h-[2.25rem] px-3.5 rounded-full text-[15px] font-medium ${st === 'done' ? on : 'bg-slate-100 text-slate-700'}`} style={st === 'done' && on === '' ? { background: PINK, color: '#0f172a' } : undefined}>{f(T.statusOf, { name, status: st ? WORDS[st] : T.noAnswer })}</span>;
                  return (
                    <li key={w.id} className={card}>
                      <p className="text-[14.5px] font-semibold text-slate-600">{f(T.weekOf, { date: day(w.week_start, { month: 'short', day: 'numeric' }) })}</p>
                      <p className="text-[17.5px] font-semibold text-slate-900 leading-[1.3] mt-0.5 [text-wrap:pretty]">{w.action}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">{chip(T.you, mine, 'bg-slate-900 text-white')}{chip(other, theirs, '')}</div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
      </div>
    </Page>
  );
};

export default OurWeeks;
