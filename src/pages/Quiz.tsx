// belluh.com/quiz#...: the page behind the link (docs/plot-twist.md). It says who it's from and that they see what's picked, and then it's three
// questions. Whoever answers never needs an account, and a no is one tap, kind, and the end of it.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/ask';
import DragonflyMark from '../components/DragonflyMark';
import BelluhOrb from '../components/BelluhOrb';
import QuizView from '../components/ask/Quiz';
import Dated from '../components/ask/Dated';
import { Middle } from '../components/ask/Watch';
import { asks, cameByQuiz, type Again } from '../lib/ask/api';
import { madeHere } from '../lib/ask/keep';
import { askFrom, askHash, askIn, picksFrom, seal, unseal, type Ask, type Picks } from '../lib/ask/quiz';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

type State = 'opening' | 'play' | 'yes' | 'no' | 'closed' | 'broken' | 'mine';
const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', WHITE = 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50';

const Quiz: React.FC<{ onGetStarted: () => void }> = ({ onGetStarted }) => {
  const T = useUi(words), { f, at } = useI18n();
  const [state, setState] = useState<State>('opening'), [ask, setAsk] = useState<Ask | null>(null), [picks, setPicks] = useState<Picks | null>(null), [live, setLive] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), [fresh, setFresh] = useState(false), [again, setAgain] = useState<Again>(null);
  const link = useRef<{ id: string; key: string } | null>(null), trying = useRef(false), step = useRef({ n: 0, maybes: 0, sealed: undefined as string | undefined }), line = useRef<Promise<unknown>>(Promise.resolve());
  const open = async (pretend = false) => {
    const l = askIn(window.location.hash); if (!l) { window.location.replace(at('/crush')); return; } link.current = l;
    // Sent from here: they're looking at their own
    const own = madeHere(l.id); if (own && !pretend) { setAsk(own.ask); setState('mine'); return; }
    if (own) { trying.current = true; setAsk(own.ask); setPicks({ p: [] }); setState('play'); return; }
    setState('opening'); const r = await asks.open(l.id); if (r.status === 404) { setState('closed'); return; } if (!r.data) { setState('broken'); return; }
    if (r.data.answer === 'no') { setState('closed'); return; }
    const x = askFrom(await unseal(r.data.sealed, l.key, 'ask')); if (!x) { setState('closed'); return; }
    const p = picksFrom(await unseal(r.data.picks, l.key, 'picks')); setAsk(x); setPicks(p ?? { p: [] }); setLive(r.data.live); setAgain(r.data.again ?? null); step.current.n = r.data.step; cameByQuiz(); trackEvent('quiz_opened'); setState(r.data.answer === 'yes' && p?.p.length === 3 ? 'yes' : 'play');
  };
  useEffect(() => { void open(); const on = () => void open(); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  /** One after another, so a late one never arrives before an early one */
  const tell = () => { const l = link.current; if (!l || trying.current) return; line.current = line.current.then(async () => { const s = step.current, r = await asks.step(l.id, s.n, s.maybes, s.sealed); if (r.data) setLive(r.data.live); }).catch(() => {}); };
  const onStep = async (n: number, maybes: number, p: Picks) => { const l = link.current; if (!l) return; const sealed = p.p.length ? await seal(p, l.key, 'picks') : undefined; step.current = { n: Math.max(step.current.n, n), maybes: Math.max(step.current.maybes, maybes), sealed: sealed ?? step.current.sealed }; tell(); };
  // Still here, and is the other one?
  useEffect(() => { if (state !== 'play') return; const t = window.setInterval(() => { if (!document.hidden && step.current.n) tell(); }, 9000); return () => clearInterval(t); }, [state]);
  const answer = async (yes: boolean, p: Picks) => {
    const l = link.current; if (!l || busy) return; if (trying.current) { trying.current = false; setState('mine'); return; }
    setBusy(true); setNote(null); await line.current; const r = await asks.say(l.id, yes, await seal(p, l.key, 'picks')); setBusy(false);
    if (r.status === 404) { setState('closed'); return; } if (!r.data?.answer) { setNote(T.broken); return; }
    setPicks(p); trackEvent('quiz_answered', { yes: r.data.answer === 'yes' }); if (r.data.answer === 'yes') setFresh(true); setState(r.data.answer);
  };
  const start = () => { rememberCta('quiz'); if (hasSession()) window.location.assign('/'); else onGetStarted(); }, make = () => { go('/crush'); };
  return (
    <main className="fixed inset-0 overflow-hidden font-sans text-slate-900" style={{ background: state === 'yes' ? '#f7a8d3' : '#fdf2a0' }} data-testid="quiz-page" data-state={state}>
      {state !== 'play' && <header className="absolute z-20 inset-x-0 top-0 h-[4rem] flex items-center justify-center pointer-events-none"><button type="button" onClick={() => go('/')} className="pointer-events-auto flex items-center gap-1.5" aria-label="Belluh"><DragonflyMark size={22} rippleOnMount={false} className="mark-ink" /><span className="font-display text-[24px] leading-none">Belluh</span></button></header>}
      {state === 'opening' && <div className="absolute inset-0 flex items-center justify-center" role="status"><BelluhOrb size={88} thinking /></div>}
      {state === 'play' && ask && <QuizView ask={ask} from={picks} startAt={picks?.p.length ? 'q' : 'hi'} onStep={(n, m, p) => void onStep(n, m, p)} onAnswer={(y, p) => void answer(y, p)} live={live} busy={busy} />}
      {state === 'play' && note && <p role="alert" className="absolute z-30 inset-x-5 top-5 rounded-2xl bg-slate-900 text-white text-center text-[15.5px] font-semibold px-5 py-3.5">{note}</p>}
      {state === 'yes' && ask && picks && link.current && <Dated id={link.current.id} sealKey={link.current.key} ask={ask} picks={picks} side={1} fresh={fresh} again={again} onStart={start} />}
      {state === 'no' && ask && <Middle ground="#dfd5fc" e="🫂" title={T.okNo} body={f(T.okNoB, { by: ask.by })} testid="ok-no" />}
      {state === 'closed' && <Middle ground="#dfd5fc" e="🔐" title={T.closed} body={T.closedB} testid="closed"><button type="button" onClick={make} className={DARK}>{T.docTitle}</button></Middle>}
      {state === 'broken' && <Middle ground="#dfd5fc" e="🫣" title={T.broken}><button type="button" onClick={() => void open()} className={DARK}>{T.retry}</button></Middle>}
      {state === 'mine' && ask && link.current && <Middle ground="#cfe9f3" e="👀" title={T.mine} testid="mine"><div className="grid gap-2.5"><button type="button" onClick={() => { const l = link.current!; window.location.assign(`${at('/crush')}${askHash(l.id, l.key)}`); }} className={DARK}>{T.see}</button><button type="button" onClick={() => void open(true)} className={WHITE}>{T.tryIt}</button></div></Middle>}
    </main>
  );
};
export default Quiz;
