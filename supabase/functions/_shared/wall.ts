// The day on a lock screen (docs/day.md, "The lock screen"): a phone asks for it every morning and gets one solid color with the number on it, in its language, at its size. Nothing is
// looked up and nothing is kept: the day it started, the time zone and the look are all in the address. Put together from pictures drawn beforehand (wallart.ts), so it takes a few
// hundredths of a second. Pure but for the platform's own streams, so it's tested in Node (tests/wall.test.ts).
import { DIGITS, EM, FOOT, WORDS, type Pic } from './wallart.ts';

export interface Wall { d: string; tz: string; tag: string; bg: string; w: number; h: number }
const between = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** What an address asks for, or null when it isn't one of ours */
export function wallOf(q: URLSearchParams): Wall | null {
  const m = /^(\d{4})(\d\d)(\d\d)$/.exec(q.get('d') ?? ''), bg = (q.get('c') ?? '').toLowerCase(); if (!m) return null;
  const at = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (at.getUTCMonth() !== +m[2] - 1 || +m[1] < 1940) return null;
  let tz = q.get('z') ?? 'UTC', tag = q.get('l') ?? 'en'; try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { tz = 'UTC'; } try { tag = Intl.getCanonicalLocales(tag)[0] ?? 'en'; } catch { tag = 'en'; }
  return { d: `${m[1]}-${m[2]}-${m[3]}`, tz, tag, bg: /^[0-9a-f]{6}$/.test(bg) ? bg : 'cfe8f2', w: Math.round(between(Number(q.get('w')) || 1290, 640, 1700)), h: Math.round(between(Number(q.get('h')) || 2796, 1136, 3400)) };
}
/** Which day it is there, day 1 being the day itself; null before it */
export function dayThere(d: string, tz: string, now = new Date()): number | null {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now).map(x => [x.type, Number(x.value)])), [y, m, k] = d.split('-').map(Number), n = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(y, m - 1, k)) / 86_400_000) + 1; return n >= 1 && n <= 999_999 ? n : null;
}
/** A day that counts: the hundreds of the first year, 500, every thousand, and every year. The picture is turned round on it, light on dark. */
export function bigThere(d: string, tz: string, n: number, now = new Date()): boolean {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now).map(x => [x.type, Number(x.value)])), [y, m, k] = d.split('-').map(Number), last = new Date(Date.UTC(p.year, m, 0)).getUTCDate();
  return [100, 200, 300, 500].includes(n) || n % 1000 === 0 || (p.year > y && p.month === m && p.day === Math.min(k, last));
}

const flat = async (b64: string, w: number, h: number): Promise<Uint8Array> => { const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), out = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); if (out.length !== w * h) throw new Error('picture'); return out; };
const had = new Map<Pic, Promise<Uint8Array>>(), greys = (p: Pic) => { let x = had.get(p); if (!x) { x = flat(p[5], p[3], p[4]); had.set(p, x); } return x; };

