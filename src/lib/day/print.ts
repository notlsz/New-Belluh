// The day as something to post, the size of a story (docs/day.md): the number with everything they've outlasted under it, two days that aren't the same one, or the
// invitation to day 999,999. Drawn on this phone; nothing is uploaded.
import { emojiKey } from '../emoji3d';
import { phrases } from '../phrases.ts';
import { Heap } from '../word/heap.ts';
import { SQUARE } from '../word/say.ts';

export const W = 1080, H = 1920;
const INK = '#0f172a', image = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
interface Look { serif: string; rtl: boolean }
type C = CanvasRenderingContext2D;
const tied = (t: string) => /[\u0600-\u06ff\u0900-\u0eff]/.test(t), square = (t: string) => SQUARE.test(t);
function face(c: C, t: string, px: number, how: 'big' | 'text', k: Look) { c.font = how === 'big' ? `${square(t) ? 700 : 400} ${px}px ${k.serif}` : `600 ${px}px Inter, system-ui, sans-serif`; try { (c as any).letterSpacing = how === 'text' || square(t) || tied(t) || k.rtl ? '0px' : `${-.028 * px}px`; } catch { /* an older browser: a little wider */ } }
const cut = (t: string): string[] => (square(t) && !/[\uac00-\ud7af]/.test(t) ? phrases(t) : t.split(/(?<=\s)/));
function rows(c: C, t: string, w: number): string[] { const out: string[] = []; let line = ''; for (const x of cut(t)) { if (line && c.measureText((line + x).trimEnd()).width > w) { out.push(line.trim()); line = x; } else line += x; } if (line.trim()) out.push(line.trim()); return out; }
/** As large as it may be on so many lines; tells where the next thing can begin */
function put(c: C, t: string, x: { y: number; at: number; w: number; max: number; min: number; lines: number; how?: 'big' | 'text'; ink?: string; /** What's under it begins here */ low?: number }, k: Look): number {
  const how = x.how ?? 'big', tall = square(t) ? 1.26 : tied(t) ? 1.42 : how === 'big' ? 1.06 : 1.34; let px = x.max, all: string[] = [];
  for (; px > x.min; px -= 2) { face(c, t, px, how, k); all = rows(c, t, x.w); if (all.length <= x.lines && all.every(l => c.measureText(l).width <= x.w) && (!x.low || x.y + all.length * px * tall <= x.low)) break; }
  face(c, t, px, how, k); all = rows(c, t, x.w); c.fillStyle = x.ink ?? INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let y = x.y + px * (square(t) ? .92 : tied(t) ? 1.02 : .82); for (const l of all) { c.fillText(l, x.at, y); y += px * tall; } return y - px * tall + px * .34;
}
function mark(c: C, foot: string) { c.direction = 'ltr'; c.fillStyle = INK; c.textAlign = 'center'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1812); c.font = '600 34px Inter, sans-serif'; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText(foot, W / 2, 1862); }
async function sheet(bg: string, texts: string, k: Look): Promise<{ cv: HTMLCanvasElement; c: C }> {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.fillStyle = bg; c.fillRect(0, 0, W, H); if (k.rtl) c.direction = 'rtl';
  await Promise.all([document.fonts.load(`${square(texts) ? 700 : 400} 100px ${k.serif}`, texts), document.fonts.load("400 60px 'Belluh Display'", 'Belluh'), document.fonts.load('600 40px Inter', texts)].map(p => p.catch(() => {}))); return { cv, c };
}
const out = (cv: HTMLCanvasElement) => new Promise<Blob | null>(done => cv.toBlob(done, 'image/jpeg', .93));
const heap = async (c: C, pics: string[], top: number, low: number) => {
  const drawn = await Promise.all(pics.map(e => image(`/emoji/big/${emojiKey(e)}.webp`))), h = new Heap(W - 80, low - top); let s = 20270101; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; h.put(pics.map((_, i) => String(i)), rnd); h.settle(900);
  for (const b of h.balls) { const im = drawn[+b.id]; if (!im) continue; const d = b.r * 2.14; c.save(); c.translate(40 + b.x, top + b.y); c.rotate(b.a); c.drawImage(im, -d / 2, -d / 2, d, d); c.restore(); }
};

