import { useEffect, useRef, useState } from 'react';

/** True once an element is about to come into view, and from then on. For what shouldn't cost a visitor anything until
 *  they get close to it: a strip of logos, a line that types itself. */
export function useNear<T extends Element>(margin = '700px 0px') {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near, margin]);
  return [ref, near] as const;
}
