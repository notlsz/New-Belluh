// Words as large as the room they have: somebody's own line is four words one day and forty the next, in any language.
import React, { useEffect, useLayoutEffect, useRef } from 'react';

const useDraw = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Its parent is the room (it needs a height of its own: flex-1 min-h-0). Past the smallest size, the end is cut off. */
const Fit: React.FC<{ text: string; max: number; min?: number; className?: string; as?: 'p' | 'h2'; /** All on one line */ one?: boolean }> = ({ text, max, min = 19, className = '', as: Tag = 'h2', one }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  useDraw(() => {
    const el = ref.current, box = el?.parentElement;
    if (!el || !box) return;
    const fits = () => {
      el.style.maxHeight = 'none'; el.style.webkitLineClamp = 'unset'; el.style.display = 'block';
      let s = max;
      for (; s > min; s -= s > 30 ? 2 : 1) { el.style.fontSize = `${s}px`; if (el.scrollHeight <= box.clientHeight + 1 && el.scrollWidth <= box.clientWidth + 1) break; }
      el.style.fontSize = `${s}px`;
      if (el.scrollHeight > box.clientHeight + 1) { const line = parseFloat(getComputedStyle(el).lineHeight) || s * 1.2; Object.assign(el.style, { display: '-webkit-box', webkitBoxOrient: 'vertical', webkitLineClamp: String(Math.max(1, Math.floor(box.clientHeight / line))), overflow: 'hidden' }); }
    };
    fits();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(fits) : null;
    ro?.observe(box); document.fonts?.ready.then(fits).catch(() => {});
    return () => ro?.disconnect();
  }, [text, max, min]);
  return <Tag ref={ref as any} className={`fit font-display text-slate-900 ${one ? 'whitespace-nowrap' : ''} ${className}`} style={{ fontSize: max }}>{text}</Tag>;
};

export default Fit;
