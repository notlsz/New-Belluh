// The quiz a crush gets: which would you rather, which would you rather, which evening. Then the answers fall into place. It fills whatever box
// it's in, a phone or a corner of the front page, and only says what was tapped; where that goes is up to whoever shows it (docs/plot-twist.md).
// "Maybe" runs away. Yes and no never do, are the same size, and take one tap.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/twist';
import Fit from '../deck/Fit';
import Phrased from '../Phrased';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { Big } from '../../lib/emoji3d';
import { AFTER, dayOf, EAT, evening, eveningsFrom, small, type Ask, type Picks } from '../../lib/ask/quiz';

export type Stage = 'hi' | 'q' | 'sum' | 'twist' | 'date' | 'when';
/** Two colors a question; the seam between them is where you decide */
export const GROUND: [string, string][] = [['#fdf2a0', '#ffc3df'], ['#beebf1', '#dfd5fc'], ['#bdeee0', '#ffdcb2']];
const HOT = '#f7a8d3';

/** "Friday", and "Friday, January 8 at 7 PM" */
export function useEvening() {
  const { date, tag } = useI18n();
  return {
    short: (day: string) => date(dayOf(day), { weekday: 'long' }), date: (day: string) => date(dayOf(day), { month: 'short', day: 'numeric' }),
    clock: (hour: number) => { const d = new Date(2027, 0, 8, hour); return new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit' }).format(d).replace(/:00(?=\s?[AP]M)/i, ''); },
    long: (day: string, hour: number) => date(new Date(dayOf(day).setHours(hour, 0, 0, 0)), { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(/:00(?=\s?[AP]M)/i, ''),
  };
}
/** "Ramen, then a long walk" */
export function useDateName() {
  const T = useUi(words), { f, lang } = useI18n();
  return (a: Ask, p: Picks) => f(T.then, { a: T.eat[a.eat[p.p[0] ?? 0]], b: small(T.after[a.after[p.p[1] ?? 0]], lang) });
}

const Quiz: React.FC<{
  ask: Ask; /** Already some of the way: they closed the page and came back */ from?: Picks | null; startAt?: Stage;
  onStep?: (step: number, maybes: number, picks: Picks) => void; onAnswer: (yes: boolean, picks: Picks) => void;
  /** Whoever asked is looking right now */ live?: boolean; busy?: boolean; /** On the front page, where nobody is really asked */ demo?: React.ReactNode;
}> = ({ ask, from, startAt = 'hi', onStep, onAnswer, live, busy, demo }) => {
  const T = useUi(words), { f, num, lang } = useI18n(), E = useEvening(), nameOf = useDateName();
  const [stage, setStage] = useState<Stage>(startAt), [picks, setPicks] = useState<Picks>(from ?? { p: [] }), [chosen, setChosen] = useState<0 | 1 | null>(null), [left, setLeft] = useState(10), [runs, setRuns] = useState(0), [spot, setSpot] = useState<[number, number]>([0, 0]);
  const box = useRef<HTMLDivElement>(null), timers = useRef<number[]>([]), say = useRef(onStep); say.current = onStep;
  const later = useCallback((f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, calm() ? Math.min(ms, 500) : ms)); }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const at = picks.p.length, asking = stage === 'q' && at < 3;
  // Ten seconds, and nothing happens when they're up: it only says to stop thinking
  useEffect(() => { if (stage !== 'q' || left <= 0) return; const t = window.setTimeout(() => setLeft(n => n - 1), 1000); return () => clearTimeout(t); }, [stage, left]);
  const reveal = useCallback((p: Picks) => {
    setStage('sum'); buzz([18, 90, 18, 90, 18, 90, 26]);
    later(() => { setStage('twist'); buzz([60, 40, 120]); }, 1500); later(() => { setStage('date'); say.current?.(5, 0, p); }, 2750);
  }, [later]);
  useEffect(() => { if (from && from.p.length >= 3 && startAt === 'q') reveal(from); }, []);
  const go = () => { setStage('q'); say.current?.(1, 0, picks); buzz(12); };
  const pick = (i: 0 | 1) => {
    if (!asking || chosen !== null) return;
    const p: Picks = { ...picks, p: [...picks.p, i] }; setChosen(i); buzz(16); say.current?.(1 + p.p.length, 0, p);
    later(() => { setChosen(null); setPicks(p); if (p.p.length === 3) reveal(p); }, 640);
  };
  const run = (e: React.SyntheticEvent) => {
    e.preventDefault(); e.stopPropagation(); if (runs >= 7) return;
    const n = runs + 1, r = box.current?.getBoundingClientRect(), wide = (r?.width ?? 320) * 0.31, high = Math.min((r?.height ?? 600) * 0.34, 300), away = spot[0] >= 0 ? -1 : 1;
    setRuns(n); setSpot(n >= 7 ? [away * (r?.width ?? 400), -high * 0.7] : [away * wide * (0.45 + Math.random() * 0.55), -high * (0.08 + Math.random() * 0.92)]); buzz(8); say.current?.(5, n, picks);
  };
  const answer = (yes: boolean, p = picks) => { if (!busy) { buzz(yes ? [30, 50, 30, 50, 120] : 10); onAnswer(yes, p); } };

  if (stage === 'hi') return (
    <div className="quiz" data-stage="hi" style={{ background: GROUND[0][0] }}>
      <div className="quiz-page">
        <Big e="👀" className="quiz-top" now={!demo} />
        <div className="flex-1 min-h-0 w-full flex flex-col justify-center"><Fit text={f(T.hi, { by: ask.by })} max={84} min={30} as="h2" whole className="!leading-[1.02] text-center [text-wrap:balance]" /></div>
        <p className="quiz-small mt-4">{f(T.hiBody, { by: ask.by })}</p>
        <button type="button" onClick={go} className="deck-btn w-full mt-6 bg-slate-900 text-white hover:bg-black" data-testid="quiz-go">{T.go}</button>
      </div>
    </div>
  );
  if (stage === 'q' || (stage === 'sum' && at < 3)) {
    const n = Math.min(at, 2), two: { e: string; name: string; tag?: string }[] = n === 0 ? ask.eat.map(x => ({ e: EAT[x], name: T.eat[x] })) : n === 1 ? ask.after.map(x => ({ e: AFTER[x], name: T.after[x] })) : ask.days.map((d, i) => ({ e: i ? '🌇' : '🗓️', name: E.short(d), tag: E.date(d) }));
    return (
      <div className="quiz" data-stage="q" data-n={n + 1}>
        <div className="quiz-two" key={n} data-pick={chosen ?? undefined}>
          {two.map((x, i) => (
            <button key={i} type="button" onClick={() => pick(i as 0 | 1)} disabled={chosen !== null} className="quiz-half" style={{ background: GROUND[n][i] }} data-testid={`pick-${i}`}>
              <span className="quiz-in"><Big e={x.e} className="quiz-art" /><span className="quiz-name font-display">{x.name}</span>{x.tag && <span className="quiz-tag">{x.tag}</span>}</span>
            </button>
          ))}
          {chosen === null && <span className="quiz-or font-display" aria-hidden="true"><span>{T.or}</span></span>}
        </div>
        <p className="quiz-clock" role="timer" aria-hidden="true" data-out={left <= 0 || undefined}>{left > 0 ? num(left) : T.gut}</p>
      </div>
    );
  }
  const art = [EAT[ask.eat[picks.p[0] ?? 0]], AFTER[ask.after[picks.p[1] ?? 0]], '🗓️'];
  if (stage === 'sum') return (
    <div className="quiz quiz-count" data-stage="sum"><div className="quiz-page justify-center">
      <div className="quiz-three" aria-hidden="true">{art.map((e, i) => <Big key={i} e={e} style={{ animationDelay: `${i * 110}ms` }} />)}</div>
      <p className="mt-8 font-display text-center text-[clamp(1.8rem,8.5cqw,3rem)] leading-tight" role="status">{T.sum}</p>
    </div></div>
  );
  if (stage === 'twist') return <div className="quiz quiz-shake" data-stage="twist" style={{ background: HOT }}><div className="quiz-page justify-center"><div className="quiz-slam w-full h-[56cqh] flex flex-col justify-center"><Fit text={T.twist} max={190} min={44} whole className="!leading-[.95] text-center" /></div></div></div>;
  if (stage === 'when') return (
    <div className="quiz" data-stage="when" style={{ background: GROUND[2][0] }}><div className="quiz-page !pb-0">
      <h2 className="font-display text-center text-[clamp(2rem,9.5cqw,3.4rem)] leading-[1.02] [text-wrap:balance] pt-3">{T.which}</h2>
      <div className="mt-6 flex-1 min-h-0 w-full overflow-y-auto grid grid-cols-2 gap-2.5 content-start pb-6">
        {eveningsFrom(new Date(), 14).filter(d => !ask.days.includes(d)).map(d => <button key={d} type="button" disabled={busy} onClick={() => answer(true, { ...picks, day: d })} data-day={d} className="min-h-[4.6rem] rounded-[1.5rem] bg-white px-4 py-3 text-left hover:bg-slate-50"><span className="block font-display text-[1.35rem] leading-tight text-slate-900">{E.short(d)}</span><span className="block text-[15px] font-semibold text-slate-600">{E.date(d)}</span></button>)}
      </div>
    </div></div>
  );
  const word = T.maybes[Math.min(runs, 3) % T.maybes.length], day = evening(ask, picks);
  return (
    <div ref={box} className="quiz" data-stage="date" style={{ background: HOT }}>
      <div className="quiz-page quiz-date">
        <p className="quiz-rise text-center font-semibold text-[clamp(1.05rem,4.9cqw,1.5rem)] leading-snug [text-wrap:balance]">{T.planned}</p>
        <div className="quiz-with w-full h-[15cqh] min-h-[3.4rem] flex flex-col justify-center"><Fit text={f(T.withBy, { by: ask.by })} max={110} min={30} whole className="!leading-[1] text-center" /></div>
        <div className="flex-1 min-h-0" />
        <div className="quiz-ticket w-full max-w-[25rem] mx-auto">
          <div className="flex items-center justify-center gap-[4cqw]" aria-hidden="true">{art.slice(0, 2).map((e, i) => <Big key={i} e={e} className="quiz-pair" style={{ transform: `rotate(${i ? 8 : -8}deg)` }} />)}</div>
          <p className="mt-[1.6cqh] font-display text-center text-[clamp(1.45rem,6.7cqw,2.2rem)] leading-[1.06] [text-wrap:balance]"><Phrased text={nameOf(ask, picks)} /></p>
          <p className="mt-[1cqh] text-center text-[clamp(.98rem,4.2cqw,1.2rem)] font-semibold leading-snug text-slate-800 [text-wrap:balance]">{E.long(day, ask.hour)}</p>
        </div>
        <div className="flex-1 min-h-0" />
        {live && !demo && <p className="quiz-live text-center text-[15px] font-semibold leading-snug pb-2 [text-wrap:balance]" role="status"><Big e="💓" size={24} className="quiz-beat !inline-block align-middle mr-2" />{f(T.live, { by: ask.by })}</p>}
        <div className="quiz-ask w-full max-w-[25rem] mx-auto">
          <p className="font-display text-center text-[clamp(1.7rem,7.6cqw,2.5rem)] leading-tight">{T.ask}</p>
          {/* It can't be caught, and it can't be the answer, so a screen reader isn't sent after it */}
          <div className="relative h-[3.25rem] mt-2" aria-hidden="true"><button type="button" tabIndex={-1} onPointerEnter={e => { if (e.pointerType === 'mouse') run(e); }} onPointerDown={run} onClick={e => e.preventDefault()} data-testid="maybe" className="quiz-maybe" style={{ transform: `translate(-50%, 0) translate(${spot[0]}px, ${spot[1]}px) rotate(${runs ? (spot[0] > 0 ? 7 : -7) : 0}deg)` }}>{word}</button></div>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <button type="button" disabled={busy} onClick={() => answer(false)} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid="say-no">{T.no}</button>
            <button type="button" disabled={busy} onClick={() => answer(true)} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="say-yes">{T.yes}</button>
          </div>
          {demo ? <div className="h-11" /> : <div className="h-11 flex items-center justify-center"><button type="button" disabled={busy} onClick={() => setStage('when')} className="h-11 px-4 text-[15.5px] font-semibold text-slate-900 hover:opacity-65" data-testid="say-when">{T.another}</button></div>}
        </div>
      </div>
    </div>
  );
};
export default Quiz;
