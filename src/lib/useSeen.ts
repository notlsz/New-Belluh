import { useEffect, useRef, useState } from 'react';

export const calm = (): boolean => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Something that plays once, when it's looked at. The page arrives with it drawn ('still'), so nothing is missing without a
 *  script or for someone who'd rather it didn't move. What's still below the screen then waits, and goes when it comes up. */
export function useSeen<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [play, setPlay] = useState<'still' | 'wait' | 'go'>('still');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || calm() || el.getBoundingClientRect().top < window.innerHeight * 0.8) return;
    setPlay('wait');
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setPlay('go'); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, play] as const;
}
