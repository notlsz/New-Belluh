// Jinx, played (docs/jinx.md): five taps, and either it's sealed until the other one plays, or it opens, one line after another.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/jinx';
import twist from '../../i18n/ui/twist';
import datesUi from '../../i18n/ui/dates';
import Burst from '../Burst';
import Fit from './Fit';
import { Big } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { AFTER, EAT } from '../../lib/ask/quiz';
import { colorOf } from '../../lib/colors';
import { TONES } from '../../lib/deck';
import { FIVE, firstOf, hearts, jinxOf, same, score, type JinxDay, type JinxPick } from '../../lib/jinx';
import { webOrigin } from '../../lib/address';
import { jinx } from '../../services/jinx';
import { trackEvent } from '../../services/analytics';

interface One { id: string; name: string; avatar: string; color: string | null }
const PAIRS: [string, string][] = [['#fdf2a0', '#ffc3df'], ['#beebf1', '#dfd5fc']];
/** What's said about a score, five to none */
export const jinxWord = (T: { all: string; most: string; some: string; few: string; none: string }, n: number): string => [T.none, T.few, T.few, T.some, T.most, T.all][n];

const Jinx: React.FC<{ me: One; them: One; day: string; now: JinxDay | null; onState: (x: JinxDay) => void; onClose: () => void; say: (t: string, k?: 'success' | 'error') => void }> = ({ me, them, day, now, onState, onClose, say }) => {
  const T = useUi(words), Q = useUi(twist), D = useUi(datesUi), { f, num, date } = useI18n(), five = jinxOf(day), first = firstOf(me.id, them.id), two = first ? [me, them] : [them, me];
  const [picks, setPicks] = useState<JinxPick[]>([]), [chosen, setChosen] = useState<JinxPick | null>(null), [state, setState] = useState<JinxDay | null>(now), [failed, setFailed] = useState(false), [open, setOpen] = useState(0), box = useRef<HTMLDivElement>(null), timers = useRef<number[]>([]);
  const later = (g: () => void, ms: number) => { timers.current.push(window.setTimeout(g, ms)); }; useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  const send = async (p: JinxPick[]) => { setFailed(false); const r = await jinx.play(day, p, them.id); if (!r?.mine) { setFailed(true); return; } trackEvent('jinx_played', { both: !!r.theirs }); setState(r); onState(r); buzz(r.theirs ? [30, 50, 90] : 20); };
  const at = picks.length, playing = !state?.mine && at < FIVE;
  const pick = (i: JinxPick) => { if (chosen !== null) return; setChosen(i); buzz(14); const p = [...picks, i]; later(() => { setChosen(null); setPicks(p); if (p.length === FIVE) void send(p); }, calm() ? 200 : 430); };
  const mine = state?.mine, theirs = state?.theirs, hit = mine && theirs ? same(mine, theirs) : null, n = mine && theirs ? score(mine, theirs) : 0;
  // They play while this is open: it opens by itself
  useEffect(() => { if (!mine || theirs) return; let off = false; const t = window.setInterval(async () => { if (document.hidden) return; const r = await jinx.day(day, them.id); if (!off && r?.theirs) { setState(r); onState(r); buzz([30, 50, 90]); } }, 6000); return () => { off = true; clearInterval(t); }; }, [!!mine, !!theirs]);
  useEffect(() => { if (!hit || open > FIVE) return; const t = window.setTimeout(() => { setOpen(o => o + 1); if (open < FIVE) buzz(hit[open] ? [16, 40, 30] : 8); }, calm() ? 0 : open ? 620 : 350); return () => clearTimeout(t); }, [!!hit, open]);

  const answer = (i: number, p: JinxPick): { e?: string; face?: One; name: string } => { const q = five[i]; return q.kind === 'who' ? { face: two[p], name: two[p].name } : q.kind === 'eat' ? { e: EAT[q.two[p]], name: Q.eat[q.two[p]] } : { e: AFTER[q.two[p]], name: Q.after[q.two[p]] }; };
  const ask = (i: number) => { const q = five[i]; return q.kind === 'who' ? T.who[q.n] : T.which; };
  const share = async (text: string, ok: string) => { try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text); say(ok); } catch { say(text); } };
  // Whoever says it first is owed a kiss. The other one may have been quicker: then that's what it says.
  const [calling, setCalling] = useState(false), call = async () => { if (calling || !state) return; setCalling(true); const by = await jinx.call(day, them.id); setCalling(false); if (!by) { say(D.failed, 'error'); return; } const x = { ...state, called: by }; setState(x); onState(x); trackEvent('jinx_called', { won: by === 'me' }); buzz(by === 'me' ? [24, 40, 24, 40, 60] : 12); window.dispatchEvent(new Event('belluh:refresh')); };
  const today = date(new Date(`${day}T12:00:00`), { month: 'long', day: 'numeric' }), here = webOrigin().replace(/^https?:\/\//, '');
  const ground = hit ? '#fde9a9' : mine || at >= FIVE ? '#dfd5fc' : '#ffffff', DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black';
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.name} data-app data-testid="jinx" data-at={playing ? at : hit ? 'open' : mine ? 'sealed' : 'sending'} className="fixed inset-0 z-[115] font-sans text-slate-900 focus:outline-none transition-[background-color] duration-500 animate-fade-in overflow-hidden" style={{ background: ground }}>
      <button type="button" onClick={onClose} aria-label={D.close} className="absolute z-20 top-[max(.5rem,env(safe-area-inset-top))] right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      {playing ? (
        <div className="jinx-play">
          <div className="jinx-ask">
            <p className="text-[15px] font-semibold text-slate-600">{num(at + 1)} / {num(FIVE)}</p>
            <div key={at} className="flex-1 min-h-0 w-full mt-1 flex flex-col justify-center ask-in"><Fit text={ask(at)} max={68} min={26} as="h2" whole className="!leading-[1.04] text-center [text-wrap:balance]" /></div>
            <p className="text-[15px] leading-snug text-slate-600 min-h-[1.4rem]">{at === 0 ? T.tap : ''}</p>
          </div>
          <div className="jinx-two" key={`t${at}`} data-pick={chosen ?? undefined}>
            {([0, 1] as const).map(i => { const x = answer(at, i); return (
              <button key={i} type="button" disabled={chosen !== null} onClick={() => pick(i)} data-testid={`jinx-${i}`} className="quiz-half" style={{ background: x.face ? colorOf(x.face.color)?.bg ?? (x.face.id === me.id ? TONES.sky.bg : TONES.rose.bg) : PAIRS[at === 1 ? 0 : 1][i] }}>
                <span className="quiz-in">{x.face ? <img src={x.face.avatar} alt="" draggable={false} className="jinx-face" /> : <Big e={x.e!} className="jinx-art" />}<span className="jinx-name font-display">{x.name}</span></span>
              </button>); })}
          </div>
        </div>
      ) : hit ? (
        <div className="absolute inset-0 overflow-y-auto">
          {open > FIVE && n >= 4 && <Burst emoji={n === 5 ? ['💗', '💥', '🎉', '✨'] : ['💗', '✨']} n={n === 5 ? 80 : 40} />}
          <div className="min-h-full w-full max-w-[29rem] mx-auto px-5 pt-[max(3.6rem,calc(env(safe-area-inset-top)+3rem))] pb-[max(1.4rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
            <div className={`text-center ${open > FIVE ? 'jinx-flip' : 'invisible'}`} aria-live="polite">{open > FIVE && <span className="sr-only">{T.name}. </span>}<h2 className="font-display text-[clamp(2.8rem,14vw,4.6rem)] leading-[.98]" data-testid="jinx-score">{f(T.of, { n: num(n), all: num(FIVE) })}</h2><p className="mt-1.5 text-[17.5px] font-semibold leading-snug">{jinxWord(T, n)}{(state?.run ?? 0) > 1 ? ` ${f(T.run, { n: num(state!.run) })}.` : ''}</p></div>
            <ol className="mt-6 grid gap-2">
              {five.map((_, i) => { const a = answer(i, mine![i]), b = answer(i, theirs![i]), yes = hit[i], up = open > i; return (
                <li key={i} data-hit={up ? yes : undefined} className={`rounded-[1.5rem] pl-4 pr-3 py-3 min-h-[4.7rem] flex items-center gap-3 transition-colors duration-300 ${up && yes ? 'bg-white' : 'bg-white/55'}`}>
                  <span className="flex-1 min-w-0"><span className="block text-[16px] font-semibold leading-snug [text-wrap:balance]">{ask(i)}</span><span className={`block mt-0.5 text-[15px] leading-snug text-slate-700 ${up ? '' : 'invisible'}`}>{yes ? <b className="font-semibold text-slate-900">{T.jinx} </b> : null}{yes ? a.name : T.talk}</span></span>
                  <span className={`shrink-0 flex items-center gap-1 ${up ? 'jinx-flip' : 'opacity-0'}`}>{(yes ? [a] : [a, b]).map((x, k) => x.face ? <img key={k} src={x.face.avatar} alt={x.name} className={`${yes ? 'w-[3.1rem] h-[3.1rem]' : 'w-10 h-10'} rounded-full object-cover`} /> : <Big key={k} e={x.e!} size={yes ? 50 : 38} />)}</span>
                </li>); })}
            </ol>
            {open > FIVE && n > 0 && <div className="mt-4 min-h-[3.625rem] flex items-center justify-center jinx-flip" aria-live="polite">{state?.called ? <p className="text-center text-[17px] font-semibold leading-snug [text-wrap:balance]" data-testid="jinx-called" data-by={state.called}>{f(state.called === 'me' ? T.first : T.late, { name: them.name })}</p> : <button type="button" disabled={calling} onClick={() => void call()} className="deck-btn w-full !text-[1.35rem] font-display bg-[#ff5fa2] text-slate-900 hover:bg-[#ff74ae]" data-testid="jinx-call">{T.jinx}</button>}</div>}
            <div className="mt-5 grid grid-cols-2 gap-2.5"><button type="button" onClick={() => void share(`${f(T.shareText, { date: today, n: num(n), all: num(FIVE) })}\n${hearts(mine!, theirs!)}\n${here}`, T.copied)} className="deck-btn w-full bg-white hover:bg-slate-50" data-testid="jinx-share">{T.share}</button><button type="button" onClick={onClose} className={DARK} data-testid="jinx-done">{T.done}</button></div>
            <p className="mt-3 text-center text-[15px] leading-snug text-slate-700">{T.tomorrow}</p>
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 w-full max-w-[29rem] mx-auto px-5 pb-[max(1.4rem,env(safe-area-inset-bottom))] flex flex-col text-center">
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center ask-in" role="status">
            <Big e={mine ? '🔐' : '💗'} className={`w-[min(11rem,26vh)] aspect-square ${mine ? '' : 'quiz-beat'}`} />
            <h2 className="mt-6 font-display text-[clamp(2.5rem,12vw,4rem)] leading-[1] [text-wrap:balance]">{failed ? D.failed : mine ? T.locked : ''}</h2>
            <p className="mt-3 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance] min-h-[1.5rem]">{mine ? f(T.lockedBody, { name: them.name }) : ''}</p>
          </div>
          {failed ? <button type="button" onClick={() => void send(picks)} className={DARK}>{T.retry}</button> : mine ? <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={() => void share(`${T.nudge} ${webOrigin()}`, f(T.told, { name: them.name }))} className="deck-btn w-full bg-white hover:bg-slate-50" data-testid="jinx-nudge">{f(T.tell, { name: them.name })}</button><button type="button" onClick={onClose} className={DARK} data-testid="jinx-done">{T.done}</button></div> : null}
        </div>
      )}
    </div>
  );
};
export default Jinx;
