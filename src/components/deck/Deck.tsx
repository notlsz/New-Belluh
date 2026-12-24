// A stack of cards moved by hand: right for yes, left for the other thing, and a button under it for each. The card under
// the top one comes up as you pull, a flick counts as much as a long drag, and the arrow keys do the same. Used on Home
// and at the top of the landing page. It draws straight to the elements, so a slow phone keeps up with the finger.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { buzz } from '../../lib/buzz';

export type Way = 'right' | 'left';
export interface DeckAct {
  label: string;
  run: () => void;
  /** It opens something, so the card stays where it is */
  stay?: boolean;
}
export interface DeckItem { id: string; label: string; face: React.ReactNode; right?: DeckAct; left?: DeckAct; /** A tap on the card itself */ open?: () => void }
export interface DeckHandle { go: (way: Way) => void }

const useDraw = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const calm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** How long a card takes to leave, how far is far enough, and how fast is a flick (px a millisecond) */
const OUT = 340, FAR = 92, FLICK = 0.45;
const NEAT = [{ y: 0, s: 1, r: 0, x: 0 }, { y: 12, s: 0.945, r: 0, x: 0 }, { y: 22, s: 0.89, r: 0, x: 0 }];
const LOOSE = [{ y: 0, s: 1, r: -1.6, x: 0 }, { y: -2, s: 1, r: 3, x: 12 }, { y: -7, s: 1, r: 6.6, x: 26 }];

const Deck = forwardRef<DeckHandle, {
  items: DeckItem[]; className?: string;
  /** How the stack lies: neat on Home, a little loose on the landing page */
  loose?: boolean;
  radius?: string;
  /** Moves the first card a little to the right once, to say that it moves */
  hint?: boolean;
  onTouch?: () => void;
}>(({ items, className = 'relative', loose = false, radius = 'rounded-[2.4rem] lg:rounded-[2.75rem]', hint = false, onTouch }, ref) => {
  const els = useRef(new Map<string, HTMLDivElement>()), box = useRef<HTMLDivElement>(null);
  const hand = useRef<{ id: number; x0: number; y0: number; x: number; t: number; vx: number; on: boolean; low: boolean } | null>(null);
  const busy = useRef(false), now = useRef(items), moved = useRef(false); now.current = items;
  const rest = loose ? LOOSE : NEAT;

  /** Puts the three top cards where they belong for a pull of x pixels */
  const paint = useCallback((x: number, ease: string | null, y = 0, low = false, quiet = false) => {
    const w = box.current?.offsetWidth || 340, p = Math.min(1, Math.abs(x) / (w * 0.5));
    now.current.slice(0, 3).forEach((it, k) => {
      const el = els.current.get(it.id); if (!el) return;
      el.style.transition = ease ? `transform ${ease}` : 'none';
      const a = rest[k], b = rest[Math.max(0, k - 1)];
      if (k === 0) {
        el.style.transform = `translate3d(${a.x + x}px, ${a.y + y}px, 0) rotate(${a.r + Math.max(-1.4, Math.min(1.4, x / w)) * (low ? -13 : 13)}deg)`;
        el.style.setProperty('--yes', quiet ? '0' : String(Math.max(0, Math.min(1, (x - 14) / (w * 0.2))))); el.style.setProperty('--no', String(Math.max(0, Math.min(1, (-x - 14) / (w * 0.2)))));
      } else {
        el.style.transform = `translate3d(${a.x + (b.x - a.x) * p}px, ${a.y + (b.y - a.y) * p}px, 0) scale(${a.s + (b.s - a.s) * p}) rotate(${a.r + (b.r - a.r) * p}deg)`;
        el.style.setProperty('--up', String(k === 1 ? p : 0));
      }
    });
  }, [rest]);
  useDraw(() => { if (!busy.current) paint(0, null); }, [items.map(i => i.id).join('|'), paint]);
  useEffect(() => { const again = () => { if (!hand.current && !busy.current) paint(0, null); }; window.addEventListener('resize', again); return () => window.removeEventListener('resize', again); }, [paint]);

  const back = useCallback(() => paint(0, calm() ? '1ms' : '560ms cubic-bezier(.2,1.4,.35,1)'), [paint]);
  useEffect(() => {
    if (!hint || calm()) return;
    const a = setTimeout(() => { if (!moved.current && !hand.current && !busy.current) paint(54, '460ms cubic-bezier(.3,.8,.4,1)', 0, false, true); }, 1100), b = setTimeout(() => { if (!moved.current && !hand.current && !busy.current) back(); }, 1750);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [hint, paint, back]);

  const go = useCallback((way: Way, y = 0, low = false, vx = 0) => {
    const top = now.current[0], act = top?.[way];
    if (!top || !act || busy.current) return;
    moved.current = true;
    buzz(way === 'right' ? 12 : 6);
    if (act.stay) { if (!calm()) { paint(way === 'right' ? 22 : -22, '120ms ease-out'); setTimeout(back, 120); } act.run(); return; }
    busy.current = true;
    const w = Math.max((box.current?.offsetWidth ?? 340) * 1.35, window.innerWidth * 0.62) + 80, ms = calm() ? 1 : Math.max(190, Math.min(OUT, OUT - Math.abs(vx) * 90));
    paint(way === 'right' ? w : -w, `${ms}ms cubic-bezier(.3,.6,.5,1)`, y, low);
    setTimeout(() => { busy.current = false; act.run(); requestAnimationFrame(() => { if (!hand.current && !busy.current) paint(0, null); }); }, calm() ? 10 : ms - 40);
  }, [paint, back]);
  useImperativeHandle(ref, () => ({ go: way => go(way) }), [go]);

  const down = (e: React.PointerEvent) => {
    onTouch?.();
    if (busy.current || hand.current || (e.pointerType === 'mouse' && e.button !== 0) || (e.target as Element).closest('a,button,input,textarea,select,label,[data-still]')) return;
    const r = (e.currentTarget as Element).getBoundingClientRect();
    hand.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, t: e.timeStamp, vx: 0, on: false, low: e.clientY > r.top + r.height * 0.62 };
  };
  const move = (e: React.PointerEvent) => {
    const h = hand.current; if (!h || h.id !== e.pointerId) return;
    const x = e.clientX - h.x0, y = e.clientY - h.y0;
    if (!h.on) {
      if (Math.abs(x) < 7 || Math.abs(x) < Math.abs(y)) return;
      h.on = true; moved.current = true; try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* already gone */ }
    }
    const dt = Math.max(1, e.timeStamp - h.t); h.vx = h.vx * 0.55 + ((x - h.x) / dt) * 0.45; h.x = x; h.t = e.timeStamp;
    const top = now.current[0], way: Way = x > 0 ? 'right' : 'left', open = !!top?.[way];
    paint(open ? x : x * 0.22, null, y * 0.18, h.low);
  };
  const up = (e: React.PointerEvent) => {
    const h = hand.current; if (!h || h.id !== e.pointerId) return;
    hand.current = null;
    const top = now.current[0];
    if (!h.on) { if (e.type === 'pointerup' && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) < 8) top?.open?.(); return; }
    const way: Way = h.x > 0 ? 'right' : 'left', act = top?.[way], far = Math.abs(h.x) > FAR || (Math.abs(h.vx) > FLICK && Math.abs(h.x) > 24 && Math.sign(h.vx) === Math.sign(h.x));
    if (act && far && e.type !== 'pointercancel') go(way, (e.clientY - h.y0) * 0.4, h.low, h.vx); else back();
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' && now.current[0]?.open) { e.preventDefault(); now.current[0].open(); }
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); go(e.key === 'ArrowRight' ? 'right' : 'left');
  };

  return (
    <div ref={box} className={`focus-visible:outline-none group/deck ${className}`} tabIndex={0} role="group" aria-label={items[0]?.label} onKeyDown={key} data-deck>
      {items.slice(0, 3).map((it, k) => (
        <div key={it.id} ref={el => { if (el) els.current.set(it.id, el); else els.current.delete(it.id); }} aria-hidden={k > 0} {...(k > 0 ? { inert: '' as any } : {})} data-card={k === 0 ? it.id : undefined}
          onPointerDown={k === 0 ? down : undefined} onPointerMove={k === 0 ? move : undefined} onPointerUp={k === 0 ? up : undefined} onPointerCancel={k === 0 ? up : undefined} onDragStart={e => e.preventDefault()}
          className={`deck-card absolute inset-0 ${radius} overflow-hidden bg-white will-change-transform select-none ${k === 0 ? 'cursor-grab active:cursor-grabbing shadow-[0_34px_60px_-38px_rgba(30,20,60,0.5)] group-focus-visible/deck:ring-4 group-focus-visible/deck:ring-slate-900' : ''}`}
          style={{ zIndex: 10 - k, touchAction: 'pan-y', transformOrigin: k && !loose ? '50% 100%' : '50% 50%', transform: `translate3d(${rest[k].x}px, ${rest[k].y}px, 0) scale(${rest[k].s}) rotate(${rest[k].r}deg)` }}>
          {it.face}
          {/* The one underneath is a card, not a second thing to read */}
          {k > 0 && !loose && <span className="absolute inset-0 bg-white/85" style={{ opacity: 'calc(1 - var(--up, 0))' }} />}
          {k === 0 && it.right && <Stamp text={it.right.label} side="left" />}
          {k === 0 && it.left && <Stamp text={it.left.label} side="right" />}
        </div>
      ))}
    </div>
  );
});
Deck.displayName = 'Deck';

