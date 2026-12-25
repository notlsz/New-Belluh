// Two people as one face, on two colors: under the front page's first screen, and what Other Half makes of anyone. The line
// between them follows a finger or a pointer, so she turns into him and back; let go and they meet in the middle again.
// The portraits are of people who don't exist (public/half/README.md), laid on the sheet by the same eye as everyone's.
import React, { useCallback, useEffect, useRef } from 'react';
import { calm } from '../../lib/useSeen';

export type Person = 'him' | 'her';
/** The part of the sheet the portraits show: all of its width, from above the hair to under the chin */
export const PORTRAIT = { w: 1240, h: 1125 };

export const Portrait: React.FC<{ who: Person; now?: boolean; sizes: string; className?: string }> = ({ who, now, sizes, className = '' }) => (
  <picture>
    <source type="image/avif" srcSet={`/half/${who}-1120.avif 1120w, /half/${who}-1798.avif 1798w`} sizes={sizes} />
    <img src={`/half/${who}-1120.webp`} srcSet={`/half/${who}-1120.webp 1120w, /half/${who}-1798.webp 1798w`} sizes={sizes} width={PORTRAIT.w} height={PORTRAIT.h} alt="" draggable={false} decoding="async" loading={now ? 'eager' : 'lazy'} {...(now ? { fetchpriority: 'high' } as object : {})} className={`half-portrait ${className}`} />
  </picture>
);

const Halves: React.FC<{
  pair: [string, string]; people?: [Person, Person]; now?: boolean; sizes: string; className?: string;
  /** What's written on each color, under the portrait's hair */
  left?: React.ReactNode; right?: React.ReactNode;
  /** Moves the line once by itself, to say that it moves */
  hint?: boolean; onPlay?: () => void;
  /** Where the line is, 0 to 100, when something other than a finger decides it */
  seam?: number; children?: React.ReactNode;
}> = ({ pair, people = ['her', 'him'], now, sizes, className = '', left, right, hint, onPlay, seam, children }) => {
  const box = useRef<HTMLDivElement>(null), at = useRef(50), raf = useRef(0), hand = useRef<number | null>(null), touched = useRef(false);
  /** On a whole pixel of the screen: between two, the color behind her shows through as a hair of blue down the middle of the face */
  const wide = useRef(0), put = useCallback((x: number) => { at.current = x; const d = window.devicePixelRatio || 1; box.current?.style.setProperty('--seam', wide.current ? `${Math.round(wide.current * x * d / 100) / d}px` : `${x.toFixed(2)}%`); }, []);
  useEffect(() => { const fit = () => { wide.current = box.current?.clientWidth ?? 0; put(at.current); }; fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [put]);
  /** Goes there the way a spring does, or at once for someone who'd rather it didn't move */
  const spring = useCallback((to: number, stiff = 0.018, damp = 0.82) => {
    cancelAnimationFrame(raf.current); if (calm()) { put(to); return; }
    let v = 0, last = performance.now();
    const go = (t: number) => { let n = Math.min(4, Math.max(1, Math.round((t - last) / 8.3))); last = t; let x = at.current; while (n--) { v = (v + (to - x) * stiff) * damp; x += v; } put(x); if (Math.abs(to - x) > 0.05 || Math.abs(v) > 0.05) raf.current = requestAnimationFrame(go); else put(to); };
    raf.current = requestAnimationFrame(go);
  }, [put]);
  // Once, when it's looked at
  useEffect(() => {
    if (!hint || calm() || !box.current) return;
    const at: ReturnType<typeof setTimeout>[] = [], move = (ms: number, to: number, stiff: number, damp: number) => at.push(setTimeout(() => { if (!touched.current) spring(to, stiff, damp); }, ms));
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); move(900, 63, 0.006, 0.9); move(1750, 37, 0.006, 0.9); move(2700, 50, 0.01, 0.86); }, { threshold: 0.6 });
    io.observe(box.current);
    return () => { io.disconnect(); at.forEach(clearTimeout); cancelAnimationFrame(raf.current); };
  }, [hint, spring]);
  useEffect(() => { if (seam !== undefined && seam !== at.current) spring(seam, 0.012, 0.86); }, [seam, spring]);
  const place = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return Math.max(3, Math.min(97, ((e.clientX - r.left) / r.width) * 100)); };
  const play = () => { if (!touched.current) { touched.current = true; onPlay?.(); } };
  const over = (e: React.PointerEvent) => seam !== undefined || !!(e.target as Element).closest('a,button,input,label');
  const back = () => { hand.current = null; if (seam === undefined) spring(50); };
  return (
    <div ref={box} data-halves className={`relative overflow-hidden select-none [touch-action:pan-y] ${className}`} style={{ ['--seam' as any]: '50%', background: pair[1] }}
      onPointerMove={e => { if (over(e) && hand.current === null) return; if (hand.current === e.pointerId || (e.pointerType === 'mouse' && e.buttons === 0)) { play(); cancelAnimationFrame(raf.current); spring(place(e), 0.05, 0.62); } }}
      onPointerDown={e => { if (over(e) || (e.pointerType === 'mouse' && e.button)) return; hand.current = e.pointerId; play(); spring(place(e), 0.05, 0.62); }}
      onPointerUp={back} onPointerCancel={back} onPointerLeave={back}>
      <div className="absolute inset-0" data-half="right">{right}<Portrait who={people[1]} now={now} sizes={sizes} /></div>
      <div className="absolute inset-0 [clip-path:inset(0_calc(100%_-_var(--seam))_0_0)]" data-half="left" style={{ background: pair[0] }}>{left}<Portrait who={people[0]} now={now} sizes={sizes} /></div>
      {children}
    </div>
  );
};
export default Halves;
