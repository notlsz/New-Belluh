// A drawing on its paper, all of it or stroke by stroke (docs/draw-me.md)
import React, { useEffect, useRef } from 'react';
import { paint, sheet } from '../../lib/draw/paint';
import { timeFor, type Drawing } from '../../lib/draw/ink';
import { calm } from '../../lib/useSeen';

/** The drawing, drawn. `play`: stroke by stroke from the first, that many times as fast as the hand was; a new `take` plays it again. */
export const Paper: React.FC<{ drawing: Drawing; play?: number; take?: number; onPlayed?: () => void; label?: string; className?: string }> = ({ drawing, play = 0, take = 0, onPlayed, label, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null), done = useRef(onPlayed); done.current = onPlayed;
  useEffect(() => {
    const cv = ref.current; if (!cv) return; let id = 0, w = 0, at = play && !calm() ? 0 : Infinity;
    const size = () => { const n = Math.min(1500, Math.round(cv.clientWidth * Math.min(3, window.devicePixelRatio || 1))); if (n < 8 || n === w) return false; w = n; return true; }, draw = () => { const c = w ? sheet(cv, w) : null; if (c) paint(c, drawing, at); };
    size(); draw();
    if (at !== Infinity) { const last = drawing.lines[drawing.lines.length - 1].pts, end = last[last.length - 1][2]; let t0 = 0; const step = (now: number) => { t0 ||= now; at = (now - t0) * play; if (at >= end) { at = Infinity; draw(); done.current?.(); return; } draw(); id = requestAnimationFrame(step); }; id = requestAnimationFrame(step); } else if (play) done.current?.();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { if (size()) draw(); }) : null; ro?.observe(cv); return () => { cancelAnimationFrame(id); ro?.disconnect(); };
  }, [drawing, play, take]);
  return <canvas ref={ref} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`absolute inset-0 w-full h-full ${className}`} />;
};
/** How many times as fast it has to go to be done in this many seconds */
export const speedFor = (d: Drawing, seconds: number): number => timeFor(d.rule) / 1000 / seconds;
