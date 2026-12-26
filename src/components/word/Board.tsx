// Two people, one word, and the screen split between them: what each of them owes lies on their own side. And a whole table: a stripe for everybody,
// the one who said it most on top. Whoever hears it taps; it counts at once.
import React, { useEffect, useRef, useState } from 'react';
import { isRtl, useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import { Top } from './Said';
import HeapView from './HeapView';
import { Quote } from './Slips';
import { Emoji } from '../../lib/emoji3d';
import type { Seat, Slip } from '../../lib/word/table';
import kissWords from '../../i18n/ui/kiss';
import Heart from '../kiss/Heart';
import { toneOf } from '../../lib/kiss/print';

/** One of the two: what they can't say, and what they owe */
export interface Side { seat: Seat; color: string; word: string; /** Banned for them alone, by the other one */ ban?: string | null; /** Everything that's still to be paid */ owed: Slip[]; /** The last thing they were caught with today */ last: Slip | null; lastWord?: string }

export const Two: React.FC<{
  me: Side; them: Side; line: string; bait: string; pic: string; pop?: boolean; /** On an empty side of theirs; always, while they haven't looked. And on mine, when something's banned for me. */ note: React.ReactNode; wait?: boolean; mine?: React.ReactNode; /** One phone for both of them: nobody holding it is "I" */ both?: boolean; /** Above both of them */ children?: React.ReactNode; foot: React.ReactNode; /** Something's owed that a kiss can pay (docs/kiss.md) */ onPay?: () => void;
  /** `banned`: it wasn't the day's word but the one that's banned for them */ onSlip: (who: number, banned?: string) => void; onOpen: (k: string) => void;
}> = ({ me, them, line, bait, pic, pop, note, wait, mine: told, both, children, foot, onPay, onSlip, onOpen }) => {
  const T = useUi(words), K = useUi(kissWords), { f, own } = useI18n(), rtl = isRtl(own), pay = !!onPay && me.owed.length + them.owed.length > 0;
  const side = (s: Side, mine: boolean) => { const say = mine ? told : wait || !s.owed.length ? note : null, full = s.owed.length > 0 || !!s.last?.quote; return (
    <section key={s.seat.n} className="two-side" data-testid={mine ? 'side-me' : 'side-them'} data-owed={s.owed.length} aria-label={s.seat.name}>
      <h2 className="two-name font-display">{s.seat.name}</h2>
      {/* Another day or another language where they are, or one of their own that's been banned: then they can't say something else */}
      {(s.ban || (!mine && s.word !== me.word)) && <p className="two-own">{!mine && s.word !== me.word && <span className="block">{f(T.theirs, { name: s.seat.name })} <mark>{s.word}</mark></span>}{s.ban && <button type="button" onClick={() => onSlip(s.seat.n, s.ban!)} aria-label={`${mine ? T.mine : f(T.said, { name: s.seat.name })} ${s.ban}`} data-testid="banned-word"><mark>{s.ban}</mark></button>}</p>}
      {say && full && <div className="two-note is-top">{say}</div>}
      {s.last?.quote && !(say && full) && <p className="two-last"><Quote text={s.last.quote} word={s.lastWord ?? s.word} /></p>}
      <div className="two-heap"><HeapView ids={s.owed.map(x => x.k)} pic={pic} label={`${s.seat.name}: ${s.owed.length}`} onTap={onOpen} />{say && !full && <div className="two-note">{say}</div>}</div>
      <button type="button" onClick={() => onSlip(s.seat.n)} className={`deck-btn w-full ${mine ? 'bg-white text-slate-900 hover:bg-slate-50' : 'bg-slate-900 text-white hover:bg-black'}`} data-testid={mine ? 'i-said' : 'they-said'}>{mine && !both ? T.mine : f(T.said, { name: s.seat.name })}</button>
    </section>
  ); };
  return (
    <div className="two" data-testid="two" style={{ background: `linear-gradient(${isRtl(own) ? 270 : 90}deg, ${me.color} 50%, ${them.color} 50%)` }}>
      <div className="two-top"><Top word={me.word} line={line} bait={bait} pop={pop}>{children}</Top></div>
      <div className={`two-sides ${pay ? 'has-pay' : ''}`}>{side(me, true)}{side(them, false)}{pay && <button type="button" onClick={onPay} className="two-pay" data-testid="pay-up"><Heart calm tones={rtl ? [toneOf(them.color), toneOf(me.color)] : [toneOf(me.color), toneOf(them.color)]} /><span>{K.pay}</span></button>}</div>
      {foot}
    </div>
  );
};

export const STRIPES = ['#ffa9c8', '#ffd35c', '#97c1f7', '#8fdcb0', '#bda6fb', '#ffb08e', '#7fd8d4', '#f3c6ff'] as const;
/** Each their own, and nobody the color of the ground they're on */
export const stripeOf = (n: number, bg?: string): string => { const c = STRIPES.filter(x => x !== bg); return c[(n - 1) % c.length]; };

/** Everybody at the table, in the order of who said it most. They pass each other when that changes. */
export const Stripes: React.FC<{ rows: { seat: Seat; n: number }[]; me: number | null; pic: string; onTap?: (n: number) => void; big?: boolean; bg?: string; /** Has to look first */ late?: (s: Seat) => boolean }> = ({ rows, me, pic, onTap, big, bg, late }) => {
  const T = useUi(words), { f } = useI18n(), box = useRef<HTMLOListElement>(null), [h, setH] = useState(big ? 96 : 68);
  useEffect(() => { const el = box.current?.parentElement; if (!el) return; const fit = () => setH(Math.max(big ? 64 : 58, Math.min(big ? 132 : 92, Math.floor(el.clientHeight / Math.max(1, rows.length))))); fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect(); }, [rows.length, big]);
  const place = new Map(rows.map((r, i) => [r.seat.n, i]));
  return (
    <ol ref={box} className={`stripes ${big ? 'is-big' : ''}`} style={{ height: h * rows.length, ['--h' as any]: `${h}px` }} data-testid="stripes">
      {[...rows].sort((a, b) => a.seat.n - b.seat.n).map(({ seat, n }) => {
        const inside = <><span className="stripe-name font-display">{seat.name}</span><span className="stripe-pics" aria-label={String(n)}>{Array.from({ length: Math.min(n, big ? 9 : 5) }, (_, i) => <Emoji key={i} e={pic} size="1em" now />)}{n > (big ? 9 : 5) && <b>×{n}</b>}</span></>;
        return <li key={seat.n} className={`stripe ${late?.(seat) ? 'is-late' : ''}`} style={{ background: stripeOf(seat.n, bg), transform: `translateY(${(place.get(seat.n) ?? 0) * 100}%)` }} data-seat={seat.n} data-n={n}>{onTap ? <button type="button" onClick={() => onTap(seat.n)} aria-label={seat.n === me ? T.mine : f(T.said, { name: seat.name })}>{inside}</button> : <div>{inside}</div>}</li>;
      })}
    </ol>
  );
};
