// It rains hearts: what's thrown up when somebody says yes. Drawn on one canvas over everything, gone after three seconds, and nothing at all
// for whoever would rather nothing moved.
import React, { useEffect, useRef } from 'react';
import { emojiSrc } from '../lib/emoji3d';
import { calm } from '../lib/useSeen';

const Burst: React.FC<{ emoji: string[]; /** Inside its box instead of over the whole screen */ within?: boolean; n?: number; onDone?: () => void }> = ({ emoji, within, n = 70, onDone }) => {
  const ref = useRef<HTMLCanvasElement>(null), done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    const c = ref.current, x = c?.getContext('2d'); if (!c || !x || calm()) { done.current?.(); return; }
    const box = c.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1), W = box.width, H = box.height; c.width = W * k; c.height = H * k; x.scale(k, k);
    const pics = emoji.map(e => emojiSrc(e)).filter((s): s is string => !!s).map(s => { const i = new Image(); i.src = s; return i; }), unit = Math.min(W, H);
    // Two throws from the bottom corners and one from the middle
    const bits = Array.from({ length: n }, (_, i) => { const from = i % 3, a = (from === 0 ? -68 : from === 1 ? -112 : -90) + (Math.random() - 0.5) * (from === 2 ? 74 : 40), v = H * (1.1 + Math.random() * 0.85); return { p: pics[i % pics.length], x: from === 0 ? -10 : from === 1 ? W + 10 : W / 2, y: from === 2 ? H * 0.72 : H + 10, vx: Math.cos((a * Math.PI) / 180) * v * 0.62, vy: Math.sin((a * Math.PI) / 180) * v, s: unit * (0.055 + Math.random() * 0.075), r: Math.random() * 6, vr: (Math.random() - 0.5) * 7, at: from === 2 ? 0 : 0.08 + Math.random() * 0.22 }; });
    let id = 0, last = 0, t = 0; const draw = (now: number) => {
      const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now; t += dt; x.clearRect(0, 0, W, H); let up = 0;
      for (const b of bits) { if (t < b.at) { up++; continue; } b.vy += H * 1.75 * dt; b.vx *= 1 - 0.7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.y > H + b.s && b.vy > 0) continue; up++; if (!b.p.complete || !b.p.naturalWidth) continue; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.drawImage(b.p, -b.s / 2, -b.s / 2, b.s, b.s); x.restore(); }
      if (up && t < 4) id = requestAnimationFrame(draw); else { x.clearRect(0, 0, W, H); done.current?.(); }
    };
    id = requestAnimationFrame(draw); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} aria-hidden="true" data-testid="burst" className={`${within ? 'absolute' : 'fixed'} inset-0 w-full h-full pointer-events-none z-[90]`} />;
};
export default Burst;
