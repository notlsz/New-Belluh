// Making one (docs/plot-twist.md): two names, the quiz that comes ready, and a thumb held down until it's time to let go. Then it's on its way,
// and this same screen watches it land.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/ask';
import twist from '../../i18n/ui/twist';
import { Big } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { nameFrom } from '../../lib/invite';
import { keptTwo, setTwo } from '../../lib/two';
import { asks } from '../../lib/ask/api';
import { dropAsk, keepAsk, type Sent } from '../../lib/ask/keep';
import { AFTER, afters, askHash, EAT, eats, eveningsFrom, firstChoice, firstEvenings, HOURS, newKey, seal, shuffled, type Ask, type Choice } from '../../lib/ask/quiz';
import { webOrigin } from '../../lib/address';
import { trackEvent } from '../../services/analytics';
import { GROUND, useEvening } from './Quiz';
import Watch from './Watch';

type Step = 'who' | 'quiz' | 'hold' | 'watch';
const FIELD = 'w-full h-[4.4rem] rounded-[1.6rem] bg-white px-6 font-display text-[1.8rem] leading-none text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-[3px] focus:ring-slate-900', HOLD = 1500;

const Maker: React.FC<{ open?: Sent | null; onClose: () => void; onStart: () => void }> = ({ open, onClose, onStart }) => {
  const T = useUi(words), Q = useUi(twist), { f, lang, country, at } = useI18n(), E = useEvening();
  const [step, setStep] = useState<Step>(open ? 'watch' : 'who'), [sent, setSent] = useState<Sent | null>(open ?? null), [them, setThem] = useState(''), [me, setMe] = useState(''), [note, setNote] = useState<string | null>(null);
  const [choice, setChoice] = useState<Choice>(() => firstChoice(country, lang)), [days, setDays] = useState<[string, string]>(() => firstEvenings(new Date())), [hour, setHour] = useState(19), all = eveningsFrom(new Date());
  useEffect(() => { const t = keptTwo(); if (t) { setMe(t.me); setThem(t.them); } }, []);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  const a = nameFrom(me), b = nameFrom(them), ask: Ask = { by: a, to: b, days, hour, ...choice };

  // Left with the server as soon as there's a thumb near the button, so that letting go is instant. Changed afterwards, it's another one.
  const ready = useRef<{ of: string; made: Promise<Sent | null> } | null>(null);
  const prepare = (): Promise<Sent | null> => {
    const of = JSON.stringify(ask); if (ready.current?.of === of) return ready.current.made;
    const old = ready.current; void old?.made.then(s => { if (s) void asks.drop(s.id, s.owner); });
    const made = (async () => { const key = newKey(), r = await asks.leave(await seal(ask, key, 'ask'), lang); return r.data ? { id: r.data.id, key, owner: r.data.owner, ask, at: Date.now() } : null; })();
    ready.current = { of, made }; void made.then(s => { if (!s && ready.current?.of === of) ready.current = null; }); return made;
  };
  useEffect(() => { if (step === 'hold') void prepare(); }, [step]);
  const linkOf = (s: Sent) => `${webOrigin()}${at('/quiz')}${askHash(s.id, s.key)}`;
  /** Out through the phone's own share sheet, or onto the clipboard. False: they closed it again. */
  const pass = async (s: Sent): Promise<boolean> => {
    const url = linkOf(s);
    try { if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { await navigator.share({ text: T.text, url }); return true; } } catch (e) { if ((e as Error)?.name === 'AbortError') return false; }
    try { await navigator.clipboard.writeText(`${T.text} ${url}`); setNote(f(T.copied, { name: s.ask.to })); } catch { setNote(url); } return true;
  };

  // ---------- The hold ----------
  const [held, setHeld] = useState(0), [state, setState] = useState<'rest' | 'down' | 'full' | 'short' | 'going' | 'failed' | 'waiting'>('rest'), down = useRef(0), frame = useRef(0), beat = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const press = (e: React.SyntheticEvent) => {
    e.preventDefault(); if (state === 'going' || down.current) return; void prepare(); down.current = performance.now(); beat.current = 0; setState('down');
    const tick = (now: number) => { if (!down.current) return; const p = Math.min(1, (now - down.current) / HOLD); setHeld(p); if (now - beat.current > 420 - p * 260) { beat.current = now; buzz(9 + Math.round(p * 16)); } if (p >= 1) setState(s => (s === 'down' ? 'full' : s)); frame.current = requestAnimationFrame(tick); };
    frame.current = requestAnimationFrame(tick);
  };
  const release = async () => {
    if (!down.current) return; const long = performance.now() - down.current >= HOLD; down.current = 0; cancelAnimationFrame(frame.current);
    if (!long) { setHeld(0); setState('short'); return; }
    await go();
  };
  const go = async () => {
    setState('going'); buzz([20, 40, 90]); const s = await prepare(); if (!s) { setHeld(0); setState('failed'); return; }
    setTwo({ me: a, them: b }); keepAsk(s); setSent(s); if (!(await pass(s))) { setHeld(0); setState('waiting'); return; }
    trackEvent('ask_sent'); setStep('watch');
  };

  const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black disabled:!bg-white/60 disabled:!text-slate-500 disabled:!opacity-100', TITLE = 'font-display text-slate-900 text-[clamp(2.3rem,10.5vw,3.9rem)] leading-[1] [text-wrap:balance] [word-break:auto-phrase]', SUB = 'mt-3 text-[17px] md:text-[18.5px] leading-[1.42] text-slate-800 [text-wrap:pretty]';
  const ground = { who: '#cfe9f3', quiz: '#fdf2a0', hold: '#ffc3df', watch: '#cfe9f3' }[step], back = () => (step === 'quiz' ? setStep('who') : step === 'hold' ? (setState('rest'), setHeld(0), setStep('quiz')) : onClose());
  const set = <K extends 'eat' | 'after'>(k: K, i: 0 | 1, v: Choice[K][0]) => setChoice(c => { const x = [...c[k]] as Choice[K]; if (x[1 - i] === v) x[1 - i] = x[i]; x[i] = v as any; return { ...c, [k]: x }; });
  /** A tile that is also the phone's own list */
  const tile = (n: number, i: 0 | 1, e: string, name: string, sub: string, value: string, options: [string, string][], change: (v: string) => void, id: string) => (
    <label key={id} className="relative min-w-0 rounded-[1.5rem] px-3 py-3 min-h-[5.9rem] flex flex-col items-center justify-center text-center cursor-pointer focus-within:ring-[3px] focus-within:ring-slate-900" style={{ background: GROUND[n][i] }}>
      <Big e={e} size={sub ? 34 : 40} /><span className="mt-1 max-w-full font-display text-[1.25rem] leading-[1.08] text-slate-900 [overflow-wrap:anywhere]">{name}</span>{sub && <span className="text-[14px] font-semibold text-slate-700">{sub}</span>}
      <select value={value} onChange={x => change(x.target.value)} aria-label={name} data-testid={id} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer">{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </label>
  );
  const row = (n: number, kids: React.ReactNode) => <div className="relative grid grid-cols-2 gap-2.5">{kids}<span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900 text-white font-display text-[1rem] leading-none px-2.5 pt-1.5 pb-2">{Q.or}</span></div>;

  return (
    <div role="dialog" aria-modal="true" aria-label={T.docTitle} data-testid="maker" data-step={step} className="fixed inset-0 z-[120] font-sans text-slate-900 transition-[background-color] duration-500 overflow-hidden" style={{ background: ground }}>
      {step === 'hold' && <div aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: `${held * 100}%`, background: '#ff8fc0' }} />}
      <header className="absolute z-20 inset-x-0 top-0 h-[4rem] px-2 flex items-center justify-between">
        {step === 'quiz' || step === 'hold' ? <button type="button" onClick={back} aria-label={T.prev} className="w-12 h-12 flex items-center justify-center hover:opacity-65"><ArrowLeft size={24} /></button> : <span className="w-12" />}
        <button type="button" onClick={onClose} aria-label={T.close} className="w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      </header>
      {step === 'who' && (
        <form className="absolute inset-0 overflow-y-auto" onSubmit={e => { e.preventDefault(); if (a && b) { trackEvent('ask_named'); setStep('quiz'); } }}>
          <div className="min-h-full w-full max-w-[29rem] mx-auto px-5 pt-[4.4rem] pb-[max(1.2rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
            <h1 className={TITLE}>{T.who}</h1><p className={SUB}>{T.whoB}</p>
            <label className="block mt-8"><span className="block mb-2 text-[16px] font-semibold">{T.them}</span><input id="ask-them" value={them} onChange={e => setThem(e.target.value.slice(0, 24))} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="next" onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !a) { e.preventDefault(); document.getElementById('ask-me')?.focus(); } }} className={FIELD} /></label>
            <label className="block mt-4"><span className="block mb-2 text-[16px] font-semibold">{T.me}</span><input id="ask-me" value={me} onChange={e => setMe(e.target.value.slice(0, 24))} autoComplete="given-name" autoCapitalize="words" spellCheck={false} enterKeyHint="go" className={FIELD} /></label>
            <button type="submit" disabled={!a || !b} className={`${DARK} mt-7`} data-testid="ask-next">{T.next}</button>
            <p className="mt-4 text-center text-[13.5px] leading-snug text-slate-700 [text-wrap:balance]">{T.safe}</p>
          </div>
        </form>
      )}
      {step === 'quiz' && (
        <div className="absolute inset-0 overflow-y-auto"><div className="min-h-full w-full max-w-[29rem] mx-auto px-5 pt-[4.4rem] pb-[max(1.2rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
          <h1 className={TITLE}>{T.quiz}</h1><p className={SUB}>{f(T.quizB, { name: b })}</p>
          <div className="mt-6 rounded-[2rem] bg-white p-2.5 grid gap-2.5">
            {row(0, ([0, 1] as const).map(i => tile(0, i, EAT[choice.eat[i]], Q.eat[choice.eat[i]], '', choice.eat[i], eats.map(x => [x, Q.eat[x]]), v => set('eat', i, v as any), `eat-${i}`)))}
            {row(1, ([0, 1] as const).map(i => tile(1, i, AFTER[choice.after[i]], Q.after[choice.after[i]], '', choice.after[i], afters.map(x => [x, Q.after[x]]), v => set('after', i, v as any), `after-${i}`)))}
            {row(2, ([0, 1] as const).map(i => tile(2, i, i ? '🌇' : '🗓️', E.short(days[i]), E.date(days[i]), days[i], all.map(d => [d, `${E.short(d)}, ${E.date(d)}`]), v => setDays(x => (x[1 - i] === v ? [x[1], x[0]] : i ? [x[0], v] : [v, x[1]])), `day-${i}`)))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button type="button" onClick={() => { setChoice(c => shuffled(c)); buzz(12); }} className="h-12 -ml-1 px-1 inline-flex items-center gap-2.5 text-[16.5px] font-semibold hover:opacity-65" data-testid="shuffle"><Big e="🎲" size={30} />{T.shuffle}</button>
            <label className="relative h-12 inline-flex items-center text-[16.5px] font-semibold underline decoration-2 underline-offset-[5px] cursor-pointer">{f(T.at, { time: E.clock(hour) })}<select value={hour} onChange={e => setHour(+e.target.value)} aria-label={E.clock(hour)} data-testid="hour" className="absolute inset-0 w-full opacity-0 cursor-pointer">{HOURS.map(h => <option key={h} value={h}>{E.clock(h)}</option>)}</select></label>
          </div>
          <button type="button" onClick={() => setStep('hold')} className={`${DARK} mt-5`} data-testid="ask-looks">{T.looks}</button>
        </div></div>
      )}
      {step === 'hold' && (
        <div className="absolute inset-0 w-full max-w-[29rem] mx-auto px-5 pt-[4.4rem] pb-[max(1.4rem,env(safe-area-inset-bottom))] flex flex-col text-center select-none" style={{ WebkitTouchCallout: 'none' }}>
          <h1 className={`${TITLE} min-h-[2em] flex items-end justify-center`} aria-live="polite">{state === 'full' ? T.letGo : state === 'short' ? T.longer : state === 'failed' ? T.failed : T.hold}</h1>
          <p className={`${SUB} min-h-[3em]`}>{f(T.holdB, { name: b })}</p>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            {state === 'waiting' ? <Big e="💌" className="w-[min(12rem,28vh)] aspect-square" /> : <button type="button" onPointerDown={press} onPointerUp={() => void release()} onPointerCancel={() => { down.current = 0; cancelAnimationFrame(frame.current); setHeld(0); setState('rest'); }} onContextMenu={e => e.preventDefault()}
              onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(e); }} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); void release(); } }} disabled={state === 'going'} aria-label={T.press} data-testid="hold" data-full={state === 'full' || undefined}
              className="ask-heart rounded-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-slate-900 touch-none" style={{ ['--beat' as any]: `${(1.05 - held * 0.72).toFixed(2)}s`, ['--grow' as any]: (1 + held * 0.34).toFixed(3) }}><span className="block"><Big e="💗" className="w-[min(15rem,34vh)] aspect-square pointer-events-none" /></span></button>}
          </div>
          <div className="h-[3.7rem] flex items-center justify-center">{state === 'waiting' ? <button type="button" onClick={() => void go()} className={DARK} data-testid="send-it">{T.send}</button> : <p className="text-[17px] font-semibold">{state === 'full' || state === 'going' ? '\u00a0' : T.press}</p>}</div>
        </div>
      )}
      {step === 'watch' && sent && <Watch sent={sent} note={note} onSeen={() => setNote(null)} onResend={() => void pass(sent)} onGone={() => { dropAsk(sent.id); onClose(); }} onStart={onStart} />}
    </div>
  );
};
export default Maker;
