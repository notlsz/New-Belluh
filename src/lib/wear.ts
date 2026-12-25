// Putting a color on (src/lib/colors.ts): every ground asks for --own first (ground() in deck.ts), and with nothing worn each card has
// its own. The new color spreads from under the finger, over everything at once.
import { flushSync } from 'react-dom';
import { THEMES } from '../constants';
import { colorOf, shades } from './colors';
import { calm } from './useSeen';

export function wear(key: string | null | undefined): void {
  const root = document.documentElement, c = colorOf(key), set = (k: string, v?: string) => (v ? root.style.setProperty(k, v) : root.style.removeProperty(k));
  set('--own', c?.bg); set('--own-soft', c?.soft); set('--own-ink', c?.ink); set('--own-shell', c?.shell); set('--own-deep', c?.deep);
  const all: Record<string, string> = c ? shades(c) : (THEMES.pink as Record<string, string>);
  for (const [k, v] of Object.entries(all)) root.style.setProperty(`--color-belluh-${k}`, v);
  const h = all[300]; root.style.setProperty('--color-belluh-300-rgb', [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', '));
}

export interface At { x: number; y: number }
export const middleOf = (el: Element): At => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
/** What changes shows in a circle that grows from here. Where the browser can't, or somebody would rather nothing moved, it just changes. */
export function splash(at: At | null, change: () => void): void {
  const d = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void> } }, root = document.documentElement;
  if (!at || !d.startViewTransition || calm()) { change(); return; }
  root.dataset.splash = '';
  const far = Math.hypot(Math.max(at.x, innerWidth - at.x), Math.max(at.y, innerHeight - at.y)), t = d.startViewTransition(() => flushSync(change));
  t.ready.then(() => root.animate({ clipPath: [`circle(0px at ${at.x}px ${at.y}px)`, `circle(${far}px at ${at.x}px ${at.y}px)`] }, { duration: 560, easing: 'cubic-bezier(.3,.1,.25,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  t.finished.catch(() => {}).finally(() => { delete root.dataset.splash; });
}
