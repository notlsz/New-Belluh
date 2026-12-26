// One drawing a day for the two of them (docs/draw-me.md): the day says what it's called and whether there's a catch, ten seconds do the rest. It
// stays under its cloth until both have drawn; then the two of them come off at once, and hang in the museum.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/draw';
import Easel from './Easel';
import Phrased from '../Phrased';
import { Framed } from './Framed';
import { Paper } from './Paper';
import { Plaque, PlaqueForm } from './Plaque';
import { Finish, Hall } from './Make';
import { passOn } from '../../lib/passOn';
import Unveil, { DARK, HEAD, usePosting, usePrint, WHITE } from './Unveil';
import { buzz } from '../../lib/buzz';
import { webOrigin } from '../../lib/address';
import { commissionOf, type DrawDay, type Row } from '../../lib/draw/day';
import { keepUnveiled, roomsOf, wasUnveiled, type One } from '../../lib/draw/who';
import type { Drawing } from '../../lib/draw/ink';
import { quoteFrom, type Room, type Work } from '../../lib/draw/work';
import { useSold } from '../../lib/draw/useSold';
import { museum } from '../../services/museum';
import { belluhAgent } from '../../services/belluhAgent';
import { trackEvent } from '../../services/analytics';

/** What a day's work is called; the first of all is only them, and has no title */
export function useTitle(): (r: Pick<Row, 'prompt' | 'work'> | { prompt: number | null; work: Pick<Work, 'muse'> }) => string { const T = useUi(words), { f } = useI18n(); return r => (r.prompt ? f(T.prompts[r.prompt] ?? '', { name: r.work.muse }) : ''); }

const Daily: React.FC<{ me: One; them: One; day: string; now: DrawDay | null; onState: (x: DrawDay) => void; onClose: () => void; /** To the wall they hang on, unless that's where this was opened */ onMuseum?: () => void }> = ({ me, them, day, now, onState, onClose, onMuseum }) => {
  const T = useUi(words), { f, num } = useI18n(), titleOf = useTitle(), names = useMemo(() => ({ me: me.name, them: them.name }), [me.name, them.name]), rooms = roomsOf(me, them), box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<DrawDay | null>(now), [drawing, setDrawing] = useState<Drawing | null>(null), [tries, setTries] = useState(1), [quote, setQuote] = useState(''), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), [lost, setLost] = useState(false), hour = useRef(12);
  const put = (x: DrawDay) => { setState(x); onState(x); };
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  const load = async () => { setLost(false); const r = await museum.day(day, them.id, names); if (r) put(r); else setLost(true); };
  useEffect(() => { if (!state) void load(); }, []);
  const mine = state?.mine ?? null, theirs = state?.theirs ?? null;
  // They draw while this is open: it opens by itself
  useEffect(() => { if (!mine || theirs) return; let off = false; const t = window.setInterval(async () => { if (document.hidden) return; const r = await museum.day(day, them.id, names); if (!off && r?.theirs) { buzz([30, 50, 90]); put(r); } }, 6000); return () => { off = true; clearInterval(t); }; }, [!!mine, !!theirs]);

  useSold(!!mine && !!theirs && mine.price === null, async () => (await museum.day(day, them.id, names))?.mine?.price ?? null, price => { if (state?.mine) { buzz([20, 40, 90]); put({ ...state, mine: { ...state.mine, price } }); } });

  // Whoever draws first says which picture it is, for a day that starts at another hour where the other one is
  const plan = commissionOf(day, !!state?.any), prompt = state?.prompt ?? plan.prompt, rule = prompt ? plan.rule === 'plain' && !state?.any ? commissionOf(day, true).rule : plan.rule : 'plain', title = titleOf({ prompt, work: { muse: them.name } }) || f(T.of, { name: them.name });
  const work = (): Work | null => (drawing ? { drawing, quote: quoteFrom(quote), muse: them.name, artist: me.name, tries, hour: hour.current } : null);
  const hang = async () => {
    const w = work(); if (!w || busy) return; setBusy(true); setNote(null); const r = await museum.keep(day, prompt, w, them.id, names); setBusy(false); if (!r?.mine) { setNote(T.failed); return; }
    trackEvent('drawing_hung', { both: !!r.theirs, prompt }); buzz(r.theirs ? [30, 50, 90] : 20); put(r); void belluhAgent.drew(day).catch(() => {});
  };
  const tell = async () => { const r = await passOn(T.nudge, `${webOrigin()}/?tab=draw`); if (r && r !== 'shared') setNote(r === 'copied' ? f(T.told, { name: them.name }) : r); };
  const buy = async (i: number) => { if (!theirs || !state) return; put({ ...state, theirs: { ...theirs, price: i } }); if (await museum.buy(theirs, me.id, them.id, i)) void belluhAgent.drew(day, 'bought').catch(() => {}); };
  const X1 = <button type="button" onClick={onClose} aria-label={T.close} className="absolute z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>;
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} data-app data-testid="daily" data-at={!state ? 'opening' : !mine ? (drawing ? 'plaque' : 'easel') : theirs ? 'unveil' : 'waiting'} className="[word-break:auto-phrase] fixed inset-0 z-[115] font-sans text-slate-900 focus:outline-none overflow-hidden" style={{ background: rooms.mine.bg }}>
      {!state && <><Hall bg={rooms.mine.bg} foot={lost ? <button type="button" onClick={() => void load()} className={DARK}>{T.retry}</button> : undefined}><div className={`hall-frame ${lost ? '' : 'hall-lively'}`}><Framed color={rooms.mine.frame} paper={rooms.mine.paper} /></div>{lost && <h1 className={`${HEAD} mt-7 text-[clamp(2.1rem,9.6vw,3.3rem)]`}>{T.broken}</h1>}</Hall>{X1}</>}
      {state && !mine && !drawing && <Easel title={title} sub={state.played ? f(T.offBody, { name: them.name }) : undefined} rule={rule} colors={rooms.mine} onDone={d => { hour.current = new Date().getHours(); setDrawing(d); trackEvent('drawing_drawn'); }} onClose={onClose} />}
      {state && !mine && drawing && <><Finish drawing={drawing} room={rooms.mine} form={<PlaqueForm quote={quote} onQuote={setQuote} ask={f(T.saidToday, { name: them.name })} work={work()} />}><div className="mt-5 grid gap-2.5"><button type="button" onClick={() => void hang()} disabled={busy} className={DARK} data-testid="hang">{T.hang}</button><button type="button" onClick={() => { setTries(n => n + 1); setDrawing(null); }} disabled={busy} className={WHITE} data-testid="again">{T.again}</button><p className="min-h-[1.4rem] text-center text-[15px] font-semibold" role="status">{note}</p></div></Finish>{X1}</>}
      {mine && !theirs && <><Hall bg={rooms.theirs.bg} testid="daily-waiting" foot={<><p className="min-h-[1.5rem] pb-1 text-center text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]" role="status">{note}</p><div className="grid gap-2.5"><button type="button" onClick={() => void tell()} className={DARK} data-testid="tell">{f(T.tell, { name: them.name })}</button><button type="button" onClick={onClose} className={WHITE}>{T.done}</button></div></>}>
        <div className="daily-two"><div><Framed small color={rooms.mine.frame} paper={rooms.mine.paper}><Paper drawing={mine.work.drawing} label={title} /></Framed></div><div className="hall-lively"><Framed small color={rooms.theirs.frame} paper={rooms.theirs.paper}><span className="absolute inset-0 flex items-center justify-center font-display text-[3.4rem] text-slate-900/70">?</span></Framed></div></div>
        <h1 className={`${HEAD} mt-8 text-[clamp(2.1rem,9.6vw,3.3rem)]`}><Phrased text={f(T.turn, { name: them.name })} whole={[them.name]} /></h1><p className="mt-3 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance]">{f(T.turnB, { name: them.name })}</p></Hall>{X1}</>}
      {mine && theirs && <><Unveil ofMe={theirs.work} ofThem={mine.work} room={rooms.theirs} otherRoom={rooms.mine} as={[titleOf(theirs), titleOf(mine)]} paid={theirs.price} got={mine.price} seen={wasUnveiled(me.id, day)} onSeen={() => keepUnveiled(me.id, day)} onPay={i => void buy(i)} main={{ label: onMuseum ? T.toMuseum : T.done, body: state!.run > 1 ? f(T.run, { n: num(state!.run) }) : undefined, run: onMuseum ?? onClose }} />{X1}</>}
    </div>
  );
};
export default Daily;

