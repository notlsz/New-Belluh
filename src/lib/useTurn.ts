// What a page should turn to once it's there. Bella opens places from anywhere, and the page for it may not be on screen yet, or still be on its way:
// so what's wanted is kept until the page it belongs to takes it, once.
import { useEffect, useRef } from 'react';

let wanted: { what: string; at: number } | null = null;
export const turnTo = (what: string): void => { wanted = { what, at: Date.now() }; window.dispatchEvent(new Event('belluh:turn')); };
/** `mine`: what this page can turn to. What nobody took in twenty seconds isn't wanted any more. */
export function useTurn(mine: readonly string[], run: (what: string) => void): void {
  const last = useRef(run); last.current = run;
  useEffect(() => {
    const look = () => { if (!wanted || !mine.includes(wanted.what)) return; const w = wanted; wanted = null; if (Date.now() - w.at < 20_000) last.current(w.what); };
    look(); window.addEventListener('belluh:turn', look); return () => window.removeEventListener('belluh:turn', look);
  }, []);
}
