// A black screen with one sentence on it, and what mustn't be said behind it. It's pulled up with a finger, as slowly as somebody dares, or with the
// button. Whoever has seen what's behind it is playing.
import React, { useEffect, useRef, useState } from 'react';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';

const Curtain: React.FC<{ children: React.ReactNode; foot: (open: () => void) => React.ReactNode; onOpen: () => void; /** Nothing to pull yet: a name is missing */ stuck?: boolean; within?: boolean; testid?: string }> = ({ children, foot, onOpen, stuck, within, testid = 'curtain' }) => {
  const el = useRef<HTMLDivElement>(null), hand = useRef<{ id: number; y: number; at: number; v: number; t: number } | null>(null), [gone, setGone] = useState(false), done = useRef(false), touched = useRef(false);
  const put = (y: number, how: string | null) => { const c = el.current; if (c) { c.style.transition = how ? `transform ${how}` : 'none'; c.style.transform = `translate3d(0, ${y}px, 0)`; } };
  const open = () => {
    if (done.current || stuck) return; done.current = true; free(); buzz([10, 40, 26]); const h = el.current?.offsetHeight ?? 900; put(-h * 1.04, calm() ? '1ms' : '620ms cubic-bezier(.5, 0, .1, 1)');
    window.setTimeout(onOpen, calm() ? 10 : 130); window.setTimeout(() => setGone(true), calm() ? 40 : 660);
  };
  // What's behind it isn't there yet for a keyboard or a screen reader either: nobody should be playing by accident
  const kept = useRef<Element[]>([]), free = () => { for (const x of kept.current) x.removeAttribute('inert'); kept.current = []; };
  useEffect(() => { if (done.current) return; for (const x of el.current?.parentElement?.children ?? []) if (x !== el.current && !x.hasAttribute('inert')) { x.setAttribute('inert', ''); kept.current.push(x); } }); useEffect(() => free, []);
  // It lifts a hand's breadth once, to say that it can
  useEffect(() => { if (stuck || calm()) return; const a = window.setTimeout(() => { if (!touched.current && !done.current) put(-46, '380ms cubic-bezier(.3, .7, .3, 1)'); }, 1500), b = window.setTimeout(() => { if (!touched.current && !done.current) put(0, '520ms cubic-bezier(.4, 1.5, .5, 1)'); }, 1960); return () => { clearTimeout(a); clearTimeout(b); }; }, [stuck]);
  const down = (e: React.PointerEvent) => { if (stuck || done.current || hand.current || (e.pointerType === 'mouse' && e.button) || (e.target as Element).closest('a, button, input')) return; touched.current = true; hand.current = { id: e.pointerId, y: e.clientY, at: 0, v: 0, t: e.timeStamp }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } };
  const move = (e: React.PointerEvent) => { const h = hand.current; if (!h || h.id !== e.pointerId) return; const d = e.clientY - h.y, to = d < 0 ? d : d * .12; h.v = h.v * .6 + ((to - h.at) / Math.max(1, e.timeStamp - h.t)) * .4; h.at = to; h.t = e.timeStamp; put(to, null); };
  const up = (e: React.PointerEvent) => { const h = hand.current; if (!h || h.id !== e.pointerId) return; hand.current = null; if (e.timeStamp - h.t > 90) h.v = 0; /* held still before letting go: that isn't a flick */ if (e.type !== 'pointercancel' && (h.at < -Math.max(110, (el.current?.offsetHeight ?? 800) * .24) || (h.v < -.55 && h.at < -26))) open(); else put(0, '480ms cubic-bezier(.3, 1.4, .5, 1)'); };
  if (gone) return null;
  return (
    <div ref={el} className={`curtain ${within ? 'is-within' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid={testid}>
      <div className="curtain-in">{children}</div><div className="curtain-foot">{foot(open)}</div>
    </div>
  );
};
export default Curtain;
