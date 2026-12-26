// Along the museum's wall (docs/draw-me.md): what hangs where, newest first, a room for each month. The drawings, and between them what the two of
// them wrote and photographed that day. Everything has its place before it's drawn, so only what's in view has to be. Pure, so it's tested.
import { baysOf, type Row } from './day.ts';
import type { Hung as OurKiss } from '../../services/kiss.ts';

export interface Hung { id: string; day: string; text: string; photo: string | null; who: string; at: number; /** They were caught saying this word that day, and how often (docs/dont-say-it.md) */ said?: string; times?: number; /** The day's kiss (docs/kiss.md) */ kiss?: OurKiss }
export type Stop = { x: number; w: number; key: string; room: string } & (
  | { kind: 'room'; n: number } | { kind: 'work'; row: Row; /** The first of its day says which day that was */ day: string | null }
  | { kind: 'empty'; day: string; /** Who didn't come */ who: 'me' | 'them' } | { kind: 'photo' | 'line' | 'kiss'; hung: Hung; day: string | null } | { kind: 'end'; day: string });
/** `f`: how wide a frame is. A pair hangs close together, a day a step apart, a room two. */
export function walkOf(rows: Row[], hung: Hung[], today: string, f: number, from: number, done: boolean): { stops: Stop[]; wide: number } {
  const bays = new Map(baysOf(rows, today).map(b => [b.day, b])), by = new Map<string, Hung[]>(); for (const h of hung) by.set(h.day, [...(by.get(h.day) ?? []), h]);
  const days = [...new Set([...bays.keys(), ...by.keys()])].sort().reverse(), near = Math.round(f * .1), step = Math.round(f * .34), stops: Stop[] = []; let x = from, room = '';
  // A room has its name over the door; the one somebody comes in by is this month's, and needs none
  const count = new Map<string, number>(); for (const d of days) count.set(d.slice(0, 7), (count.get(d.slice(0, 7)) ?? 0) + (bays.get(d)?.works.length ?? 0) + (by.get(d)?.length ?? 0));
  for (const day of days) {
    const m = day.slice(0, 7); if (m !== room) { const door = !!room || m !== today.slice(0, 7); room = m; x += step; if (door) { const w = Math.round(f * 1.12); stops.push({ kind: 'room', key: m, room, x, w, n: count.get(m) ?? 0 }); x += w + near * 2; } }
    let first: string | null = day; const put = (s: any, w: number, gap: number) => { stops.push({ ...s, room, x, w }); x += w + gap; first = null; }, bay = bays.get(day);
    // The one thing they did that day is first, then what they drew, then what they wrote
    const others = (by.get(day) ?? []).sort((a, b) => b.at - a.at), hang = (h: Hung) => put({ kind: h.kiss ? 'kiss' : h.photo ? 'photo' : 'line', key: h.id, hung: h, day: first }, Math.round(f * (h.kiss ? 1 : h.photo ? .8 : 1.05)), h.kiss ? near : Math.round(near * 1.6));
    for (const h of others) if (h.kiss) hang(h);
    for (const row of bay?.works ?? []) put({ kind: 'work', key: `${row.day}/${row.slot}/${row.mine}`, row, day: first }, f, near);
    if (bay?.missed) put({ kind: 'empty', key: `${day}/none`, day, who: bay.missed }, f, near);
    for (const h of others) if (!h.kiss) hang(h);
    x += step - near;
  }
  if (done && days.length) { const w = Math.round(f * 1.12), day = days[days.length - 1]; x += near; stops.push({ kind: 'end', key: 'end', room, x, w, day }); x += w; }
  return { stops, wide: x + near * 2 };
}
/** What's in view, and a little on either side */
export const inView = (stops: Stop[], at: number, wide: number): Stop[] => stops.filter(s => s.x + s.w > at - wide * .7 && s.x < at + wide * 1.7);
/** Which room somebody's standing in */
export const roomAt = (stops: Stop[], at: number, wide: number): string => { const mid = at + wide * .5; let r = stops[0]?.room ?? ''; for (const s of stops) if (s.x <= mid) r = s.room; else break; return r; };
