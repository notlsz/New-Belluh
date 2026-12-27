import works from '../i18n/ui/works';
import React, { useEffect, useState } from 'react';
import { Bell, Lock, Send, CreditCard, CalendarCheck, Phone, Brain as BrainIcon, X, Gift, Heart, Sparkles, Star, CalendarClock, Target, Eye, Compass, Plus, PiggyBank, Wallet, PhoneOff, Ticket, UtensilsCrossed, Flower2, ShoppingBasket, Car, Check, Repeat } from 'lucide-react';
import { TONES } from '../lib/deck';
import Page from './deck/Sheet';
import SettingCard, { PRESS, PRESS_QUIET } from './SettingCard';
import { belluhAgent, type Idea, type CoupleGoal, type BellaWatch, type BellaActivity, type BellaPlanned, type Proactivity } from '../services/belluhAgent';
import { current } from '../../supabase/functions/_shared/goals';
import { useI18n, useUi } from '../i18n';
import daysUi from '../i18n/ui/days';
import { appsOf, RESEARCH_SOURCES, type AppCategory } from '../lib/localApps';
import WhatsAppDates from './WhatsAppDates';
import { trackEvent } from '../services/analytics';

export type PlateView = 'ideas' | 'goals' | 'activity' | 'apps';

const IDEA_ICON: Record<Idea['kind'], React.ElementType> = {
  occasion: Gift, love_day: Heart, milestone: Sparkles, wish: Star, plan_waiting: CalendarClock, goal: Target, watching: Eye, novelty: Compass,
};
const CAT_ICON: Record<AppCategory, React.ElementType> = { table: UtensilsCrossed, gifts: Flower2, food: ShoppingBasket, rides: Car, tickets: Ticket };

const localNow = () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };

/**
 * What Bella can take off their plate (ideas from what she knows), the goals the two of them share and what she's
 * watching for, and the apps she works with where they live. Tapping an idea asks Bella to do it.
 */