/** The pictures of a number in a language, from left to right. A mark nobody drew is left out: 1 413 is still 1413. */
export function piecesOf(n: number, tag: string): Pic[] {
  const lang = tag.split('-')[0], word = WORDS[tag] ?? WORDS[lang === 'no' ? 'nb' : lang === 'zh' && /-(HK|MO)\b/.test(tag) ? 'zh-HK' : lang === 'zh' && /-(TW|Hant)\b/.test(tag) ? 'zh-TW' : lang] ?? WORDS.en; let s = ''; try { s = new Intl.NumberFormat(tag).format(n); } catch { s = String(n); } if ([...s].filter(c => DIGITS[c]).length < String(n).length) s = String(n);
  return [word.a, ...[...s].map(c => DIGITS[c] ?? null), word.z].filter((p): p is Pic => !!p);
}
/** Draws them side by side on a line, `em` high, starting at x */
async function put(on: Uint8Array, w: number, h: number, pics: Pic[], em: number, x: number, line: number) {
  const k = em / EM;
  for (const p of pics) {
    if (p[3]) {
      const g = await greys(p), [, px, py, pw, ph] = p, x0 = x + px * k, y0 = line + py * k, ax = Math.max(0, Math.floor(x0)), bx = Math.min(w, Math.ceil(x0 + pw * k)), ay = Math.max(0, Math.floor(y0)), by = Math.min(h, Math.ceil(y0 + ph * k));
      // Every dot is the mean of what lies under it, so nothing gets jagged on the way down
      for (let Y = ay; Y < by; Y++) for (let X = ax; X < bx; X++) {
        const u0 = Math.max(0, (X - x0) / k), u1 = Math.min(pw, (X + 1 - x0) / k), v0 = Math.max(0, (Y - y0) / k), v1 = Math.min(ph, (Y + 1 - y0) / k); let sum = 0;
        for (let v = Math.floor(v0); v < v1; v++) { const dv = Math.min(v + 1, v1) - Math.max(v, v0); for (let u = Math.floor(u0); u < u1; u++) sum += g[v * pw + u] * dv * (Math.min(u + 1, u1) - Math.max(u, u0)); }
        const a = Math.round(sum * k * k), i = Y * w + X; if (a > on[i]) on[i] = a;
      }
    }
    x += p[0] * k;
  }
}
const wide = (pics: Pic[]) => { if (!pics.length) return { from: 0, to: 0 }; const adv = pics.slice(0, -1).reduce((n, p) => n + p[0], 0), last = pics[pics.length - 1]; return { from: pics[0][1], to: adv + last[1] + last[3] }; };

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type: string, data: Uint8Array): Uint8Array { const out = new Uint8Array(12 + data.length), v = new DataView(out.buffer); v.setUint32(0, data.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); out.set(data, 8); v.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length))); return out; }
const rgb = (hex: string): [number, number, number] => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/** Which ink can be read on it */
export const inkOn = (bg: string): string => { const [r, g, b] = rgb(bg).map(v => (v / 255 <= .03928 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b > .32 ? '0f172a' : 'ffffff'; };

export async function wallPng(a: Wall, now = new Date()): Promise<Uint8Array | null> {
  const n = dayThere(a.d, a.tz, now); if (!n) return null; const pics = piecesOf(n, a.tag), { from, to } = wide(pics), on = new Uint8Array(a.w * a.h);
  // As wide as the phone, and no higher than a third of its width: day 9 isn't a poster. In the middle, under the clock and over what comes in.
  const em = Math.min(a.w * .86 / ((to - from) / EM), a.w * .36), top = Math.min(...pics.filter(p => p[3]).map(p => p[2])) / EM * em, low = Math.max(...pics.map(p => p[2] + p[4])) / EM * em, line = Math.round(a.h * .52 - (top + low) / 2);
  await put(on, a.w, a.h, pics, em, (a.w - (to - from) * em / EM) / 2 - from * em / EM, line);
  const small = a.w * .05 * 4, f = wide([FOOT]); await put(on, a.w, a.h, [FOOT], small, (a.w - (f.to - f.from) * small / EM) / 2 - f.from * small / EM, Math.round(line + low + a.w * .115));
  const big = bigThere(a.d, a.tz, n, now), ink0 = inkOn(a.bg), bg = rgb(big ? ink0 : a.bg), ink = rgb(big ? a.bg : ink0), SHADES = 32, rows = new Uint8Array((a.w + 1) * a.h), pal = new Uint8Array(SHADES * 3);
  for (let i = 0; i < SHADES; i++) for (let c = 0; c < 3; c++) pal[i * 3 + c] = Math.round(bg[c] + (ink[c] - bg[c]) * i / (SHADES - 1));
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const v = on[y * a.w + x]; if (v) rows[y * (a.w + 1) + 1 + x] = Math.round(v / 255 * (SHADES - 1)); }
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, a.w); v.setUint32(4, a.h); head[8] = 8; head[9] = 3;
  const data = new Uint8Array(await new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const parts = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', head), chunk('PLTE', pal), chunk('IDAT', data), chunk('IEND', new Uint8Array())], out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
