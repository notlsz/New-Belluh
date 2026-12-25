// "A date every week. Neither of you planned it.", kept on the spot: the card from Home with an evening on it. The other
// one says yes first; a tap makes it real. "Another idea" gives another, the way it does in the app. The first drawing is
// the same everywhere, so nothing here reads the clock or the browser until it's on screen.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import { usePrices } from '../../lib/prices';
import words from '../../i18n/ui/datesLanding';
import { outAt, type Answer, type Hint, type NightView } from '../../../supabase/functions/_shared/dates';
import { currencyOf, money, spends } from '../../../supabase/functions/_shared/prices';
import DateCard, { MAIN, QUIET } from './DateCard';

const HER = '/milestones/her.webp', HIM = '/milestones/him.webp';
/** A Thursday, a Friday and a Saturday; long gone, so the card says the day's name and never "tomorrow" */
const DAY = ['2026-01-08', '2026-01-09', '2026-01-10'];
/** Which of the three a wish gets: staying in, or the one that costs nothing */
const WISH: Partial<Record<Hint, number>> = { home: 1, cheaper: 2, closer: 2, new: 1 };

const DateDemo: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const T = useUi(words);
  const { d, f, tag } = useI18n();
  const country = usePrices().where;
  const name = d.common.partner;
  const [i, setI] = useState(0);
  const [mine, setMine] = useState(false);
  const [theirs, setTheirs] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setSeen(true); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // The other one answers a moment after it arrives, or a moment after you do
  useEffect(() => {
    if (!seen || theirs) return;
    const t = setTimeout(() => setTheirs(true), mine ? 1100 : 1700);
    return () => clearTimeout(t);
  }, [seen, theirs, mine, i]);

  const e = T.evenings[i], dinner = spends(country), out = i === 2 ? '17:00' : outAt(country), cost = i === 2 ? 0 : i ? dinner[1] / 2 : dinner[2];
  const say = (s: string) => f(s, { name });
  const night: NightView = {
    id: `sample-${i}`, status: mine && theirs ? 'on' : 'open', starts_at: `${DAY[i]}T${out}:00Z`, tz: 'UTC', title: e.title, how: e.how, why: say(e.why), ask: e.ask,
    stops: e.stops.map(s => ({ name: s.n, en: null, kind: s.k, icon: s.e, at: null, map: '', web: null, until: null, sort: 'eat', sure: true })), theirs: null, walk: e.stops.length > 1 ? 6 : null,
    cost: cost ? money(cost, currencyOf(country), tag) : null, free: !cost, home: !e.stops.length, plain: false, mine, partner: theirs, more: true, apart: false, their_tz: null, plan: null, book: null,
  };
  const next = (to: number) => { setMine(false); setTheirs(false); setI(to); };
  const answer = (a: Answer, hint?: Hint | null) => {
    if (a === 'in') { setMine(true); return; }
    const to = (hint && WISH[hint]) ?? (i + 1) % T.evenings.length;
    next(to === i ? (i + 1) % T.evenings.length : to);
  };
  const start = (cls: string) => <button type="button" onClick={onStart} className={`group ${cls}`}>{T.cta} <ArrowRight size={16} className="ml-2 transition-transform group-hover:translate-x-0.5" /></button>;

  return (
    <section id="dates" className="relative z-10 px-6 pt-20 pb-16 md:pt-28 md:pb-24 scroll-mt-20 [word-break:auto-phrase]">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-[0.92fr_1.08fr] gap-x-16 gap-y-16 items-start">
        <div className="lg:pt-10">
          <h2 className="font-serif text-[clamp(2.05rem,9.6vw,2.55rem)] md:text-[3.4rem] lg:text-[3.2rem] xl:text-[3.45rem] leading-[1.08] tracking-tight text-slate-900"><span className="block [text-wrap:balance]">{T.title1}</span><span className="block [text-wrap:balance]">{T.title2}</span></h2>
          <p className="mt-6 max-w-lg text-[17px] md:text-lg leading-relaxed text-slate-600 [text-wrap:pretty]">{T.sub}</p>
          <p className="mt-4 max-w-lg text-[17px] md:text-lg leading-relaxed text-slate-900 [text-wrap:pretty]">{T.far}</p>
          <div className="mt-8 hidden lg:flex flex-wrap items-center gap-x-5 gap-y-3">{start(`${MAIN} h-14 px-8 whitespace-nowrap`)}<span className="text-[15px] text-slate-500">{T.note}</span></div>
        </div>
        <div ref={box}>
          <div key={i} className="animate-fade-in">
            <DateCard night={night} me={{ name: d.common.me, avatar: HER }} them={{ name, avatar: HIM }} name={name} onAnswer={answer} shown heading="h3">
              <p className="mt-5 text-[16px] leading-relaxed text-slate-700">{T.done}</p>
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                {start(`${MAIN} w-full sm:w-auto`)}
                <button type="button" onClick={() => next((i + 1) % T.evenings.length)} className={QUIET}>{T.again}</button>
              </div>
            </DateCard>
          </div>
          <div className="mt-8 lg:hidden flex flex-col items-center gap-3 text-center">{!(mine && theirs) && start(`${MAIN} h-14 w-full`)}<span className="text-[15px] text-slate-500">{T.note}</span></div>
        </div>
      </div>
    </section>
  );
};

export default DateDemo;
