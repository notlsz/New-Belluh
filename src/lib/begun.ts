// What somebody said on the first cards, held on this device until the server has it. Home opens at once and saving follows, so closing
// the page a second too early loses nothing: whatever is still here is saved the next time they come (docs/one-tap.md).
export interface Begun { me: string | null; name: string; line: string; one: string | null; met: string | null; at: string }
const key = (id: string) => `belluh_begun:${id}`;
const some = (b: Begun) => !!(b.me || b.name || b.line || b.one || b.met);

export function holdBegun(id: string, b: Begun): void {
  try { if (some(b)) localStorage.setItem(key(id), JSON.stringify(b)); else localStorage.removeItem(key(id)); } catch { /* storage blocked: it's still on its way */ }
}
export function heldBegun(id: string): Begun | null {
  try {
    const b = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as Partial<Begun> | null, text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
    if (!b || typeof b !== 'object') return null;
    const held: Begun = { me: text(b.me, 80) || null, name: text(b.name, 80), line: text(b.line, 600), one: text(b.one, 10) || null, met: text(b.met, 20) || null, at: Number.isFinite(Date.parse(String(b.at))) ? String(b.at) : new Date().toISOString() };
    return some(held) ? held : null;
  } catch { return null; }
}
export function dropBegun(id: string): void { try { localStorage.removeItem(key(id)); } catch { /* storage blocked */ } }
/** Their first line on Home while the server is giving it a number of its own */
export const FIRST_LINE = 'first-line';
