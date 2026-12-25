// Has the other one bought it yet? Looked for while both of them are at it, less and less often, and never while nobody's looking (docs/draw-me.md)
import { useEffect, useRef } from 'react';

export function useSold(open: boolean, look: () => Promise<number | null>, onSold: (price: number) => void) {
  const f = useRef({ look, onSold }); f.current = { look, onSold };
  useEffect(() => {
    if (!open) return; let off = false, t = 0; const began = Date.now(), next = () => { t = window.setTimeout(go, Math.min(4000 + (Date.now() - began) / 8, 45_000)); };
    const go = async () => { clearTimeout(t); if (off || document.hidden) return; const p = await f.current.look().catch(() => null); if (off) return; if (p !== null) f.current.onSold(p); else next(); };
    next(); const back = () => { if (!document.hidden) void go(); }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [open]);
}
