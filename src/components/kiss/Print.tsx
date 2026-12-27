// A kiss that's been, wherever it hangs (docs/kiss.md): drawn once it's looked at, as sharp as the screen, and if it's just come in, ring by ring.
import React, { useEffect, useRef } from 'react';
import type { Kiss } from '../../lib/kiss/kiss';
import { paint, seedOf, type Tone } from '../../lib/kiss/print';
import { calm } from '../../lib/useSeen';

const Print: React.FC<{ kiss: Kiss; tones: readonly [Tone, Tone]; /** Where the heart stands, and how much of the width it has */ at?: number; room?: number; /** From the first ring, in this many seconds */ play?: number; /** It had a gap this many days wide, and the two of them have closed it since: it closes while they look */ was?: number; onShut?: () => void; className?: string; label?: string }> = ({ kiss, tones, at = .5, room = .86, play = 0, was, onShut, className = '', label }) => {
  const ref = useRef<HTMLCanvasElement>(null), seen = useRef(false);
  useEffect(() => {
    const c = ref.current; if (!c) return; let id = 0, on = false;
    const draw = (t = kiss.ms / 1000, open?: number) => { const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const k = Math.min(2.5, window.devicePixelRatio || 1); if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } const x = c.getContext('2d')!; x.setTransform(k, 0, 0, k, 0, 0); paint(x, open === undefined ? kiss : { ...kiss, far: was }, seedOf(kiss), { w, h, at, room, tall: .86, tones }, t, { open }); };
    const shut = () => { seen.current = true; draw(undefined, 1); const from = performance.now() + 700, f = () => { const p = Math.min(1, Math.max(0, (performance.now() - from) / 1500)); draw(undefined, p < 1 ? 1 - p * p * (3 - 2 * p) : undefined); if (p < 1) id = requestAnimationFrame(f); else onShut?.(); }; id = requestAnimationFrame(f); };
    const go = () => { if (was !== undefined && !calm() && !seen.current) { shut(); return; } if (!play || calm() || seen.current) { draw(); return; } seen.current = true; const from = performance.now(), all = kiss.ms / 1000; const f = () => { const p = Math.min(1, (performance.now() - from) / (play * 1000)); draw(p < 1 ? (1 - (1 - p) ** 1.7) * all : all); if (p < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); };
    const ro = new ResizeObserver(() => { if (on && (!play || seen.current) && was === undefined) draw(); }), io = new IntersectionObserver(e => { if (!on && e.some(x => x.isIntersecting)) { on = true; ro.observe(c); go(); io.disconnect(); } }, { rootMargin: play || was !== undefined ? '0px' : '300px' }); io.observe(c);
    return () => { cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); };
  }, [kiss, tones[0].ink, tones[1].ink, at, room, play]);
  return <canvas ref={ref} className={`kiss-print ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-testid="kiss-print" />;
};
export default Print;
