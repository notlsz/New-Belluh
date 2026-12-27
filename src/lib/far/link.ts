// The way in for somebody far away (docs/afar.md): belluh.com/kiss#far=…, with the room behind the #, which no server is ever sent, and the first name and the color of whoever sent it
// if there's one. Pure, so it's tested (tests/afar.test.ts).
import { nameFrom } from '../invite.ts';

export interface FarIn { room: string; name: string; color: string | null }
const ROOM = /^[a-z2-9]{20}$/, LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
export const newRoom = (): string => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => LETTERS[b % LETTERS.length]).join('');
export function farLink(origin: string, path: string, x: { room: string; name?: string; color?: string | null }): string {
  const q = new URLSearchParams({ far: x.room }), n = nameFrom(x.name); if (n) q.set('n', n); if (x.color && /^[a-z0-9-]{2,16}$/.test(x.color)) q.set('c', x.color); return `${origin}${path}#${q}`;
}
/** Null for anything that isn't one: it may have come from anybody */
export function farIn(hash: string): FarIn | null {
  const q = new URLSearchParams(hash.replace(/^#/, '')), room = q.get('far') ?? '', c = q.get('c') ?? ''; return ROOM.test(room) ? { room, name: nameFrom(q.get('n')), color: /^[a-z0-9-]{2,16}$/.test(c) ? c : null } : null;
}
