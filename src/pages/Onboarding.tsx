// The first minute picks up where the dating app stopped: four cards, dealt one at a time. How you met, day 1 (and what day that
// makes it), your names (unless the front page has them already), one line worth keeping. Nobody has signed up for anything yet:
// the last card lets them in (docs/one-tap.md), and the next screen asks that person out (src/components/InviteFirst.tsx).
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import BelluhOrb from '../components/BelluhOrb';
import Deck, { type DeckHandle, type DeckItem } from '../components/deck/Deck';
import Fit from '../components/deck/Fit';
import Lines from '../components/Lines';
import { Big } from '../lib/emoji3d';
import { belluh } from '../lib/belluhPresence';
import { dateKey, dayNumber, ground, localDate, TONES, type Tone } from '../lib/deck';
import { takeDayOne } from '../lib/dayOne';
import { keptTwo } from '../lib/two';
import { trackEvent } from '../services/analytics';
import { withSlots } from '../lib/withSlots';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/onboarding';
import oneTap from '../i18n/ui/oneTap';
import auth from '../i18n/ui/auth';
import start from '../i18n/ui/start';
import deck from '../i18n/ui/deck';
import twoUi from '../i18n/ui/two';

export type Met = 'app' | 'friends' | 'school' | 'out' | 'other';
export interface Began { /** Their own name, when it had to be asked */ me: string; name: string; line: string; one: Date | null; met: Met | null }
const WAYS: [Met, string][] = [['app', '💬'], ['friends', '👋'], ['school', '📚'], ['out', '☕'], ['other', '💞']];
type Step = 'met' | 'one' | 'name' | 'line';
const BIG_FIELD = 'w-full bg-transparent font-display text-[clamp(2.1rem,10cqh,3.4rem)] leading-[1.15] text-slate-900 placeholder:text-slate-400 placeholder:text-[clamp(1.35rem,6cqh,1.9rem)] focus:outline-none';
const STEPS: { id: Step; tone: Tone }[] = [{ id: 'met', tone: 'peach' }, { id: 'one', tone: 'rose' }, { id: 'name', tone: 'sky' }, { id: 'line', tone: 'butter' }];

