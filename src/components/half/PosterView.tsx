// The finished picture on the screen: the very drawing that's sent (src/lib/half/poster.ts), with the two halves coming in
// from either side the first time and meeting in the middle.
import React, { useEffect, useRef } from 'react';
import { drawPoster, H, lettersFor, W, type Poster } from '../../lib/half/poster';
import { frameAt, MEET, LENGTH } from '../../lib/half/film';
import { buzz } from '../../lib/buzz';

const PosterView: React.FC<{ poster: Poster; /** Bring the halves in */ play?: boolean; onMet?: () => void; className?: string; label: string }> = ({ poster, play, onMet, className = '', label }) => {
  const ref = useRef<HTMLCanvasElement>(null), met = useRef(onMet), played = useRef(false); met.current = onMet;
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d'); if (!cv || !c) return;
    let raf = 0, off = false, felt = false;
    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // As tall as the room, and as wide as it too: the colors and the people go on to the edges of the screen. Where they meet is
    // on a whole pixel, or the color behind shows through as a hair down the middle of the face
    const draw = (apart = 0, said = 1) => { const k = cv.height / H, past = Math.max(0, (cv.width / k - W) / 2) + 1 / k; c.setTransform(k, 0, 0, k, Math.round(cv.width / 2) - (W / 2) * k, 0); c.imageSmoothingQuality = 'high'; drawPoster(c, poster, apart, said, past); };
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1), h = Math.round(Math.min(r.height, r.width * H / W) * d), w = Math.round(r.width * d); if (h && w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; return true; } return false; };
    void lettersFor(poster).then(() => {
      if (off) return; fit();
      if (!play || calm || played.current) { draw(); if (play && !played.current) { played.current = true; met.current?.(); } return; }
      const t0 = performance.now();
      const step = () => {
        if (off) return;
        const t = (performance.now() - t0) / 1000, { apart, said } = frameAt(t); draw(apart, said);
        if (t >= MEET && !felt) { felt = true; buzz([22, 40, 12]); }
        if (t < LENGTH) raf = requestAnimationFrame(step); else { played.current = true; draw(); met.current?.(); }
      };
      step();
    });
    const ro = new ResizeObserver(() => { if (fit() && (played.current || !play)) draw(); }); ro.observe(cv);
    return () => { off = true; cancelAnimationFrame(raf); ro.disconnect(); };
  }, [poster, play]);
  return <canvas ref={ref} role="img" aria-label={label} className={className} data-testid="poster" />;
};
export default PosterView;
