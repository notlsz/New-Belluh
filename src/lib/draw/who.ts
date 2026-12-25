// The two of them as the museum sees them: whose room is which color, and what's been unveiled on this device (docs/draw-me.md)
import { toLch } from '../colors.ts';
import { firstOf } from '../jinx.ts';
import { roomOf } from './day.ts';
import { ROOMS, type Room } from './work.ts';

export interface One { id: string; name: string; color: string | null }
const apart = (a: Room, b: Room) => { const d = Math.abs(toLch(a.frame)[2] - toLch(b.frame)[2]); return Math.min(d, 360 - d) > 28; };
/** Each of them has a room in the color they wear, or rose and blue. Too alike to tell whose is whose, and the second one gives way, on both phones. */
export function roomsOf(me: One, them: One | null): { mine: Room; theirs: Room } {
  const first = !them || firstOf(me.id, them.id), [a, b] = first ? [me, them] : [them, me], one = roomOf(a?.color, true), own = roomOf(b?.color, false), two = apart(one, own) ? own : apart(one, ROOMS[1]) ? ROOMS[1] : ROOMS[0];
  return first ? { mine: one, theirs: two } : { mine: two, theirs: one };
}
const SEEN = 'belluh_unveiled';
const list = (): string[] => { try { const a = JSON.parse(localStorage.getItem(SEEN) ?? '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch { return []; } };
export const wasUnveiled = (me: string, day: string): boolean => list().includes(`${me}:${day}`);
export const keepUnveiled = (me: string, day: string) => { try { const k = `${me}:${day}`; localStorage.setItem(SEEN, JSON.stringify([k, ...list().filter(x => x !== k)].slice(0, 60))); } catch { /* storage off: the cloth is on again */ } };
