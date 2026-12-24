// A half: one side of a face, a line told on the person it's for, and when and where it was taken. It travels as one small
// sealed packet. The key is only ever in the link, after the #, which a browser never sends to a server: Belluh carries
// packets it can't open, and drops them after a week.
import { nameFrom } from '../invite.ts';

export type Side = 'left' | 'right';
export interface Told { /** One of the lines in src/i18n/ui/tells.ts, so each reads it in their own language */ n?: number; /** Or their own words */ own?: string }
export interface HalfFacts { name: string; told: Told | null; /** 2026-12-31T23:59:41, where they were */ at: string; /** Minutes from UTC there */ off: number; /** Where the photo ends on the sheet, and where the hair begins, 0 to 1 */ ends: number; top: number; v: 1 }
export interface Half extends HalfFacts { side: Side; /** The cut-out: grey on the left, how solid on the right at half the size (pack.ts) */ picture: Blob }

/** The sheet every face is laid on (native/half/half.c): each half is 620 wide, and only a tall hat needs all of it */
export const SHEET = { w: 1240, h: 1500, eyes: 640, mouth: 930, chin: 1110 };

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{12}$/.test(v);
export const newKey = (): string => b64(crypto.getRandomValues(new Uint8Array(16)));
export const isKey = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{22}$/.test(v);

/** belluh.com/ja/half#ab3dk9xmq2vz.Zk3...: the packet's number, then the key */
export const halfHash = (id: string, key: string) => `#${id}.${key}`;
export function halfIn(hash: string): { id: string; key: string } | null {
  const [id, key] = hash.replace(/^#/, '').split('.');
  return isId(id) && isKey(key) ? { id, key } : null;
}
/** Shows Belluh that whoever asks for a packet to be dropped has the link, without showing it the key */
export async function proofOf(key: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(`belluh-half:${key}`));
  return b64(new Uint8Array(h).slice(0, 18));
}

const secret = (key: string) => crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['encrypt', 'decrypt']);
/** Facts and picture in one piece, then sealed. The side is part of the seal, so one half can't be passed off as the other. */
export async function seal(h: Half, key: string): Promise<Uint8Array> {
  const { picture, side, ...facts } = h, head = enc.encode(JSON.stringify(facts)), body = new Uint8Array(await picture.arrayBuffer());
  const plain = new Uint8Array(4 + head.length + body.length); new DataView(plain.buffer).setUint32(0, head.length); plain.set(head, 4); plain.set(body, 4 + head.length);
  const iv = crypto.getRandomValues(new Uint8Array(12)), shut = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(side) }, await secret(key), plain);
  const out = new Uint8Array(12 + shut.byteLength); out.set(iv); out.set(new Uint8Array(shut), 12); return out;
}
export async function unseal(bytes: ArrayBuffer | Uint8Array, key: string, side: Side): Promise<Half> {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: enc.encode(side) }, await secret(key), b.slice(12)));
  const n = new DataView(plain.buffer).getUint32(0), f = JSON.parse(dec.decode(plain.slice(4, 4 + n)));
  return { ...tidyFacts(f), side, picture: new Blob([plain.slice(4 + n)], { type: 'image/jpeg' }) };
}

/** A line of their own: one line, and short enough for the poster */
export const TELL_MAX = 60;
export const ownWords = (s: unknown): string => (typeof s === 'string' ? s.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, TELL_MAX) : '');
const part = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : hi === 1 ? 1 : 0.1);
/** Whatever the other phone sealed is read as if a stranger wrote it */
export function tidyFacts(f: any): HalfFacts {
  const own = ownWords(f?.told?.own), n = Number.isInteger(f?.told?.n) && f.told.n >= 0 && f.told.n < 200 ? f.told.n as number : undefined;
  return { v: 1, name: nameFrom(typeof f?.name === 'string' ? f.name : ''), told: own ? { own } : n !== undefined ? { n } : null, at: /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(f?.at) ? f.at : '', off: Number.isInteger(f?.off) && Math.abs(f.off) <= 900 ? f.off : 0, ends: part(f?.ends, 0.7, 1), top: part(f?.top, 0, 0.4) };
}

const two = (n: number) => String(n).padStart(2, '0');
/** The clock on the wall where they are */
export function stamp(d = new Date()): { at: string; off: number } {
  return { at: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`, off: -d.getTimezoneOffset() };
}
const utc = (h: HalfFacts) => Date.parse(`${h.at}Z`) - h.off * 60_000;
/** What the two clocks say together: seconds between the two pictures, hours between the two places, and whether one of them
 *  was already in another day, or another year */
export function between(a: HalfFacts, b: HalfFacts): { seconds: number; hours: number; days: boolean; years: boolean } | null {
  if (!a.at || !b.at) return null;
  return { seconds: Math.round(Math.abs(utc(a) - utc(b)) / 1000), hours: Math.abs(a.off - b.off) / 60, days: a.at.slice(0, 10) !== b.at.slice(0, 10), years: a.at.slice(0, 4) !== b.at.slice(0, 4) };
}