interface Props {
  onComplete: (b: Began) => void | Promise<void>;
  /** Already known, from whoever invited them */
  partnerName?: string | null;
  /** What they're called, when that's known */
  me?: string | null;
  /** There's no account yet: a way in for those who have one, and what starting means */
  fresh?: { onBack: () => void; onLogin: () => void; onLegal: (type: 'tos' | 'privacy') => void; /** The last card is on its way out: the account can be made while it flies */ onLast: (me: string) => void };
}
const Onboarding: React.FC<Props> = ({ onComplete, partnerName, me, fresh }) => {
  const T = useUi(words), S = useUi(start), D = useUi(deck), O = useUi(oneTap), A = useUi(auth), W = useUi(twoUi);
  // Both names from the front page: there's nothing left to ask on that card
  const [two] = useState(() => (partnerName ? null : keptTwo())), [steps] = useState(() => (two && (me || two.me) ? STEPS.filter(s => s.id !== 'name') : STEPS));
  const { f, num } = useI18n();
  const [at, setAt] = useState(0);
  const [met, setMet] = useState<Met | null>(null);
  const [one, setOne] = useState(''), counted = useRef(false);
  useEffect(() => { if (counted.current) return; counted.current = true; const v = takeDayOne(); if (v) setOne(v); }, []);
  // Whoever invited them, or the name they put on the front page
  const [name, setName] = useState(() => partnerName ?? two?.them ?? '');
  const [mine, setMine] = useState(''), [askMe] = useState(() => !(me ?? two?.me));
  const [line, setLine] = useState('');
  const [idea, setIdea] = useState(0);
  const [busy, setBusy] = useState(false);
  const cards = useRef<DeckHandle>(null), kept = useRef<Began>({ me: '', name: '', line: '', one: null, met: null });
  const who = name.trim(), day = dayNumber(localDate(one)), step = steps[Math.min(at, steps.length - 1)];
  kept.current = { me: mine.trim() || two?.me || '', name: who, line: line.trim(), one: day ? localDate(one) : null, met };

  useEffect(() => { belluh.prefetch(); }, []);
  // The keyboard starts in the field once its card is on top (on a phone, only after they touch it)
  useEffect(() => { if (at && window.matchMedia('(hover: hover)').matches) setTimeout(() => document.getElementById(`start-${step.id}`)?.focus(), 60); }, [at]);
  useEffect(() => { if (step.id !== 'line' || line) return; const t = setInterval(() => setIdea(i => (i + 1) % T.placeholders.length), 3200); return () => clearInterval(t); }, [step.id, line, T]);

  const next = async (skipped: boolean) => {
    trackEvent('start_card', { card: step.id, skipped });
    if (at < steps.length - 1) { setAt(at + 1); return; }
    setAt(steps.length); setBusy(true);
    try { await onComplete({ ...kept.current, ...(skipped ? { line: '' } : {}) }); } finally { setBusy(false); }
  };
  const go = (way: 'left' | 'right') => { if (at === steps.length - 1) fresh?.onLast(kept.current.me); cards.current?.go(way); };
  const ready: Record<Step, boolean> = { met: !!met, one: !!day, name: !!who && (!askMe || !!mine.trim()), line: !!line.trim() };
  const skip: Record<Step, string | null> = { met: S.skip, one: S.skip, name: null, line: S.skip };
  const yes: Record<Step, string> = { met: T.continue, one: D.oneYes, name: T.continue, line: T.entry.keep };

  const face: Record<Step, React.ReactNode> = {
    met: (
      <div className="deck-face">
        <h2 className="font-display deck-title text-slate-900">{S.met}</h2>
        <div role="radiogroup" aria-label={S.met} className="mt-auto grid gap-2">
          {WAYS.map(([id, e]) => (
            <button key={id} type="button" role="radio" aria-checked={met === id} onClick={() => { setMet(id); setTimeout(() => cards.current?.go('right'), 260); }}
              className="deck-pick rounded-full pl-3.5 pr-5 flex items-center gap-3 text-left text-[16.5px] leading-tight font-semibold text-slate-900 transition-colors" style={{ background: met === id ? TONES.peach.bg : TONES.peach.soft }}>
              <Big e={e} size={34} className="shrink-0" /><span className="min-w-0">{S.ways[id]}</span>
            </button>
          ))}
        </div>
      </div>
    ),
    one: (
      <div className="deck-face">
        <h2 className="font-display deck-title text-slate-900"><label htmlFor="start-one">{D.oneTitle}</label></h2>
        <p className="deck-more mt-3">{S.one}</p>
        <div className="flex-1 min-h-0 flex items-center justify-center text-center overflow-hidden py-2">
          {day ? <div className="w-full h-full flex flex-col justify-center overflow-hidden"><Fit text={f(D.day, { n: num(day) })} max={82} min={34} one className="!leading-[1]" /></div> : <span className="deck-art !m-0 h-full"><Big e="🗓️" /></span>}
        </div>
        <input id="start-one" type="date" value={one} min="1950-01-01" max={dateKey(new Date())} onChange={e => setOne(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && day) cards.current?.go('right'); }}
          className="w-full h-[3.6rem] rounded-2xl px-4 text-[18px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900" style={{ background: TONES.rose.soft }} />
      </div>
    ),
    name: (
      <div className="deck-face">
        <h2 className="font-display deck-title text-slate-900"><label htmlFor="start-name">{T.partner.question}</label></h2>
        <div className="flex-1 min-h-0 flex flex-col justify-center gap-[clamp(.5rem,4cqh,1.75rem)]">
          <input id="start-name" type="text" value={name} maxLength={40} autoComplete="off" autoCapitalize="words" enterKeyHint={askMe ? 'next' : 'done'} placeholder={T.partner.placeholder} onChange={e => { setName(e.target.value); belluh.key(); }}
            onKeyDown={e => { if (e.key !== 'Enter' || e.nativeEvent.isComposing || !who) return; if (askMe && !mine.trim()) document.getElementById('start-me')?.focus(); else cards.current?.go('right'); }} className={BIG_FIELD} />
          {askMe && <label className="block"><span className="block text-[16px] font-semibold" style={{ color: TONES.sky.ink }}>{O.you}</span>
            <input id="start-me" type="text" value={mine} maxLength={40} autoComplete="given-name" autoCapitalize="words" enterKeyHint="done" placeholder={W.you} onChange={e => { setMine(e.target.value); belluh.key(); }} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && ready.name) cards.current?.go('right'); }} className={BIG_FIELD} />
          </label>}
        </div>
      </div>
    ),
    line: (
      <div className="deck-face">
        <h2 className="font-display deck-title text-slate-900"><label htmlFor="start-line">{who ? f(S.line, { name: who }) : S.lineNoName}</label></h2>
        <textarea id="start-line" value={line} maxLength={600} placeholder={T.placeholders[idea]} onChange={e => { setLine(e.target.value); belluh.key(); }}
          className="flex-1 min-h-0 mt-5 w-full resize-none rounded-[1.6rem] p-5 text-[19px] leading-[1.45] text-slate-900 placeholder:text-slate-400 focus:outline-none" style={{ background: TONES.butter.soft }} />
        <p className="mt-4 flex items-start gap-2 text-[14px] leading-snug text-slate-500"><Lock size={15} className="shrink-0 mt-0.5" /><span>{T.entry.onlyYou}</span></p>
      </div>
    ),
  };
  const items: DeckItem[] = steps.slice(at).map(s => ({ id: s.id, label: s.id === 'met' ? S.met : s.id === 'one' ? D.oneTitle : s.id === 'name' ? T.partner.question : S.lineNoName, face: face[s.id], ...(ready[s.id] ? { right: { label: yes[s.id], run: () => void next(false) } } : {}), ...(skip[s.id] ? { left: { label: skip[s.id]!, run: () => void next(true) } } : {}) }));

  const legal = (type: 'tos' | 'privacy', text: string) => <button type="button" onClick={() => fresh?.onLegal(type)} className="underline underline-offset-2 hover:text-slate-900">{text}</button>;

  return (
    <div data-app data-testid="onboarding" className="min-h-[100dvh] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-16 lg:px-20 xl:px-32 transition-[background-color] duration-500 overflow-hidden" style={{ background: ground(step.tone) }}>
      <header className="w-full max-w-[33rem] mx-auto px-6 pt-[max(1.35rem,env(safe-area-inset-top))] lg:max-w-none lg:p-0">
        <div className="flex items-center justify-between h-[46px]"><span className="flex items-center">
          {(at > 0 || fresh) && at < steps.length && <button type="button" onClick={() => (at ? setAt(at - 1) : fresh?.onBack())} aria-label={A.back} className="w-12 h-12 -ml-3.5 flex items-center justify-center text-slate-900 hover:opacity-65"><ArrowLeft size={24} /></button>}
          <span className="font-display text-[1.75rem] leading-none text-slate-900">Belluh</span></span>{fresh && at === 0 ? <button type="button" onClick={fresh.onLogin} className="lg:hidden h-12 -mr-2 px-2 text-[16px] font-semibold text-slate-900">{A.logIn}</button> : <span className="lg:hidden"><BelluhOrb size={46} thinking={busy} /></span>}</div>
        <h1 className="hidden lg:block mt-10 font-display text-slate-900 text-[clamp(3.4rem,5.6vw,5.6rem)] leading-[.98] !tracking-[-0.03em] [text-wrap:balance]"><Lines text={S.headline} /></h1>
        {fresh && <p className={`hidden lg:block mt-8 text-[17px] text-slate-800 transition-opacity ${at ? 'opacity-0' : ''}`} {...(at ? { inert: '' } : {})}>{A.haveAccount} <button type="button" onClick={fresh.onLogin} className="font-semibold text-slate-900 underline decoration-2 underline-offset-[5px] hover:opacity-65">{A.logIn}</button></p>}
      </header>
      <main className="w-full max-w-[33rem] mx-auto lg:max-w-none flex-1 lg:flex-none flex flex-col px-6 lg:px-0 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:h-[100dvh] lg:max-h-[54rem] lg:justify-center lg:py-10">
        {at < steps.length ? <>
          <div className="relative flex-1 min-h-[22rem] max-h-[36rem]"><Deck ref={cards} items={items} className="absolute inset-0" /></div>
          <div className="pt-[2.35rem]">
            {/* Picking how they met is the answer, so that card needs no button; what starting means is said there instead */}
            {step.id === 'met' ? <div className="min-h-[3.625rem] flex items-center justify-center">{fresh && <p className="text-center text-[13.5px] leading-snug text-slate-700 [text-wrap:balance]">{withSlots(O.agree, { terms: legal('tos', A.terms), privacy: legal('privacy', A.privacy) })}</p>}</div>
              : <button type="button" disabled={!ready[step.id]} onClick={() => go('right')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black disabled:!bg-white/55 disabled:!text-slate-500 disabled:!opacity-100">{yes[step.id]}</button>}
            <div className="h-12 flex items-center justify-center">{skip[step.id] && <button type="button" onClick={() => go('left')} className="h-12 px-5 text-[15.5px] font-semibold text-slate-700 hover:text-slate-900">{skip[step.id]}</button>}</div>
            <p className="sr-only" role="status">{f(S.step, { n: at + 1, total: steps.length })}</p>
          </div>
        </> : <div className="flex-1 flex flex-col items-center justify-center text-center" role="status"><BelluhOrb size={104} thinking /><p className="mt-7 font-display text-[2rem] leading-[1.1] text-slate-900">{T.entry.keeping}</p></div>}
      </main>
    </div>
  );
};

export default Onboarding;
