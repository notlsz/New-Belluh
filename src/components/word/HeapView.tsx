// The heap of what somebody owes (src/lib/word/heap.ts), drawn: it falls in, lies there, can be picked up and thrown, and a tap opens the sentence it cost.
import React, { useEffect, useRef } from 'react';
import { emojiKey } from '../../lib/emoji3d';
import { Heap, type Ball } from '../../lib/word/heap';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';

/** The canvas is this much larger than the room on every side: lips lying flat are wider than the ball they are */
const M = 14;
const pics = new Map<string, HTMLImageElement>();
export const picOf = (e: string): HTMLImageElement => { let i = pics.get(e); if (!i) { i = new Image(); i.src = `/emoji/big/${emojiKey(e)}.webp`; pics.set(e, i); } return i; };

const HeapView: React.FC<{ ids: string[]; pic: string | ((id: string) => string); label: string; onTap?: (id: string) => void; /** There, but not theirs yet */ faint?: (id: string) => boolean; className?: string }> = ({ ids, pic, label, onTap, faint, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null), heap = useRef<Heap | null>(null), run = useRef(0), tap = useRef(onTap), hand = useRef<{ id: number; ball: Ball; x: number; y: number; moved: boolean } | null>(null), first = useRef(true), there = useRef(ids), which = useRef<(id: string) => string>(() => ''), pale = useRef(faint); tap.current = onTap; pale.current = faint; there.current = ids; which.current = typeof pic === 'string' ? () => pic : pic;
  const draw = () => {
    const c = ref.current, h = heap.current, x = c?.getContext('2d'); if (!c || !h || !x) return; const k = c.width / Math.max(1, h.w + 2 * M); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, M * k, M * k);
    for (const b of h.balls) { const img = picOf(which.current(b.id)); if (!img.complete || !img.naturalWidth) continue; const g = b.gone ?? 0, s = b.r * 2.16 * (1 + g * .7); x.save(); x.globalAlpha = (1 - g) * (pale.current?.(b.id) ? .24 : 1); x.translate(b.x, b.y); x.rotate(b.a); x.drawImage(img, -s / 2, -s / 2, s, s); x.restore(); }
  };
  const go = () => { cancelAnimationFrame(run.current); const f = () => { const h = heap.current; if (!h) return; const more = h.step() || !!hand.current; draw(); if (more) run.current = requestAnimationFrame(f); }; run.current = requestAnimationFrame(f); };
  const refresh = () => { const h = heap.current; if (!h) return; if (calm()) { h.settle(); draw(); } else go(); };
  useEffect(() => {
    const c = ref.current; if (!c) return; const size = () => { const w = c.clientWidth, hh = c.clientHeight, k = Math.min(3, window.devicePixelRatio || 1); if (w <= 2 * M + 20 || hh <= 2 * M + 20) return; c.width = Math.round(w * k); c.height = Math.round(hh * k); if (heap.current) heap.current.resize(w - 2 * M, hh - 2 * M); else heap.current = new Heap(w - 2 * M, hh - 2 * M); heap.current.put(there.current); if (first.current && there.current.length > 24) heap.current.settle(); first.current = false; refresh(); };
    size(); const ro = new ResizeObserver(size); ro.observe(c);  return () => { ro.disconnect(); cancelAnimationFrame(run.current); };
  }, []);
  const key = ids.join('|'); useEffect(() => { heap.current?.put(ids); refresh(); for (const e of new Set(ids.map(which.current))) { const img = picOf(e); if (!img.complete) img.addEventListener('load', refresh, { once: true }); } }, [key, typeof pic === 'string' ? pic : '']);
  const at = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return { x: e.clientX - r.left - M, y: e.clientY - r.top - M }; };
  const down = (e: React.PointerEvent) => { const p = at(e), b = heap.current?.at(p.x, p.y); if (!b) return; e.stopPropagation(); b.held = true; hand.current = { id: e.pointerId, ball: b, ...p, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone */ } heap.current!.wake(); if (!calm()) go(); };
  const move = (e: React.PointerEvent) => { const h = hand.current; if (!h || h.id !== e.pointerId) return; const p = at(e); if (Math.hypot(p.x - h.x, p.y - h.y) > 7) h.moved = true; if (h.moved) { h.ball.px = h.ball.x; h.ball.py = h.ball.y; h.ball.x = p.x; h.ball.y = p.y; heap.current!.wake(); } };
  const up = (e: React.PointerEvent) => { const h = hand.current; if (!h || h.id !== e.pointerId) return; hand.current = null; h.ball.held = false; if (!h.moved && e.type === 'pointerup') { buzz(10); tap.current?.(h.ball.id); } else { const p = at(e); h.ball.px = h.ball.x - (p.x - h.ball.px) * .3; h.ball.py = h.ball.y - (p.y - h.ball.py) * .3; } heap.current!.wake(); refresh(); };
  return <canvas ref={ref} role="img" aria-label={label} data-testid="heap" data-n={ids.length} className={`heap ${className}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />;
};
export default HeapView;
