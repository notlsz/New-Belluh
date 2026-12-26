// The cloth comes off (docs/draw-me.md): somebody sees how the other one sees them, line by line, as it was drawn. Then they may buy it, and what it
// costs is paid in real life. Underneath hangs the one they drew themselves.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import Burst from '../Burst';
import Phrased from '../Phrased';
import { Framed } from './Framed';
import { Paper, speedFor } from './Paper';
import { Plaque, usePlaque } from './Plaque';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { addressHere } from '../../lib/address';
import { film, picture, post, type Print } from '../../lib/draw/print';
import type { Room, Work } from '../../lib/draw/work';
import { trackEvent } from '../../services/analytics';

export const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black disabled:opacity-50', WHITE = 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50';
export const HEAD = 'font-display text-slate-900 leading-[1] [text-wrap:balance] [word-break:auto-phrase]';

/** What goes with a work when it's posted, in the reader's words */
export function usePrint() {
  const P = usePlaque(), { f, lang, at } = useI18n();
  return (w: Work, room: Room, or: string, price: number | null, as = ''): Print => {
    const probe = document.createElement('span'); probe.className = 'font-display'; document.body.appendChild(probe); const serif = getComputedStyle(probe).fontFamily, cjk = ['ja', 'zh', 'ko'].includes(lang); probe.remove();
    return { drawing: w.drawing, color: room, head: as ? `${as}${/[.!?。！？]$/.test(as) ? '' : cjk ? '。' : '.'}` : f(P.T.according, { muse: w.muse, artist: w.artist }), title: P.title(w, or), by: P.by(w), how: P.medium(w), note: P.note(w), sold: price === null ? null : P.T.soldFor[price] ?? null, foot: addressHere(at('/draw')), cjk, serif };
  };
}
/** A picture at once, and a film as soon as this phone has made one */
export function usePosting(print: Print | null): { file: File | null; send: () => Promise<'shared' | 'saved' | null> } {
  const [file, setFile] = useState<File | null>(null), key = print ? `${print.head}${print.title}${print.sold}` : '', { at } = useI18n(), P = usePlaque();
  useEffect(() => {
    if (!print) { setFile(null); return; } let off = false;
    void picture(print).then(b => { if (b && !off) setFile(new File([b], 'belluh.jpg', { type: 'image/jpeg' })); return new Promise(r => setTimeout(r, 500)); }).then(() => (off ? null : film(print))).then(b => { if (b && !off) setFile(new File([b], 'belluh.mp4', { type: 'video/mp4' })); });
    return () => { off = true; };
  }, [key]);
  return { file, send: async () => { if (!file) return null; trackEvent('draw_posted', { video: file.type === 'video/mp4' }); return post(file, `${P.T.postText} ${addressHere(at('/draw'))}`); } };
}