export async function countPicture(p: { day: string; left: string; than: string; pics: string[]; bg: string; foot: string } & Look): Promise<Blob | null> {
  try {
    const { cv, c } = await sheet(p.bg, p.day + p.left + p.than, p); let y = put(c, p.day, { y: 190, at: W / 2, w: W - 130, max: 300, min: 120, lines: 1 }, p); y = put(c, p.left, { y: y + 22, at: W / 2, w: W - 150, max: 58, min: 40, lines: 1, how: 'text' }, p);
    y = put(c, p.than, { y: y + 64, at: W / 2, w: W - 170, max: 92, min: 52, lines: 3 }, p); await heap(c, p.pics, Math.max(y + 30, 860), 1712); mark(c, p.foot); return await out(cv);
  } catch { return null; }
}
export async function gapPicture(p: { a: { name: string; date: string; why: string }; b: { name: string; date: string; why: string }; apart: string; under: string; bg: [string, string]; foot: string } & Look): Promise<Blob | null> {
  try {
    const { cv, c } = await sheet(p.bg[0], [p.a.name, p.a.date, p.b.name, p.b.date, p.apart, p.under].join(''), p); c.fillStyle = p.bg[1]; c.fillRect(W / 2, 0, W / 2, H);
    [p.a, p.b].forEach((x, i) => { const at = W * (i ? .75 : .25), w = W / 2 - 80; let y = put(c, x.name, { y: 230, at, w, max: 84, min: 44, lines: 1 }, p); y = put(c, x.date, { y: y + 90, at, w, max: 96, min: 46, lines: 3 }, p); if (x.why) put(c, x.why, { y: y + 34, at, w, max: 40, min: 28, lines: 2, how: 'text' }, p); });
    const y = put(c, p.apart, { y: 900, at: W / 2, w: W - 130, max: 190, min: 84, lines: 1 }, p); put(c, p.under, { y: y + 70, at: W / 2, w: W - 190, max: 76, min: 44, lines: 6, low: 1690 }, p); mark(c, p.foot); return await out(cv);
  } catch { return null; }
}
/** One sentence as large as a story takes it, with everything they've outlasted under it. In Japanese and Chinese it breaks at its pause. */
export async function linePicture(p: { line: string; pics: string[]; bg: string; foot: string } & Look): Promise<Blob | null> {
  try {
    const { cv, c } = await sheet(p.bg, p.line, p), said = square(p.line) && !/[\uac00-\ud7af]/.test(p.line) ? p.line.split(/(?<=[、，])/) : null; let y = 200;
    if (said) { let px = 230; for (; px > 70; px -= 2) { face(c, p.line, px, 'big', p); if (said.every(l => c.measureText(l).width <= W - 130)) break; } for (const l of said) y = put(c, l, { y: y + 10, at: W / 2, w: W - 120, max: px, min: px, lines: 1 }, p); }
    else y = put(c, p.line, { y, at: W / 2, w: W - 140, max: 236, min: 90, lines: 4, low: 1010 }, p);
    await heap(c, p.pics, Math.max(y + 40, 960), 1712); mark(c, p.foot); return await out(cv);
  } catch { return null; }
}
/** An invitation, like the ones on a fridge */
export async function invitePicture(p: { save: string; names: string; week: string; date: string; day: string; bg: string; paper: string; foot: string } & Look): Promise<Blob | null> {
  try {
    const { cv, c } = await sheet(p.bg, p.save + p.names + p.week + p.date + p.day, p), top = 230, low = 1650; c.save(); c.shadowColor = 'rgba(15,23,42,.18)'; c.shadowBlur = 70; c.shadowOffsetY = 34; c.fillStyle = p.paper; c.beginPath(); c.roundRect(110, top, W - 220, low - top, 56); c.fill(); c.restore();
    let y = put(c, p.names, { y: top + 120, at: W / 2, w: W - 360, max: 104, min: 52, lines: 2 }, p); y = put(c, p.save, { y: y + 40, at: W / 2, w: W - 360, max: 50, min: 34, lines: 2, how: 'text' }, p);
    y = put(c, p.week, { y: Math.max(y + 110, 760), at: W / 2, w: W - 340, max: 150, min: 70, lines: 1 }, p); put(c, p.date, { y: y + 30, at: W / 2, w: W - 340, max: 150, min: 70, lines: 3 }, p);
    put(c, p.day, { y: low - 190, at: W / 2, w: W - 360, max: 66, min: 40, lines: 1 }, p); mark(c, p.foot); return await out(cv);
  } catch { return null; }
}
/** One envelope, and the year it opens in */
export async function bookPicture(p: { line: string; opens: string; bg: string; foot: string } & Look): Promise<Blob | null> {
  try {
    const { cv, c } = await sheet(p.bg, p.line + p.opens, p), im = await image(`/emoji/big/${emojiKey('💌')}.webp`); put(c, p.line, { y: 230, at: W / 2, w: W - 170, max: 118, min: 60, lines: 4, low: 760 }, p);
    if (im) { c.save(); c.translate(W / 2, 1035); c.rotate(-.07); c.shadowColor = 'rgba(15,23,42,.2)'; c.shadowBlur = 60; c.shadowOffsetY = 34; c.drawImage(im, -270, -270, 540, 540); c.restore(); }
    put(c, p.opens, { y: 1370, at: W / 2, w: W - 150, max: 170, min: 74, lines: 2, low: 1720 }, p); mark(c, p.foot); return await out(cv);
  } catch { return null; }
}
/** Who's been together the longest, as far as a story has room */
export async function listPicture(p: { head: string; sum: string; rows: { n: string; who: string; pic: string }[]; bg: string; foot: string } & Look): Promise<Blob | null> {
  try {
    const { cv, c } = await sheet(p.bg, p.head + p.sum + p.rows.map(r => r.n + r.who).join(''), p); let y = put(c, p.head, { y: 200, at: W / 2, w: W - 170, max: 124, min: 64, lines: 3 }, p); if (p.sum) y = put(c, p.sum, { y: y + 34, at: W / 2, w: W - 170, max: 50, min: 34, lines: 1, how: 'text' }, p);
    const top = Math.max(y + 60, 640), step = Math.min(190, (1690 - top) / p.rows.length), pics = await Promise.all(p.rows.map(r => image(`/emoji/big/${emojiKey(r.pic)}.webp`)));
    p.rows.forEach((r, i) => { const at = top + i * step, size = Math.min(step * .82, 140), im = pics[i], x = p.rtl ? W - 110 : 110, dir = p.rtl ? -1 : 1; if (im) c.drawImage(im, p.rtl ? x - size : x, at + (step - size) / 2, size, size); c.textBaseline = 'middle'; c.textAlign = p.rtl ? 'right' : 'left'; c.fillStyle = INK; face(c, r.n, Math.min(108, step * .62), 'big', p); const nx = x + dir * (size + 34); c.fillText(r.n, nx, at + step / 2 + 4); const nw = c.measureText(r.n).width; let px = 44; face(c, r.who, px, 'text', p); while (px > 24 && c.measureText(r.who).width > W - 110 - size - 34 - nw - 40 - 90) { px -= 2; face(c, r.who, px, 'text', p); } c.fillText(r.who, nx + dir * (nw + 40), at + step / 2 + 8); });
    mark(c, p.foot); return await out(cv);
  } catch { return null; }
}
/** Today's lock screen, drawn on this phone at its own size: what belluh-wall sends every morning, for whoever would rather save one */
export async function wallPicture(p: { day: string; bg: string; ink: string; dark: boolean } & Look): Promise<Blob | null> {
  try {
    const k = window.devicePixelRatio || 1, side = [window.screen.width, window.screen.height].sort((a, b) => a - b), w = side[0] < 500 ? Math.round(side[0] * k) : 1290, h = side[0] < 500 ? Math.round(side[1] * k) : 2796, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!, [bg, ink] = p.dark ? [p.ink, p.bg] : [p.bg, p.ink]; c.fillStyle = bg; c.fillRect(0, 0, w, h); if (p.rtl) c.direction = 'rtl';
    await document.fonts.load(`${square(p.day) ? 700 : 400} 100px ${p.serif}`, p.day).catch(() => {}); let px = w * .36; for (; px > 60; px -= 4) { face(c, p.day, px, 'big', p); if (c.measureText(p.day).width <= w * .86) break; } c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(p.day, w / 2, h * .52 + px * .3); c.direction = 'ltr'; c.font = `400 ${Math.round(w * .05)}px 'Belluh Display', Georgia, serif`; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText('Belluh', w / 2, h * .52 + px * .3 + w * .17);
    return await new Promise<Blob | null>(done => cv.toBlob(done, 'image/jpeg', .95));
  } catch { return null; }
}
