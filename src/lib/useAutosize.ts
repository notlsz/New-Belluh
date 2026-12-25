import { useEffect, useLayoutEffect, useRef } from 'react';

const useDraw = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A text box as tall as what's in it, up to `max`; past that it scrolls */
export function useAutosize(value: string, max = 150) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useDraw(() => {
    const el = ref.current; if (!el) return;
    el.style.height = 'auto'; const h = el.scrollHeight;
    el.style.height = value ? `${Math.min(h, max)}px` : ''; el.style.overflowY = h > max && value ? 'auto' : 'hidden';
  }, [value, max]);
  return ref;
}
