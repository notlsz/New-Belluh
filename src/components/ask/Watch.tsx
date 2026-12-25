// Watching it land (docs/plot-twist.md): what whoever asked sees while the other one plays. Each tap gets its own moment, even when several come
// at once, and the tab says so when the page is behind something else.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/ask';
import twist from '../../i18n/ui/twist';
import Fit from '../deck/Fit';
import { Big } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { asks, nextLook, type Seen } from '../../lib/ask/api';
import { dropAsk, type Sent } from '../../lib/ask/keep';
import { AFTER, EAT, picksFrom, small, unseal, type Picks } from '../../lib/ask/quiz';
import { trackEvent } from '../../services/analytics';
import Dated from './Dated';
import { useEvening } from './Quiz';

const GROUNDS = ['#cfe9f3', '#fdf2a0', '#ffdcb2', '#ffc3df', '#dfd5fc', '#bdeee0', '#f7a8d3', '#f7a8d3'];

const Watch: React.FC<{ sent: Sent; note?: string | null; /** Somebody opened it, so what to do with the link is no longer news */ onSeen?: () => void; onResend: () => void; onGone: () => void; onStart: () => void }> = ({ sent, note, onSeen, onResend, onGone, onStart }) => {
  const T = useUi(words), Q = useUi(twist), { f, num, lang } = useI18n(), E = useEvening(), { ask, id, key, owner } = sent, name = ask.to;
  const [seen, setSeen] = useState<Seen | null>(null), [picks, setPicks] = useState<Picks>({ p: [] }), [shown, setShown] = useState(-1), [closed, setClosed] = useState(false), [sure, setSure] = useState(false), first = useRef(true);
  useEffect(() => {
    let off = false, t = 0, last = '', now: Seen | null = null; const began = Date.now();
    const look = async () => {
      if (off) return;
      if (!document.hidden || !now?.answer) { const r = await asks.look(id, owner); if (off) return; if (r.status === 404) { setClosed(true); return; } if (r.data) { now = r.data; if (now.picks && now.picks !== last) { last = now.picks; const p = picksFrom(await unseal(last, key, 'picks')); if (p && !off) setPicks(p); } setSeen(now); if (now.answer) return; } }
      t = window.setTimeout(look, document.hidden ? 12_000 : nextLook(now, Date.now() - began));
    };
    void look(); const back = () => { if (!document.hidden && !now?.answer) { clearTimeout(t); void look(); } }; document.addEventListener('visibilitychange', back);
    return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [id]);
  // 0 not opened, 1 opened, 2 started, 3 to 5 each answer, 6 they know, 7 after "Maybe", 8 answered
  const to = !seen ? -1 : seen.answer ? 8 : seen.maybes ? 7 : seen.step >= 5 ? 6 : seen.step ? seen.step + 1 : seen.opened ? 1 : 0;
  useEffect(() => {
    if (to < 0 || shown === to) return;
    // Coming back to it later: straight to where it is
    if (first.current) { first.current = false; setShown(to); return; }
    const next = shown + 1 === 7 && to === 8 && !seen?.maybes ? 8 : shown + 1, t = window.setTimeout(() => { setShown(next); buzz(next >= 6 ? [40, 60, 90] : [18, 60, 18]); }, shown <= 0 ? 60 : 950); return () => clearTimeout(t);
  }, [to, shown]);
  const eat = picks.p[0] !== undefined ? ask.eat[picks.p[0]] : null, then = picks.p[1] !== undefined ? ask.after[picks.p[1]] : null, day = picks.p[2] !== undefined ? ask.days[picks.p[2]] : null;
  const beats: { e: string; t: string; b: string }[] = [
    { e: '👀', t: T.w0, b: T.w0b }, { e: '😳', t: f(T.w1, { name }), b: T.w1b }, { e: '🫣', t: f(T.w2, { name }), b: T.w2b },
    { e: eat ? EAT[eat] : '🫣', t: eat ? f(T.picked, { name, x: small(Q.eat[eat], lang) }) : f(T.w2, { name }), b: T.pickedB }, { e: then ? AFTER[then] : '🫣', t: then ? f(T.picked, { name, x: small(Q.after[then], lang) }) : f(T.w2, { name }), b: T.thenB },
    { e: '🗓️', t: day ? f(T.free, { name, day: E.short(day) }) : f(T.w2, { name }), b: T.freeB }, { e: '🤯', t: f(T.knows, { name }), b: T.knowsB }, { e: '🏃', t: f(T.chase, { name }), b: T.chaseB },
  ];
  const at = Math.max(0, Math.min(shown, 7)), beat = beats[at], done = shown >= 8 && !!seen?.answer;
  // The tab tells it too, for whoever is pretending to work
  useEffect(() => { const was = document.title; return () => { document.title = was; }; }, []);
  useEffect(() => { if (shown > 0) document.title = done ? (seen!.answer === 'yes' ? `💗 ${f(T.yes, { name })}` : T.no) : `${beat.e} ${beat.t}`; }, [shown, done]);
  useEffect(() => { if (shown >= 1) onSeen?.(); }, [shown >= 1]);
  useEffect(() => { if (done) trackEvent('ask_answered', { yes: seen!.answer === 'yes' }); }, [done]);

  if (closed) return <Middle ground="#dfd5fc" e="🔐" title={T.closed} body={T.closedB}><button type="button" onClick={() => { dropAsk(id); onGone(); }} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{T.done}</button></Middle>;
  if (done && seen!.answer === 'yes') return <div className="absolute inset-0" style={{ background: '#f7a8d3' }}><Dated id={id} sealKey={key} owner={owner} ask={ask} picks={picks} side={0} fresh again={seen!.again} onStart={onStart} /></div>;
  if (done) return <Middle ground="#dfd5fc" e="🫂" title={T.no} body={T.noB} testid="said-no"><button type="button" onClick={() => { dropAsk(id); onGone(); }} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{T.done}</button></Middle>;
  return (
    <Middle ground={GROUNDS[at]} key={at} e={beat.e} title={beat.t} body={beat.b} testid="watch" beat={at >= 6} at={shown}>
      {/* What's been said so far, in the order it was */}
      <div className="h-14 flex items-center justify-center gap-3" aria-hidden="true">{[eat && EAT[eat], then && AFTER[then], day && '🗓️'].slice(0, Math.max(0, at - 2)).map((e, i) => (e ? <Big key={i} e={e} size={44} /> : null))}</div>
      <p className="min-h-[1.5rem] pb-2 text-[15px] font-semibold leading-snug text-slate-900" role="status">{note}</p>
      <button type="button" onClick={onResend} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid="resend">{T.resend}</button>
      <button type="button" onClick={async () => { if (!sure) { setSure(true); return; } await asks.drop(id, owner); dropAsk(id); onGone(); }} className="h-12 px-4 text-[15.5px] font-semibold text-slate-900 hover:opacity-65" data-testid="take-back">{sure ? T.sure : T.back}</button>
      <p className="sr-only">{num(at)}</p>
    </Middle>
  );
};
export default Watch;

/** One thing said in the middle of the screen, and what can be done about it at the bottom */
export const Middle: React.FC<{ ground: string; e: string; title: string; body?: string; children?: React.ReactNode; testid?: string; beat?: boolean; at?: number }> = ({ ground, e, title, body, children, testid, beat, at }) => (
  <div className="absolute inset-0 transition-[background-color] duration-500" style={{ background: ground }} data-testid={testid} data-at={at}>
    <div className="h-full w-full max-w-[29rem] mx-auto px-5 pt-[4.4rem] pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col text-center text-slate-900">
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center ask-in" aria-live="polite">
        <Big e={e} className={`w-[min(11rem,24vh)] aspect-square ${beat ? 'quiz-beat' : ''}`} />
        <div className="mt-6 w-full h-[min(13rem,27vh)] flex flex-col justify-start"><Fit text={title} max={78} min={30} whole as="h2" className="!leading-[1.02] text-center [text-wrap:balance]" /></div>
        {body && <p className="mt-2 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance]">{body}</p>}
      </div>
      {children}
    </div>
  </div>
);
