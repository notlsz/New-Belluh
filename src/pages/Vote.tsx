// belluh.com/vote?v=...: who's the better half? A friend taps one side and the line between the two moves to where the taps
// are. Then it's their turn: what do you two look like as one? Whoever put it up sees the same page, and what happens to it.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/half';
import deckUi from '../i18n/ui/deck';
import DragonflyMark from '../components/DragonflyMark';
import { sentences } from '../components/Lines';
import Phrased from '../components/Phrased';
import { buzz } from '../lib/buzz';
import { Big } from '../lib/emoji3d';
import { cameFrom, isVote, votes, type VoteView } from '../lib/half/api';
import { SHEET, type Told } from '../lib/half/half';
import { dropVote, holdOwes, myVotes, toldVote } from '../lib/half/keep';
import { unpack } from '../lib/half/pack';
import { PAIRS } from '../lib/half/poster';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { openHalf } from '../lib/half/open';
import { hasSession } from '../site/routes';

const Vote: React.FC<{ onGetStarted: () => void }> = ({ onGetStarted }) => {
  const T = useUi(words), K = useUi(deckUi), { f, num, lang, tag } = useI18n();
  const [id, setId] = useState<string | null>(null), [v, setV] = useState<VoteView | null>(null), [state, setState] = useState<'loading' | 'ready' | 'gone' | 'failed' | 'down'>('loading'), [picked, setPicked] = useState<0 | 1 | null>(null), [sure, setSure] = useState(false);
  const L = useRef<HTMLSpanElement>(null), R = useRef<HTMLSpanElement>(null), [cuts, setCuts] = useState<HTMLCanvasElement[]>([]);
  const load = async (x: string) => {
    setState('loading'); const r = await votes.see(x);
    if (r.status === 404) { setState('gone'); return; }
    if (!r.data) { setState('failed'); return; }
    try {
      const [a, b] = await unpack(r.data.picture, 2); [a, b].forEach(c => { c.className = 'block h-full w-full'; }); setCuts([a, b]); setV(r.data); setPicked(r.data.mine); setState('ready');
    } catch { setState('failed'); }
  };
  useEffect(() => {
    const x = new URLSearchParams(window.location.search).get('v');
    if (!isVote(x)) { setState('gone'); return; }
    setId(x); cameFrom(x); trackEvent('vote_opened'); void load(x);
  }, []);
  useEffect(() => { if (state === 'ready' && cuts.length === 2) { L.current?.replaceChildren(cuts[0]); R.current?.replaceChildren(cuts[1]); } }, [state, cuts]);
  // The others go on tapping while it's looked at
  useEffect(() => {
    if (!id || state !== 'ready' || !v?.open) return;
    let off = false, t = 0; const ask = async () => { if (off) return; if (!document.hidden) { const r = await votes.see(id); if (!off && r.data) setV(x => (x ? { ...x, taps: r.data!.taps, open: r.data!.open } : x)); } t = window.setTimeout(ask, 15_000); };
    t = window.setTimeout(ask, 15_000); return () => { off = true; clearTimeout(t); };
  }, [id, state, v?.open]);

  const mine = id ? myVotes().find(x => x.v === id) : undefined, pair = PAIRS[v?.pair ?? 0] ?? PAIRS[0], all = v ? v.taps[0] + v.taps[1] : 0;
  const shown = !!v && (picked !== null || !v.open || !!mine);
  // The first few taps move the line a little and a crowd moves it all the way, which still leaves room for a name
  const share = v && shown ? (v.taps[0] + 2) / (all + 4) : 0.5, seam = Math.round((0.5 + (share - 0.5) * 0.32) * 1000) / 10;
  const win: 0 | 1 | null = v && v.taps[0] !== v.taps[1] ? (v.taps[1] > v.taps[0] ? 1 : 0) : null;
  const [copied, setCopied] = useState(false);
  const send = async () => {
    const url = window.location.href;
    try { if (navigator.share) { await navigator.share({ text: T.textVote, url }); return; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${T.textVote} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 2400); } catch { /* the address bar has it */ }
  };
  const tap = async (side: 0 | 1) => {
    if (!id || !v?.open || picked !== null) return;
    setPicked(side); buzz(14); trackEvent('vote_cast');
    setV(x => (x ? { ...x, taps: [x.taps[0] + (side ? 0 : 1), x.taps[1] + (side ? 1 : 0)] } : x));
    const r = await votes.tap(id, side); if (r.data?.taps) setV(x => (x ? { ...x, taps: r.data!.taps, open: r.data!.open } : x));
  };
  const make = () => { trackEvent('vote_to_half'); openHalf(); }, plan = () => { rememberCta('half-date'); if (v) holdOwes(win === null ? '' : v.names[win ? 0 : 1]); if (id) toldVote(id); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const down = async () => { if (!id) return; if (!sure) { setSure(true); return; } const r = await votes.down(id, mine?.owner); if (r.data || r.status === 404) { dropVote(id); setState('down'); } };
  const say = (t: Told | null) => (t?.own ?? (t?.n !== undefined ? T.tells[t.n] : '') ?? ''), stop = /^(ja|zh)/.test(lang) ? '。' : '. ';

  const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', BIG = 'font-display text-[clamp(2.1rem,9.4vw,4rem)] leading-[1] tracking-[-.028em] [text-wrap:balance] [word-break:auto-phrase]';
  const head = !v ? K.better : !v.open ? (win === null ? (all ? K.tie : T.none) : f(K.wins, { name: v.names[win] })) : picked !== null ? f(K.youSay, { name: v.names[picked] }) : K.better;
  /** "in 5 hours", as the reader's language says it */
  const soon = () => { const m = Math.max(1, Math.round((Date.parse(v!.closes) - Date.now()) / 60_000)); try { return new Intl.RelativeTimeFormat(tag, { numeric: 'always' }).format(m >= 60 ? Math.round(m / 60) : m, m >= 60 ? 'hour' : 'minute'); } catch { return ''; } };
  const under = !v ? T.stake : !v.open ? (win === null ? '' : f(K.owes, { name: v.names[win ? 0 : 1] })) : shown ? [f(T.taps, { n: num(all) }), all ? (win === null ? T.even : f(T.ahead, { name: v.names[win] })) : ''].filter(Boolean).join(stop).replace(/([^.。!！])$/, `$1${stop.trim()}`) : T.stake;
  /** The two of them stand as tall as there's room for, under the crown once there is one */
  const tall = v && !v.open && win !== null ? 'min(88cqh, 172cqw)' : 'min(100cqh, 172cqw)';
  const cut = Math.max(SHEET.chin + 60, Math.min(SHEET.h, (v?.ends ?? 1) * SHEET.h - 46)) / SHEET.h;

  if (state === 'gone' || state === 'failed' || state === 'down') return (
    <main className="min-h-[100svh] flex flex-col items-center justify-center px-6 text-center font-sans text-slate-900" style={{ background: `linear-gradient(90deg, ${pair[0]} 50%, ${pair[1]} 50%)` }}>
      <h1 className={BIG}>{state === 'gone' ? T.gone : state === 'down' ? T.isDown : T.failed}</h1>
      <div className="mt-8 w-full max-w-[22rem]"><button type="button" onClick={state === 'failed' && id ? () => void load(id) : make} className={DARK}>{state === 'failed' ? T.retry : K.halfYes}</button></div>
    </main>
  );
  const side = (i: 0 | 1, ref: React.RefObject<HTMLSpanElement>) => (
    <button type="button" key={i} disabled={!v!.open || picked !== null} onClick={() => void tap(i)} aria-label={`${v!.names[i]}. ${say(v!.told[i])}`} aria-pressed={picked === i} data-testid={`side-${i}`}
      className={`absolute inset-y-0 ${i ? 'left-1/2' : 'right-[calc(50%_-_1px)]' /* a pixel under the other half: no color between them */} w-1/2 focus-visible:outline focus-visible:outline-[4px] focus-visible:-outline-offset-4 focus-visible:outline-slate-900 transition-[filter,opacity] duration-500 ${picked !== null && picked !== i ? 'opacity-90' : ''}`}>
      <span ref={ref} className={`absolute bottom-0 block overflow-hidden transition-transform duration-500 ease-out ${i ? 'left-0 origin-bottom-left' : 'right-0 origin-bottom-right'} ${picked === i ? 'scale-[1.035]' : ''}`} style={{ height: `calc(${tall} / ${cut.toFixed(3)})`, aspectRatio: `${SHEET.w / 2} / ${SHEET.h}`, marginBottom: `calc(${tall} / ${cut.toFixed(3)} * ${(cut - 1).toFixed(3)})` }} />
    </button>
  );
  // The question is on screen before the picture is, in the place it stays
  return (
    <main className="relative h-[100svh] min-h-[36rem] overflow-hidden flex flex-col font-sans text-slate-900 transition-colors duration-500" style={{ background: pair[1] }} data-testid={v ? 'vote' : 'vote-coming'} data-open={v?.open}>
      <div className="absolute inset-y-0 left-0 transition-[width,background-color] duration-700 ease-out" style={{ width: `${seam}%`, background: pair[0] }} />
      <header className="relative shrink-0 h-[3.6rem] flex items-center justify-center"><button type="button" onClick={() => go('/')} className="flex items-center gap-1.5" aria-label={T.home}><DragonflyMark size={22} rippleOnMount={false} className="mark-ink" /><span className="font-display text-[24px] leading-none">Belluh</span></button></header>
      <div className="relative shrink-0 px-5 pt-1 text-center" aria-live="polite"><h1 key={head} className={`${BIG} animate-fade-in`}>{v ? <Phrased text={head} /> : head}</h1><p className="mt-2.5 text-[17px] lg:text-[19px] font-medium leading-[1.38] [text-wrap:balance]">{sentences(under).map((x, i) => <React.Fragment key={i}><span className="inline-block">{x}</span>{' '}</React.Fragment>)}{shown && v?.open && <><br />{f(T.closes, { when: soon() })}</>}</p></div>
      {v && <><div className="relative flex-1 min-h-0 mt-3 overflow-hidden animate-fade-in"><div className="absolute inset-0 [container-type:size] transition-transform duration-700 ease-out" style={{ transform: `translateX(${(seam - 50).toFixed(2)}%)` }}>{side(0, L)}{side(1, R)}{!v.open && win !== null && <span aria-hidden className="vote-crown its-on" style={{ [win ? 'left' : 'right']: '50%', rotate: `${win ? 9 : -9}deg`, bottom: `calc(${tall} / ${cut.toFixed(3)} * ${(cut - v.top - 0.055).toFixed(3)})` }}><Big e="👑" className="w-full h-full" /></span>}</div></div>
      <div className="relative shrink-0 grid pt-3.5 transition-[grid-template-columns] duration-700 ease-out" style={{ gridTemplateColumns: `${seam}% ${100 - seam}%` }}>
        {([0, 1] as const).map(i => <div key={i} className={`min-w-0 ${i ? 'pl-3.5 pr-5 lg:text-left' : 'pl-5 pr-3 lg:text-right'}`}><p className="font-display text-[1.6rem] leading-[1.1] truncate">{v.names[i]}</p><p className="mt-1 text-[15px] lg:text-[17px] font-semibold leading-[1.32] [text-wrap:pretty] [overflow-wrap:anywhere]"><Phrased text={say(v.told[i])} /></p></div>)}
      </div>
      <div className="relative shrink-0 w-full max-w-[27rem] mx-auto px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
        {mine && v.open ? <button type="button" onClick={() => void send()} className={DARK}>{copied ? T.copied : T.sendLink}</button> : mine ? <><button type="button" onClick={plan} className={DARK}>{K.planIt}</button><p className="mt-2.5 text-[14.5px] leading-snug [text-wrap:balance]">{T.planSub}</p></>
          : shown ? <><p className="mb-2.5 text-[16.5px] font-semibold leading-snug [text-wrap:balance]">{T.yours}</p><button type="button" onClick={make} className={DARK} data-testid="make-yours">{K.halfYes}</button></>
          : <div className="grid grid-cols-2 gap-2.5">{([0, 1] as const).map(i => <button key={i} type="button" onClick={() => void tap(i)} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid={`name-${i}`}>{v.names[i]}</button>)}</div>}
        <button type="button" onClick={() => void down()} className="mt-1 h-10 px-3 text-[13.5px] font-medium text-slate-800 hover:opacity-65">{sure ? T.downSure : T.down}</button>
      </div></>}
    </main>
  );
};
export default Vote;