const BellaPlate: React.FC<{
  view: PlateView; onView: (v: PlateView) => void; partnerName: string | null; onClose: () => void;
  onAsk: (text: string) => void; onPrefill: (text: string) => void; onShowToast: (m: string, t: 'success' | 'error' | 'info') => void;
}> = ({ view, onView, partnerName, onClose, onAsk, onPrefill, onShowToast }) => {
  const { d, f, tag, country, place, date, lang } = useI18n();
  // Names in a row the way people there write them: 食べログ、ホットペッパー; TheFork, Uber Eats
  const list = (xs: string[]) => xs.join(lang === 'ja' || lang === 'zh' ? '、' : ', ');
  const P = d.app.plate, DAYS = useUi(daysUi);
  const partner = partnerName ?? d.app.compose.yourPartner;
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [goals, setGoals] = useState<CoupleGoal[] | null>(null);
  const [watches, setWatches] = useState<BellaWatch[]>([]);
  const [adding, setAdding] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [feed, setFeed] = useState<{ google: string; webcal: string } | null>(null);
  const [acts, setActs] = useState<{ done: BellaActivity[]; planned: BellaPlanned[] } | null>(null);
  const [level, setLevel] = useState<Proactivity>('normal');
  useEffect(() => { if (view === 'activity' && !acts) belluhAgent.activity().then(r => { setActs({ done: r?.done ?? [], planned: r?.planned ?? [] }); if (r) setLevel(r.proactivity); }); }, [view, acts]);
  const A = d.app.act, W = useUi(works), DID = { ...(d.app.did as Record<string, string>), ...(W.did as Record<string, string>) };
  const ago = (iso: string) => {
    const s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return A.justNow;
    const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' });
    if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
    if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
    if (s < 7 * 86400) return rtf.format(-Math.round(s / 86400), 'day');
    return date(new Date(iso), { month: 'short', day: 'numeric' });
  };
  // The same thing done again and again in a row reads as one line with a count
  const collapse = (xs: BellaActivity[]) => xs.reduce<{ x: BellaActivity; n: number }[]>((out, x) => {
    const last = out[out.length - 1];
    if (last && last.x.action === x.action && last.x.detail === x.detail && last.x.ok === x.ok && !last.x.can_undo && !x.can_undo && !last.x.undone && !x.undone) last.n++; else out.push({ x, n: 1 });
    return out;
  }, []);
  const at = (iso: string) => date(new Date(iso), { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  // What she keeps doing stops from here, and what she did an hour ago can be taken back
  const stop = async (id: string) => { setBusy(id); const r = await belluhAgent.errandStop(id); setBusy(null); if (!r?.ok) return; trackEvent('errand_stopped'); setActs(x => (x ? { ...x, planned: x.planned.filter(p => p.id !== id) } : x)); };
  const undo = async (id: string) => { setBusy(id); const r = await belluhAgent.undo(id); setBusy(null); if (!r?.ok) { onShowToast(W.tooLate, 'info'); return; } trackEvent('bella_undone', { from: 'list' }); if (r.go?.color) window.dispatchEvent(new CustomEvent('belluh:wear', { detail: r.go.color })); setActs(null); window.dispatchEvent(new CustomEvent('belluh:refresh')); };
  const pickLevel = async (l: Proactivity) => { const prev = level; setLevel(l); trackEvent('proactivity_set', { level: l }); if (!(await belluhAgent.setProactivity(l))) setLevel(prev); };
  const tick = async (g: CoupleGoal, i: number) => {
    const steps = [...(g.steps ?? [])]; const next = !steps[i].done; steps[i] = { ...steps[i], done: next };
    setGoals(gs => (gs ?? []).map(x => (x.id === g.id ? { ...x, steps } : x)));
    const r = await belluhAgent.goalStep(g.id, i, next);
    if (!r) setGoals(gs => (gs ?? []).map(x => (x.id === g.id ? g : x)));
  };

  useEffect(() => { belluhAgent.ideas().then(r => setIdeas(r?.ideas ?? [])); }, []);
  useEffect(() => { if (view === 'goals' && goals === null) { belluhAgent.goals().then(setGoals); belluhAgent.watches().then(setWatches); } }, [view, goals]);
  useEffect(() => { if (view === 'apps' && !feed) belluhAgent.calendarFeed().then(x => x && setFeed(x)); }, [view, feed]);

  const money = (n: number, cur: string | null) => {
    if (!cur) return n.toLocaleString(tag);
    try { return new Intl.NumberFormat(tag, { style: 'currency', currency: cur, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); } catch { return `${n} ${cur}`; }
  };
  const when = (n: number) => (n === 0 ? P.today : n === 1 ? P.tomorrow : f(P.inDays, { n }));
  const day = (iso: string) => date(new Date(`${iso}T12:00:00`), { month: 'short', day: 'numeric' });
  const up = (t: string) => t.charAt(0).toLocaleUpperCase(tag) + t.slice(1);

  const CATEGORY: Record<Idea['kind'], string> = {
    occasion: A.catOccasions, love_day: A.catOccasions, milestone: A.catOccasions, wish: A.catSurprises, plan_waiting: A.catPlans, goal: A.catGoals, watching: A.catWatching, novelty: A.catDates,
  };
  const ideaText = (i: Idea): { title: string; body: string; ask: string | null } => {
    switch (i.kind) {
      case 'occasion': return { title: f(P.occasionTitle, { label: i.label }), body: f(P.occasionBody, { when: when(i.inDays) }), ask: f(P.occasionAsk, { label: i.label }) };
      case 'love_day': { const name = lang !== 'en' && i.local ? i.local : (DAYS as Record<string, string>)[i.name] ?? i.name; return { title: up(f(P.loveTitle, { name })), body: f(P.loveBody, { when: when(i.inDays) }), ask: f(P.loveAsk, { name }) }; }
      case 'milestone': return { title: f(P.milestoneTitle, { day: i.day.toLocaleString(tag) }), body: f(P.milestoneBody, { when: when(i.inDays) }), ask: f(P.milestoneAsk, { day: i.day.toLocaleString(tag) }) };
      case 'wish': return { title: f(P.wishTitle, { partner }), body: f(P.wishBody, { fact: i.fact }), ask: f(P.wishAsk, { partner, fact: i.fact }) };
      case 'plan_waiting': return { title: f(P.planTitle, { partner }), body: f(P.planBody, { title: i.title }), ask: f(P.planAsk, { title: i.title }) };
      case 'goal': {
        const v = { now: money(i.now, i.currency), target: money(i.target, i.currency) };
        return { title: f(P.goalTitle, { title: i.title }), body: f(i.goalKind === 'habit' ? P.goalHabit : i.goalKind === 'save' ? P.goalSave : P.goalBudget, v), ask: f(P.goalAsk, { title: i.title }) };
      }
      case 'watching': return { title: f(P.watchTitle, { what: i.what }), body: P.watchBody, ask: null };
      case 'novelty': return { title: P.noveltyTitle, body: i.days == null ? P.noveltyFirst : P.noveltyBody, ask: P.noveltyAsk };
    }
  };

  const log = async (g: CoupleGoal, n: number) => {
    if (!Number.isFinite(n) || n === 0) return;
    setBusy(g.id);
    const r = await belluhAgent.goalLog(g.id, n);
    setBusy(null); setAdding(null); setAmount('');
    if (r?.goal) setGoals(gs => (gs ?? []).map(x => (x.id === g.id ? r.goal : x)));
    trackEvent('goal_logged', { kind: g.kind });
  };
  const stopGoal = async (g: CoupleGoal) => { setBusy(g.id); const r = await belluhAgent.goalStop(g.id); setBusy(null); if (r) setGoals(gs => (gs ?? []).filter(x => x.id !== g.id)); };
  const stopWatch = async (w: BellaWatch) => { setBusy(w.id); const r = await belluhAgent.watchStop(w.id); setBusy(null); if (r) setWatches(ws => ws.filter(x => x.id !== w.id)); };

  const goalLine = (g: CoupleGoal) => {
    const today = localNow();
    const now = current(g, today);
    const v = { now: g.kind === 'habit' ? now.toLocaleString(tag) : money(now, g.currency), target: g.kind === 'habit' ? g.target.toLocaleString(tag) : money(g.target, g.currency) };
    const line = g.kind === 'save' ? f(P.saved, v) : g.kind === 'habit' ? f(g.period === 'month' ? P.thisMonth : P.thisWeek, v) : f(g.period === 'month' ? P.spentMonth : P.spentWeek, v);
    return { line: g.kind === 'save' && g.due_on ? f(P.withDate, { line, by: f(P.by, { date: day(g.due_on) }) }) : line, pct: Math.min(100, (now / g.target) * 100), over: g.kind === 'budget' && now > g.target };
  };

  const STARTS: { icon: React.ElementType; label: string; text: string; send: boolean }[] = [
    { icon: Heart, label: P.startDates, text: P.startDatesAsk, send: true },
    { icon: PiggyBank, label: P.startSave, text: P.startSaveAsk, send: false },
    { icon: Wallet, label: P.startBudget, text: P.startBudgetAsk, send: false },
    { icon: PhoneOff, label: P.startPhones, text: P.startPhonesAsk, send: true },
    { icon: Ticket, label: P.startWatch, text: P.startWatchAsk, send: false },
  ];

  // One color a view, everything on it on white
  const ROOM: Record<PlateView, string> = { ideas: TONES.butter.bg, goals: TONES.mint.bg, activity: TONES.sky.bg, apps: TONES.lilac.bg };
  const tabBtn = (v: PlateView, label: string) => (
    <button role="tab" aria-selected={view === v} onClick={() => onView(v)}
      className={`h-10 px-4 rounded-full whitespace-nowrap text-[15px] font-semibold transition-colors ${view === v ? 'bg-white text-slate-900' : 'text-slate-700 hover:text-slate-900'}`}>{label}</button>
  );
  const lead = (t: string) => <p className="font-display text-[2.1rem] md:text-[2.4rem] leading-[1.04] text-slate-900 [text-wrap:balance]">{t}</p>;
  const title = (t: string) => <h3 className="font-display text-[1.6rem] leading-[1.08] text-slate-900 mb-2 [text-wrap:balance]">{t}</h3>;
  const card = 'rounded-[1.7rem] bg-white p-5', wait = (n: number, h: string) => <div className="mt-5 space-y-2.5">{Array.from({ length: n }, (_, i) => <div key={i} className={`${h} rounded-[1.7rem] bg-white/50 animate-pulse`} />)}</div>;
  const row = 'flex items-center gap-4 py-2.5';

  return (
    <Page title={P.open} heading={false} onClose={onClose} bg={ROOM[view]} flush>
      <div className="sticky top-0 z-[1] pt-4 pb-3 pl-4 md:pl-7 pr-16" style={{ background: ROOM[view] }}>
        <div role="tablist" aria-label={P.open} className="w-fit max-w-full flex items-center bg-white/45 rounded-full p-1 overflow-x-auto no-scrollbar">
          {tabBtn('ideas', P.ideas)}{tabBtn('goals', P.goals)}{tabBtn('activity', A.activity)}{tabBtn('apps', P.apps)}
        </div>
      </div>

      <div key={view} className="px-5 md:px-8 pt-3 min-h-[70dvh] md:min-h-[34rem]">
          {view === 'ideas' && (
            <>
              {lead(P.ideasLead)}
              {ideas === null && wait(3, 'h-24')}
              {ideas?.length === 0 && <p className="mt-4 text-[16.5px] leading-[1.45] text-slate-700">{P.noIdeas}</p>}
              <div className="mt-5 space-y-2.5">
                {ideas?.map(i => {
                  const t = ideaText(i), Icon = IDEA_ICON[i.kind];
                  return (
                    <button key={i.key} onClick={() => { trackEvent('idea_tapped', { kind: i.kind }); if (t.ask) onAsk(t.ask); else onView('goals'); }}
                      className={`w-full text-left flex items-start gap-4 ${card}`}>
                      <Icon size={40} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-[18px] font-semibold text-slate-900 leading-[1.25]">{t.title}</span>
                        <span className="mt-1 block text-[16px] text-slate-700 leading-[1.4]">{t.body}</span>
                        <span className="mt-1.5 block text-[14.5px] text-slate-600">{CATEGORY[i.kind]}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {view === 'goals' && (
            <>
              {lead(P.goalsLead)}
              {goals === null && wait(2, 'h-32')}
              {goals?.length === 0 && <p className="mt-3 text-[16.5px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{P.noGoals}</p>}
              <div className="mt-5 space-y-2.5">
                {goals?.map(g => {
                  const { line, pct, over } = goalLine(g);
                  return (
                    <div key={g.id} className={card}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-[18px] font-semibold leading-[1.25] text-slate-900">{g.title}</p>
                        {g.status === 'done' && <span className="shrink-0 inline-flex items-center gap-1.5 text-[15px] font-semibold text-slate-900"><Check size={18} /> {P.reached}</span>}
                      </div>
                      <p className="mt-0.5 text-[16px] text-slate-700">{line}</p>
                      <div className="mt-3.5 h-3 rounded-full overflow-hidden" style={{ background: over ? TONES.rose.bg : TONES.mint.bg }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 4)}%`, background: over ? TONES.rose.ink : '#0f172a' }} />
                      </div>
                      {(g.steps?.length ?? 0) > 0 && (
                        <div className="mt-4">
                          <p className="text-[15px] font-semibold text-slate-600">{A.plan}</p>
                          <ul className="mt-1">
                            {g.steps!.map((st, i) => (
                              <li key={i}>
                                <button disabled={g.status !== 'active'} onClick={() => tick(g, i)} aria-pressed={st.done}
                                  className="w-full flex items-center gap-3 py-2 text-left disabled:cursor-default">
                                  <span aria-hidden className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[15px] font-bold ${st.done ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>{st.done ? '✓\uFE0E' : ''}</span>
                                  <span className={`text-[16px] leading-snug ${st.done ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{st.text}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {g.status === 'active' && (adding === g.id ? (
                        <form className="mt-4 flex items-center gap-2" onSubmit={e => { e.preventDefault(); log(g, Number(amount.replace(',', '.'))); }}>
                          <input autoFocus inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder={P.howMuch} aria-label={P.howMuch}
                            className="min-w-0 flex-1 h-[3.25rem] px-5 rounded-full bg-slate-100 text-[16px] text-slate-900 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-slate-900" />
                          <button type="submit" disabled={busy === g.id || !amount} className={PRESS}>{P.add}</button>
                          <button type="button" onClick={() => { setAdding(null); setAmount(''); }} aria-label={d.app.acts.dismiss} className="w-11 h-12 shrink-0 flex items-center justify-center text-slate-600 hover:text-slate-900"><X size={20} /></button>
                        </form>
                      ) : (
                        <div className="mt-4 flex items-center gap-1.5">
                          <button disabled={busy === g.id} onClick={() => (g.kind === 'habit' ? log(g, 1) : setAdding(g.id))} className={PRESS}>{g.kind === 'habit' ? P.didIt : P.add}</button>
                          <button disabled={busy === g.id} onClick={() => stopGoal(g)} className={PRESS_QUIET}>{P.stop}</button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              {watches.length > 0 && (
                <div className={`mt-2.5 ${card}`}>
                  {title(P.watching)}
                  {watches.map(w => (
                    <div key={w.id} className={row}>
                      <Eye size={28} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[16.5px] leading-snug font-semibold text-slate-900">{w.what}</p>
                        <p className="text-[15px] leading-snug text-slate-600">{w.status === 'found' && w.found ? f(P.foundOf, { title: w.found.title }) : f(P.until, { date: day(w.until_on) })}</p>
                      </div>
                      {w.status === 'found' && w.found
                        ? <a href={w.found.url} target="_blank" rel="noopener noreferrer" className={`shrink-0 ${PRESS}`}>{P.see}</a>
                        : <button disabled={busy === w.id} onClick={() => stopWatch(w)} className={`shrink-0 ${PRESS_QUIET}`}>{P.stop}</button>}
                    </div>
                  ))}
                </div>
              )}

              <div className={`mt-2.5 ${card}`}>
                {title(P.start)}
                {STARTS.map(s => (
                  <button key={s.label} onClick={() => (s.send ? onAsk(s.text) : onPrefill(s.text))} className={`w-full text-left hover:opacity-65 ${row}`}>
                    <s.icon size={28} className="shrink-0" />
                    <span className="flex-1 text-[16.5px] leading-snug font-medium text-slate-900">{s.label}</span>
                    <Plus size={18} className="shrink-0 text-slate-900" />
                  </button>
                ))}
              </div>
            </>
          )}

          {view === 'activity' && (
            <div className="space-y-2.5">
              <div className={card}>
                {title(A.dial)}
                <div role="radiogroup" aria-label={A.dial} className="mt-3 grid grid-cols-3 bg-slate-100 rounded-full p-1">
                  {(['quiet', 'normal', 'more'] as Proactivity[]).map(l => (
                    <button key={l} role="radio" aria-checked={level === l} onClick={() => pickLevel(l)}
                      className={`min-h-[2.75rem] px-2 rounded-full text-[15px] leading-tight font-semibold transition-colors ${level === l ? 'bg-slate-900 text-white' : 'text-slate-700 hover:text-slate-900'}`}>{A[l]}</button>
                  ))}
                </div>
                <p className="mt-3 text-[16px] text-slate-700 leading-[1.45] [text-wrap:pretty]">{A[`${level}Body` as const]}</p>
              </div>

              <div className={card}>
                {title(A.asks)}
                {([[Send, f(A.askSend, { partner })], [CreditCard, A.askPay], [CalendarCheck, A.askBook], [Phone, A.askCall], [BrainIcon, A.askMemory]] as [React.ElementType, string][]).map(([Icon, label]) => (
                  <div key={label} className={row}>
                    <Icon size={28} className="shrink-0" />
                    <span className="flex-1 text-[16.5px] leading-snug text-slate-900">{label}</span>
                    <Lock size={20} className="shrink-0" />
                  </div>
                ))}
              </div>

              <div className={card}>
                {title(A.lined)}
                {acts === null ? <div className="h-12 rounded-full bg-slate-100 animate-pulse" /> : acts.planned.length === 0 ? <p className="text-[16px] text-slate-700">{A.nothingLined}</p> : acts.planned.map(x => {
                  const Icon = x.kind === 'reminder' ? Bell : x.kind === 'watch' ? Eye : x.kind === 'errand' ? Repeat : CalendarClock, E = W.doing;
                  const sub = x.kind === 'errand' ? [x.every ? (E.every as Record<string, string>)[x.every] : null, x.iffy ? E.iffy : null, x.at ? (x.every ? f(E.next, { when: at(x.at) }) : at(x.at)) : null].filter(Boolean).join(lang === 'ja' || lang === 'zh' ? '、' : ', ') : x.kind === 'reminder' && x.at ? at(x.at) : x.kind === 'watch' && x.at ? f(A.watchUntil, { date: day(x.at.slice(0, 10)) }) : f(A.planWaiting, { partner });
                  return (
                    <div key={`${x.kind}${x.id}`} className={row}>
                      <Icon size={28} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[16.5px] leading-snug font-semibold text-slate-900">{x.detail}</p>
                        <p className="text-[15px] leading-snug text-slate-600">{sub}</p>
                      </div>
                      {x.kind === 'errand' && <button type="button" disabled={busy === x.id} onClick={() => void stop(x.id)} aria-label={`${E.stop}: ${x.detail}`} className="shrink-0 min-h-[2.75rem] px-2 -mr-2 text-[15.5px] font-semibold text-slate-900 underline underline-offset-4 disabled:opacity-60" data-testid="errand-stop">{E.stop}</button>}
                    </div>
                  );
                })}
              </div>

              <div className={card}>
                {title(A.did)}
                {acts === null ? <div className="h-12 rounded-full bg-slate-100 animate-pulse" /> : acts.done.length === 0 ? <p className="text-[16px] text-slate-700">{A.nothingDone}</p> : collapse(acts.done).map(({ x, n }) => {
                  const detail = x.action === 'set_proactivity' && (x.detail === 'quiet' || x.detail === 'normal' || x.detail === 'more') ? A[x.detail] : x.action === 'set_reminders' ? null : x.detail;
                  const sub = [x.ok ? null : A.failed, detail].filter(Boolean).join(lang === 'ja' || lang === 'zh' ? '、' : ', ');
                  return (
                    <div key={x.id} className="flex items-start gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className={`text-[16.5px] leading-snug font-semibold ${x.ok && !x.undone ? 'text-slate-900' : 'text-slate-600'}`}>{f(DID[x.action] ?? x.action, { partner })}{n > 1 ? ` ×${n}` : ''}</p>
                        {sub && <p className="text-[15px] leading-snug text-slate-600 line-clamp-2">{sub}</p>}
                        {x.undone ? <p className="text-[15px] leading-snug text-slate-600">{W.undone}</p> : x.can_undo && n === 1 && <button type="button" disabled={busy === x.id} onClick={() => void undo(x.id)} aria-label={`${W.undo}: ${detail ?? DID[x.action] ?? ''}`} className="min-h-[2.75rem] text-[15.5px] font-semibold text-slate-900 underline underline-offset-4 disabled:opacity-60" data-testid="undo-one">{W.undo}</button>}
                      </div>
                      <span className="shrink-0 text-[14.5px] leading-[1.55] text-slate-600">{ago(x.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'apps' && (
            <div className="space-y-2.5">
              <WhatsAppDates onShowToast={onShowToast} compact />
              <SettingCard e="📅" title={P.calendar}>
                <p>{P.calendarBody}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {([[feed?.google, P.addGoogle, true], [feed?.webcal, P.addOther, false]] as [string | undefined, string, boolean][]).map(([href, label, out]) => (
                    <a key={label} href={href ?? '#'} {...(out ? { target: '_blank', rel: 'noopener noreferrer' } : {})} aria-disabled={!feed} className={`min-h-[3.25rem] px-5 py-2 rounded-full bg-slate-100 text-[16.5px] leading-tight font-semibold text-slate-900 inline-flex items-center justify-center text-center ${feed ? '' : 'pointer-events-none opacity-50'}`}>{label}</a>
                  ))}
                </div>
              </SettingCard>
              <SettingCard e="🎟️" title={P.books}>
                <p>{P.booksBody}</p>
                <div className="mt-2">
                  {(Object.keys(CAT_ICON) as AppCategory[]).map(c => {
                    const Icon = CAT_ICON[c];
                    return (
                      <div key={c} className={row}>
                        <Icon size={28} className="shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[16.5px] leading-snug font-semibold text-slate-900">{P[`cat_${c}` as const]}</p>
                          <p className="text-[15px] leading-snug text-slate-600">{list(appsOf(place, country)[c])}</p>
                        </div>
                        <span className="shrink-0 text-[15px] font-semibold text-slate-900">{P.ready}</span>
                      </div>
                    );
                  })}
                </div>
              </SettingCard>
              <SettingCard e="📖" title={P.studies}>
                <p className="font-semibold text-slate-900">{RESEARCH_SOURCES.join(', ')}</p>
                <p className="mt-0.5">{P.studiesBody}</p>
              </SettingCard>
            </div>
          )}
      </div>
    </Page>
  );
};

export default BellaPlate;
