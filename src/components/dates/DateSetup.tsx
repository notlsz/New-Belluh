// The few things Bella needs once: where you go out, which evenings, how often, what you like to spend, what to avoid.
// Everything but the place already has an answer, so for most people it's one line of typing. The same sheet changes it
// later, pauses it, and keeps the evenings you've had.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Lock, MapPin, X } from 'lucide-react';
import BelluhOrb from '../BelluhOrb';
import { Emoji } from '../../lib/emoji3d';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/dates';
import card from '../../i18n/ui/dateCard';
import { dates, type DateForm, type DateView, type Every } from '../../services/dates';
import { trackEvent } from '../../services/analytics';
import { MAIN, QUIET } from './DateCard';

/** The week the way it starts where they live: Sunday first in the US and Japan, Monday first in France */
export function weekFrom(tag: string): number[] {
  let first = 1;
  try { const l = new Intl.Locale(tag) as Intl.Locale & { weekInfo?: { firstDay: number }; getWeekInfo?: () => { firstDay: number } }; first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay ?? (/^(en-US|en-CA|ja|ko|pt-BR|es-MX)/.test(tag) ? 7 : 1); } catch { /* Monday */ }
  return Array.from({ length: 7 }, (_, i) => (first + i) % 7);
}

const CHIP = 'h-11 rounded-full text-[15px] font-semibold transition-colors inline-flex items-center justify-center whitespace-nowrap';
const on = 'bg-slate-900 text-white', off = 'bg-[#f1f5f7] text-slate-700 hover:bg-[#e6edf1]';

export const DayChips: React.FC<{ value: number[]; onChange: (v: number[]) => void; label: string; plain?: boolean }> = ({ value, onChange, label, plain }) => {
  const { tag } = useI18n();
  const days = useMemo(() => weekFrom(tag).map(d => {
    const at = new Date(Date.UTC(2026, 0, 4 + d));                                     // 4 January 2026 is a Sunday
    return { d, short: at.toLocaleDateString(tag, { weekday: 'short', timeZone: 'UTC' }).replace(/\.$/, ''), long: at.toLocaleDateString(tag, { weekday: 'long', timeZone: 'UTC' }) };
  }), [tag]);
  return (
    <div role="group" aria-label={label} className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {days.map(({ d, short, long }) => {
        const is = value.includes(d);
        return <button key={d} type="button" aria-pressed={is} aria-label={long} onClick={() => onChange(is ? value.filter(x => x !== d) : [...value, d].sort())} className={`${CHIP} min-w-0 px-0 text-[14px] ${is ? on : plain ? 'bg-white text-slate-700 hover:bg-white/70' : off}`}>{short}</button>;
      })}
    </div>
  );
};

const Field: React.FC<{ label: string; note?: React.ReactNode; bad?: string | null; children: React.ReactNode; htmlFor?: string }> = ({ label, note, bad, children, htmlFor }) => (
  <div>
    {htmlFor ? <label htmlFor={htmlFor} className="block text-[15px] font-semibold text-slate-900">{label}</label> : <p className="text-[15px] font-semibold text-slate-900">{label}</p>}
    <div className="mt-2.5">{children}</div>
    {bad && <p role="alert" className="mt-2 text-[14px] leading-snug text-[#9a3f7a]">{bad}</p>}
    {note && <p className="mt-2 text-[14px] leading-snug text-slate-500 flex items-start gap-1.5">{note}</p>}
  </div>
);
const INPUT = 'w-full h-[3.25rem] rounded-2xl bg-[#f1f5f7] px-4 text-[16px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#9bbecb]';

/** Bella out looking: her water, and what she's up to, one line at a time */
export const Looking: React.FC<{ place: string }> = ({ place }) => {
  const T = useUi(words);
  const { f } = useI18n();
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(x => Math.min(x + 1, T.looking.length - 1)), 2600); return () => clearInterval(t); }, [T]);
  return (
    <div className="flex flex-col items-center justify-center text-center py-10" role="status">
      <BelluhOrb size={84} thinking />
      <p key={i} className="mt-6 font-display text-[1.6rem] leading-[1.12] text-slate-900 animate-fade-in">{f(T.looking[i], { place: place.split(',')[0].trim() })}</p>
    </div>
  );
};