/** One of them again, any day after: how it was drawn, what's true about it, and what it went for */
export const Look: React.FC<{ row: Row; room: Room; when: string; onClose: () => void; onBuy: (i: number) => void; onDrop: () => void }> = ({ row, room, when, onClose, onBuy, onDrop }) => {
  const T = useUi(words), { f } = useI18n(), titleOf = useTitle(), as = titleOf(row), [take, setTake] = useState(1), [sure, setSure] = useState(false), own = row.ofMe && row.price === null;
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  return (
    <div role="dialog" aria-modal="true" aria-label={as || when} data-app data-testid="look" className="[word-break:auto-phrase] fixed inset-0 z-[115] font-sans text-slate-900 overflow-y-auto overflow-x-hidden" style={{ background: room.bg }}>
      <button type="button" onClick={onClose} aria-label={T.close} className="fixed z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      <div className="finish"><button type="button" onClick={() => setTake(n => n + 1)} aria-label={T.replay} className="finish-frame block"><Framed color={room.frame} paper={room.paper} gold={row.price !== null}><Paper drawing={row.work.drawing} play={2} take={take} label={as || when} /></Framed></button>
        <div className="finish-side"><p className="mb-3 text-[16px] font-semibold text-slate-800 first-letter:uppercase">{when}</p><Plaque work={row.work} as={as} price={row.price} />
          {own && <section className="mt-6" data-testid="buy"><h2 className={`${HEAD} text-[1.7rem]`}>{T.worth}</h2><p className="mt-1 text-[16px] text-slate-800">{T.worthB}</p><div className="mt-3.5 flex flex-wrap gap-2">{T.prices.map((x, i) => <button key={x} type="button" onClick={() => onBuy(i)} className="draw-chip" data-price={i}>{x}</button>)}</div></section>}
          <LookPost row={row} room={room} as={as} /><button type="button" onClick={() => (sure ? onDrop() : setSure(true))} className="h-12 w-full px-4 text-[15.5px] font-semibold hover:opacity-65" data-testid="look-drop">{sure ? T.sure : T.back}</button></div></div>
    </div>
  );
};
const LookPost: React.FC<{ row: Row; room: Room; as: string }> = ({ row, room, as }) => {
  const T = useUi(words), printOf = usePrint(), print = useMemo(() => printOf(row.work, room, '', row.price, as), [row]), posting = usePosting(print), [note, setNote] = useState<string | null>(null);
  return <div className="mt-6"><button type="button" onClick={async () => { if (await posting.send() === 'saved') setNote(T.saved); }} disabled={!posting.file} className={WHITE} data-testid="post">{posting.file ? T.post : T.posting}</button><p className="mt-2 min-h-[1.4rem] text-center text-[15px] font-semibold text-slate-800" role="status">{note}</p></div>;
};