type Stage = 'covered' | 'falling' | 'playing' | 'open';
const Unveil: React.FC<{ /** Of me, by them */ ofMe: Work; /** Of them, by me */ ofThem: Work; room: Room; otherRoom: Room; or?: string; /** What the two are called, when the day gave them a title */ as?: [string, string]; paid: number | null; got: number | null; /** It's been off before */ seen?: boolean; onPay: (i: number) => void; onSeen?: () => void; main: { label: string; body?: string; run: () => void } }> = ({ ofMe, ofThem, room, otherRoom, or = '', as = ['', ''], paid, got, seen, onPay, onSeen, main }) => {
  const P = usePlaque(), { T } = P, { f } = useI18n(), [stage, setStage] = useState<Stage>(seen ? 'open' : 'covered'), [take, setTake] = useState(0), [rain, setRain] = useState(false), [just, setJust] = useState(false), [note, setNote] = useState<string | null>(null), printOf = usePrint();
  const frame = useRef<HTMLSpanElement>(null), from = useRef<number | null>(null), them = ofMe.artist, open = stage === 'open';
  const print = useMemo(() => (open ? printOf(ofMe, room, or, paid, as[0]) : null), [open, paid]), posting = usePosting(print);
  const pull = () => { if (stage !== 'covered') return; buzz([30, 30, 60]); setStage('falling'); window.setTimeout(() => setStage('playing'), calm() ? 60 : 640); trackEvent('draw_unveiled'); };
  const cloth = () => frame.current?.querySelector<HTMLElement>('.frame-cloth');
  const down = (e: React.PointerEvent) => { if (stage !== 'covered') return; from.current = e.clientY; cloth()?.classList.remove('is-back'); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* already gone */ } };
  const move = (e: React.PointerEvent) => { if (from.current === null) return; const d = Math.max(0, e.clientY - from.current), c = cloth(); c?.style.setProperty('--pull', `${d * .55}px`); c?.style.setProperty('--give', String(1 + Math.min(.06, d / 2600))); if (d > 130) { from.current = null; pull(); } };
  const up = (e: React.PointerEvent) => { if (from.current === null) return; const d = e.clientY - from.current, c = cloth(); from.current = null; if (d > 60 || Math.abs(d) < 6) { pull(); return; } c?.classList.add('is-back'); c?.style.setProperty('--pull', '0px'); c?.style.setProperty('--give', '1'); };
  useEffect(() => { if (open && !seen) { buzz(20); onSeen?.(); } }, [open]);
  // The frame turns to gold, so that's what they should be looking at
  const buy = (i: number) => { if (paid !== null) return; frame.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); window.setTimeout(() => { buzz([20, 40, 90]); setRain(true); setJust(true); onPay(i); }, calm() ? 0 : 420); trackEvent('draw_sold', { price: i }); };
  const send = async () => { const r = await posting.send(); if (r === 'saved') setNote(T.saved); };

  return (
    <div className={`absolute inset-0 ${stage === 'covered' || stage === 'falling' ? 'overflow-hidden' : 'overflow-y-auto'} overflow-x-hidden transition-[background-color] duration-700`} style={{ background: room.bg }} data-testid="unveil" data-stage={stage}>
      {rain && <Burst emoji={['💗', '✨', '🎉']} onDone={() => setRain(false)} />}
      <div className="unveil">
        <div className="unveil-work">
          <h1 className={`${HEAD} text-[clamp(2.3rem,10.5vw,3.6rem)]`}>{T.you}</h1>
          <p className="mt-1.5 text-[17.5px] font-semibold text-slate-800">{f(T.youB, { artist: them })}</p>
          <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { from.current = null; }} className={`unveil-frame ${stage === 'covered' ? 'cursor-grab touch-none' : ''}`}>
            <Framed ref={frame} color={room.frame} paper={room.paper} cloth={stage === 'covered' || stage === 'falling' ? room.cloth : null} off={stage === 'falling'} gold={paid !== null} className={just ? 'frame-just' : ''}>{(stage === 'playing' || open) && <Paper drawing={ofMe.drawing} play={stage === 'playing' || take ? speedFor(ofMe.drawing, 5) : 0} take={take} onPlayed={() => { if (stage === 'playing') setStage('open'); }} label={P.by(ofMe)} />}</Framed>
          </div>
          {stage === 'covered' && <button type="button" onClick={pull} className={`${DARK} mt-6 max-w-[25rem]`} data-testid="pull">{T.pull}</button>}
          {stage === 'playing' && <button type="button" onClick={() => setStage('open')} className="mt-4 h-11 px-4 text-[15.5px] font-semibold text-slate-800 hover:opacity-65">{T.skip}</button>}
          {open && <button type="button" onClick={() => setTake(n => n + 1)} className="mt-3 h-11 px-4 inline-flex items-center gap-2 text-[15.5px] font-semibold text-slate-900 hover:opacity-65" data-testid="replay">{T.replay}</button>}
        </div>
        {open && <div className="unveil-side">
          <Plaque work={ofMe} or={or} as={as[0]} price={paid} className="plaque-in" />
          {paid === null ? (
            <section className="mt-6" data-testid="buy"><h2 className={`${HEAD} text-[1.7rem]`}>{T.worth}</h2><p className="mt-1 text-[16px] text-slate-800">{T.worthB}</p><div className="mt-3.5 flex flex-wrap gap-2">{T.prices.map((x, i) => <button key={x} type="button" onClick={() => buy(i)} className="draw-chip" data-price={i}>{x}</button>)}</div></section>
          ) : <p className="mt-4 text-[17px] font-semibold text-slate-900" role="status">{f(T.youPay, { name: them })}</p>}
          <section className="mt-9"><h2 className={`${HEAD} text-[1.7rem]`}><Phrased text={f(T.yours, { name: them })} whole={[them]} /></h2>
            <div className="mt-4 grid grid-cols-[minmax(0,.86fr)_minmax(0,1fr)] gap-4 items-center"><Framed small color={otherRoom.frame} paper={otherRoom.paper} gold={got !== null}><Paper drawing={ofThem.drawing} label={P.by(ofThem)} /></Framed><Plaque small work={ofThem} or={or} as={as[1]} price={got} /></div>
            <p className="mt-3 text-[16px] font-semibold text-slate-800" role="status" data-testid="got">{got === null ? T.unsold : f(T.bought, { name: them })}</p>
          </section>
          <div className="mt-8 grid gap-2.5">
            <button type="button" onClick={main.run} className={DARK} data-testid="unveil-main">{main.label}</button>{main.body && <p className="mb-1 text-center text-[15px] leading-[1.42] text-slate-800 [text-wrap:balance]">{main.body}</p>}
            <button type="button" onClick={() => void send()} disabled={!posting.file} className={WHITE} data-testid="post" data-kind={posting.file?.type}>{posting.file ? T.post : T.posting}</button>
            <p className="min-h-[1.4rem] text-center text-[15px] font-semibold text-slate-800" role="status">{note}</p>
          </div>
        </div>}
      </div>
    </div>
  );
};
export default Unveil;