const DateSetup: React.FC<{ me: string; view: DateView; name: string; onClose: () => void; onDone: (v: DateView) => void }> = ({ me, view, name, onClose, onDone }) => {
  const T = useUi(words), C = useUi(card);
  const { f, tag, date } = useI18n();
  const had = view.setup;
  const [place, setPlace] = useState(had?.place ?? '');
  const [apart, setApart] = useState(!!had?.apart);
  const [theirs, setTheirs] = useState(had?.their_place ?? '');
  const [evenings, setEvenings] = useState<number[]>(had?.evenings?.length ? had.evenings : [4, 5, 6]);
  const [every, setEvery] = useState<Every>(had?.every ?? 'week');
  const [hour, setHour] = useState(had?.hour ?? view.out_at);
  const [budget, setBudget] = useState<number | null>(had ? had.budget : view.spends[2]?.n ?? null);
  const [avoid, setAvoid] = useState(had?.avoid ?? '');
  const [bad, setBad] = useState<'place' | 'their_place' | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null);
  const asked = useRef<Record<string, string>>({});
  const [read, setRead] = useState<Record<'place' | 'their_place', string | null>>({ place: null, their_place: null });

  // Escape closes it, the page behind stays where it was, and the keyboard starts in it
  const leave = useRef(onClose); leave.current = busy ? () => {} : onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (window.matchMedia('(hover: hover)').matches && !had) field.current?.focus(); else box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { leave.current(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const all = [...box.current.querySelectorAll<HTMLElement>('button, input, select, a[href]')].filter(x => !x.hasAttribute('disabled') && x.offsetParent !== null);
      const a = all[0], z = all[all.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = was; before?.focus?.(); };
  }, []);

  // As soon as the place is typed: is it there? The answer gets what's around it ready, so the evening comes sooner.
  // What she understood is read back when it isn't simply what was typed: "soho" is SoHo, New York City.
  const check = async (v: string, which: 'place' | 'their_place') => {
    const p = v.trim(), plain = (x: string) => x.normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
    if (p.length < 2 || asked.current[which] === p) return;
    asked.current[which] = p;
    const got = await dates.place(p);
    if (asked.current[which] !== p) return;
    setBad(b => (got.found === false ? which : b === which ? null : b));
    setRead(r => ({ ...r, [which]: got.found && got.name && /\p{Script=Latin}/u.test(p) && plain(got.name) !== plain(p) ? got.name : null }));
  };
  const typed = (which: 'place' | 'their_place') => { if (bad === which) setBad(null); if (read[which]) setRead(r => ({ ...r, [which]: null })); asked.current[which] = ''; };
  const readBack = (which: 'place' | 'their_place') => (read[which] && bad !== which ? <p role="status" className="mt-2 flex items-center gap-1.5 text-[14px] leading-snug text-slate-600"><MapPin size={16} className="shrink-0" /><bdi>{read[which]}</bdi></p> : null);

  const hours = useMemo(() => {
    const at = (h: string) => { const [x, m] = h.split(':').map(Number); return new Date(Date.UTC(2026, 0, 4, x, m)).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }); };
    const list = Array.from({ length: 11 }, (_, i) => `${17 + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`);
    return [...new Set([...list, hour])].sort().map(h => ({ h, text: at(h) }));
  }, [tag, hour]);

  const save = async () => {
    if (!place.trim()) { setBad('place'); field.current?.focus(); return; }
    setBusy(true); setFailed(false); setBad(null);
    // Only what's different is sent, so saving without a change doesn't plan the evening again
    const all: DateForm = { every, evenings, hour, budget, place: place.trim(), their_place: apart ? theirs.trim() || null : null, avoid: avoid.trim() || null };
    const was: DateForm | null = had && { every: had.every, evenings: had.evenings, hour: had.hour ?? view.out_at, budget: had.budget, place: had.place ?? '', their_place: had.their_place, avoid: had.avoid };
    const form = (was ? Object.fromEntries(Object.entries(all).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(was[k as keyof DateForm]))) : all) as DateForm;
    // Where each of you goes out is read together: one without the other could mean you've moved apart
    if (was && ('place' in form || 'their_place' in form)) Object.assign(form, { place: all.place, their_place: all.their_place });
    if (was && !Object.keys(form).length) { onClose(); return; }
    const r = await dates.start(me, form);
    setBusy(false);
    if (r?.need) { setBad(r.need); return; }
    if (!r?.dates) { setFailed(true); return; }
    trackEvent(had ? 'dates_changed' : 'dates_started', { every, apart, planned: !!r.dates.night });
    onDone(r.dates);
  };
  const pause = async () => {
    setBusy(true); setFailed(false);
    const r = await dates.pause(me, !had?.paused);
    setBusy(false);
    if (r?.dates) { trackEvent('dates_paused', { paused: r.dates.setup?.paused }); onDone(r.dates); } else setFailed(true);
  };

  const chips = <K extends string | number>(label: string, list: { v: K; text: string }[], is: (v: K) => boolean, pick: (v: K) => void, pad = 'px-4') => (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {list.map(o => <button key={String(o.v)} type="button" aria-pressed={is(o.v)} onClick={() => pick(o.v)} className={`${CHIP} ${pad} ${is(o.v) ? on : off}`}>{o.text}</button>)}
    </div>
  );

  return createPortal(
    <div data-app className="fixed inset-0 z-[120] bg-slate-900/40 flex items-end md:items-center justify-center md:p-6 animate-fade-in font-sans" onClick={() => leave.current()}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={had ? T.changeTitle : T.setupTitle} onClick={e => e.stopPropagation()}
        className="relative w-full md:max-w-[34rem] max-h-[92dvh] md:max-h-[86vh] bg-white rounded-t-[2rem] md:rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-slide-up focus:outline-none [word-break:auto-phrase]">
        {busy ? <div className="px-6 py-16"><Looking place={place} /></div> : <>
          <div className="flex items-start justify-between gap-4 px-6 md:px-8 pt-7 pb-1">
            <h2 className="font-display text-[1.9rem] md:text-[2.2rem] leading-[1.06] text-slate-900 [text-wrap:balance]">{had ? T.changeTitle : T.setupTitle}</h2>
            <button type="button" onClick={onClose} aria-label={T.close} className="shrink-0 w-11 h-11 -mt-1.5 -mr-2.5 flex items-center justify-center text-slate-500 hover:text-slate-900"><X size={20} /></button>
          </div>
          <div className="overflow-y-auto px-6 md:px-8 pt-5 pb-7 space-y-7">
            <Field label={T.where} htmlFor="date-place" bad={bad === 'place' ? T.notFound : null}>
              <input ref={field} id="date-place" value={place} onChange={e => { setPlace(e.target.value); typed('place'); }} onBlur={() => check(place, 'place')} placeholder={T.wherePlaceholder} autoComplete="off" maxLength={120} className={INPUT} />
              {readBack('place')}
              <label className="mt-3 inline-flex items-center gap-2.5 min-h-[2.75rem] text-[15px] text-slate-700 cursor-pointer">
                <input type="checkbox" checked={apart} onChange={e => setApart(e.target.checked)} className="w-5 h-5 accent-slate-900" />{T.apart}
              </label>
              {apart && (
                <div className="mt-2">
                  <label htmlFor="date-their-place" className="block text-[15px] font-semibold text-slate-900">{f(T.theirCity, { name })}</label>
                  <input id="date-their-place" value={theirs} onChange={e => { setTheirs(e.target.value); typed('their_place'); }} onBlur={() => check(theirs, 'their_place')} placeholder={T.cityPlaceholder} autoComplete="off" maxLength={120} className={`${INPUT} mt-2.5`} />
                  {readBack('their_place')}
                  {bad === 'their_place' && <p role="alert" className="mt-2 text-[14px] leading-snug text-[#9a3f7a]">{T.notFound}</p>}
                </div>
              )}
            </Field>
            <Field label={T.evenings}>
              <DayChips value={evenings} onChange={setEvenings} label={T.evenings} />
            </Field>
            <Field label={T.often}>
              {chips<Every>(T.often, [{ v: 'week', text: T.week }, { v: 'two_weeks', text: T.two_weeks }, { v: 'month', text: T.month }], v => every === v, setEvery)}
            </Field>
            <Field label={T.around} htmlFor="date-hour">
              <span className="relative block w-[11rem]">
                <select id="date-hour" value={hour} onChange={e => setHour(e.target.value)} className={`${INPUT} appearance-none pr-10 cursor-pointer`}>
                  {hours.map(h => <option key={h.h} value={h.h}>{h.text}</option>)}
                </select>
                <ChevronDown size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              </span>
            </Field>
            <Field label={T.spend}>
              {chips<number>(T.spend, view.spends.map(s => ({ v: s.n, text: s.n ? s.text : T.nothing })), v => budget === v, setBudget, 'px-3 sm:px-4')}
            </Field>
            <Field label={T.avoid} htmlFor="date-avoid" note={<><Lock size={15} className="mt-0.5" /><span>{f(T.avoidNote, { name })}</span></>}>
              <input id="date-avoid" value={avoid} onChange={e => setAvoid(e.target.value)} placeholder={T.avoidPlaceholder} autoComplete="off" maxLength={200} className={INPUT} />
            </Field>
            {had && view.past.length > 0 && (
              <Field label={view.count === 1 ? T.countOne : f(T.count, { n: String(view.count) })}>
                <ul className="space-y-3.5">
                  {view.past.map(p => (
                    <li key={p.starts_at} className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-display text-[1.2rem] leading-[1.15] text-slate-900">{p.title}</span>
                        <span className="block text-[14px] text-slate-500">{date(new Date(p.starts_at), { month: 'long', day: 'numeric', year: 'numeric', timeZone: p.tz })}</span>
                      </span>
                      {p.loved && <Emoji e="💗" size={24} label={T.bothLoved} className="shrink-0 mt-0.5" />}
                    </li>
                  ))}
                </ul>
              </Field>
            )}
            <p className="text-[13px] text-slate-400"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:text-slate-600">{C.credit}</a></p>
          </div>
          <div className="px-6 md:px-8 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-white shadow-[0_-12px_24px_-18px_rgba(15,23,42,0.25)]">
            {failed && <p role="alert" className="mb-3 text-[14px] text-[#9a3f7a]">{T.failed}</p>}
            <div className="flex items-center gap-2">
              <button type="button" onClick={save} className={`${MAIN} flex-1`}>{had ? T.save : T.offerCta}</button>
              {had && <button type="button" onClick={pause} className={QUIET}>{had.paused ? T.resume : T.pause}</button>}
            </div>
          </div>
        </>}
      </div>
    </div>, document.body);
};

export default DateSetup;