/** What letting go would say, in the corner the card is turning away from */
const Stamp: React.FC<{ text: string; side: 'left' | 'right' }> = ({ text, side }) => (
  <span aria-hidden className={`pointer-events-none absolute top-7 max-w-[70%] ${side === 'left' ? 'left-6 -rotate-[7deg] bg-slate-900 text-white' : 'right-6 rotate-[7deg] bg-white text-slate-900'} rounded-[1.1rem] px-4 pt-2.5 pb-3 font-display text-[1.6rem] leading-none shadow-[0_14px_30px_-14px_rgba(15,23,42,0.55)]`}
    style={{ opacity: `var(${side === 'left' ? '--yes' : '--no'}, 0)` }}>{text}</span>
);

const long = (s: string) => (s.length > 25 ? '!text-[15px] !px-2' : '');
/** The two under a deck: the quiet one left, the yes right, always the same size and on one line */
export const DeckButtons: React.FC<{ item?: DeckItem; go: (w: Way) => void; busy?: boolean; className?: string }> = ({ item, go, busy, className = '' }) => (
  <div className={`grid gap-2.5 ${item?.left && item?.right ? 'grid-cols-2' : 'grid-cols-1'} ${className}`}>
    {item?.left && <button type="button" disabled={busy} onClick={() => go('left')} className={`deck-btn bg-white text-slate-900 hover:bg-slate-50 ${long(item.left.label)}`}>{item.left.label}</button>}
    {item?.right && <button type="button" disabled={busy} onClick={() => go('right')} className={`deck-btn bg-slate-900 text-white hover:bg-black ${long(item.right.label)}`}>{item.right.label}</button>}
  </div>
);

export default Deck;
