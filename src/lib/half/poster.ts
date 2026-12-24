// The picture people send: two halves on two colors, what was told on each, and the question. Drawn on this phone at the
// size of a story, still or moving (film.ts), in the reader's own words.
import { phrases } from '../phrases.ts';
import { SHEET } from './half.ts';

/** Two colors that belong together: the first pair is Belluh's own */
export const PAIRS: [string, string][] = [['#9bbecb', '#f0addd'], ['#f6d264', '#c3b2f0'], ['#a5d9b8', '#f9b296'], ['#f0addd', '#f6d264'], ['#c3b2f0', '#a5d9b8']];
export const INK = '#0f172a';
export const W = 1080, H = 1920;

export interface Poster {
  left: CanvasImageSource & { width: number; height: number }; right: CanvasImageSource & { width: number; height: number };
  /** Where the photos end on the sheet, and where the hair begins, 0 to 1 */
  ends: number; top: number;
  pair: [string, string];
  title: string; names: [string, string]; tells: [string, string]; clocks?: [string, string] | null;
  /** Between the picture and the address: what's at stake, or how far apart they were */
  line?: string; foot: string; serif: string; cjk: boolean;
}

/** Breaks a line where it no longer fits: between words, or between phrases where a language has no spaces (src/lib/phrases.ts) */
export function wrap(c: Pick<CanvasRenderingContext2D, 'measureText'>, text: string, width: number): string[] {
  const wide = (s: string) => c.measureText(s.trimEnd()).width > width, parts = phrases(text).flatMap(p => (wide(p) ? [...p] : [p])), out: string[] = [];
  let line = '';
  for (const p of parts) { if (line && wide(line + p) && !/^[、。，！？」』）”’]/.test(p)) { out.push(line.trimEnd()); line = p; } else line += p; }
  if (line.trim()) out.push(line.trimEnd());
  return out;
}
/** Even lines read better than a long one and a short one; a comma in Japanese or Chinese is where the line breathes */
function balanced(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const breath = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? text.split(/(?<=[、，])/).filter(Boolean) : [];
  if (breath.length === 2) return c.measureText(text).width <= width ? [text] : breath;
  const n = wrap(c, text, width).length; if (n < 2) return wrap(c, text, width);
  let w = width; while (w > width * 0.5 && wrap(c, text, w - 16).length === n) w -= 16;
  return wrap(c, text, w);
}

export async function lettersFor(p: Pick<Poster, 'serif' | 'cjk' | 'title' | 'names' | 'foot'>): Promise<void> {
  await Promise.all([document.fonts.load(`${p.cjk ? 700 : 400} 100px ${p.serif}`, `${p.title}${p.names.join('')}${p.foot}Belluh`), document.fonts.load('600 40px Inter', p.names.join(''))]).catch(() => {});
}

/** The lowest place on the sheet that's still photo, a little before it fades */
const bottom = (ends: number) => Math.max(SHEET.chin + 70, Math.min(SHEET.h, ends * SHEET.h - 46));

/** `apart`: how far the two halves still are from each other, 0 to 1. `said`: how much of the words is there, 0 to 1.
 *  `past`: how far the colors and the people go on beyond the poster's sides, on a screen that's wider. */
export function drawPoster(c: CanvasRenderingContext2D, p: Poster, apart = 0, said = 1, past = 0): void {
  const mid = W / 2, big = (px: number) => { c.font = `${p.cjk ? 700 : 400} ${px}px ${p.serif}`; try { (c as any).letterSpacing = p.cjk ? '0px' : `${-0.028 * px}px`; } catch { /* older browsers: a little wider */ } };
  const small = (px: number, w = 600) => { c.font = `${w} ${px}px Inter, sans-serif`; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } };
  c.save(); c.textBaseline = 'alphabetic';
  ([0, 1] as const).forEach(i => { c.fillStyle = p.pair[i]; c.fillRect(i ? mid : -past, 0, mid + past, H); });

  // The question first, so a head can stand in front of it, the way it does on a magazine
  c.globalAlpha = said; c.fillStyle = INK; c.textAlign = 'center';
  let t = 128, head: string[]; do { big(t); head = balanced(c, p.title, W - 150); t -= 4; } while ((head.length > 2 || head.some(l => c.measureText(l).width > W - 130)) && t > 60);
  t += 4; const base = head.length === 1 ? 232 : 166; head.forEach((l, i) => c.fillText(l, mid, base + i * t * 0.98)); const under = base + (head.length - 1) * t * 0.98;

  // What was told, measured before the picture is drawn: the picture stands on it
  const room = mid - 70 - 34; let px = 40, lines: string[][] = [];
  for (; px >= 28; px -= 2) { small(px); lines = p.tells.map(x => (x ? wrap(c, x, room) : [])); if (lines.every(l => l.length <= 3)) break; }
  const rows = Math.max(lines[0].length, lines[1].length, 1), lh = px * 1.28, floor = 1640 - (92 + (p.clocks ? 46 : 0) + rows * lh);
  // Tall hair may cover the foot of the question and no more: past that the picture is a little smaller
  const cut = bottom(p.ends), z = Math.max(0.87, Math.min(1, (floor - under + t * 0.3) / Math.max(1, cut - p.top * SHEET.h)));
  c.globalAlpha = 1;
  ([0, 1] as const).forEach(i => {
    const im = i ? p.right : p.left, k = im.height / SHEET.h, w = (SHEET.w / 2) * z, shift = apart * (mid + past + 90) * (i ? 1 : -1);
    c.save(); c.beginPath(); c.rect(i ? mid : -past, 0, mid + past, floor); c.clip(); c.drawImage(im, 0, 0, im.width, cut * k, (i ? mid : mid - w) + shift, floor - cut * z, w, cut * z); c.restore();
  });

  c.globalAlpha = said; c.fillStyle = INK; c.textAlign = 'left';
  ([0, 1] as const).forEach(i => {
    const x = i ? mid + 38 : 70; let y = floor + 78, s = 66; big(s); while (c.measureText(p.names[i]).width > room && s > 34) { s -= 3; big(s); }
    c.fillText(p.names[i], x, y); small(30); if (p.clocks) { c.fillText(p.clocks[i], x, y += 46); }
    small(px); lines[i].forEach((l, n) => c.fillText(l, x, y + 14 + lh * (n + 1) - lh * 0.2));
  });
  c.textAlign = 'center';
  if (p.line) { let s = 38; small(s); while (c.measureText(p.line).width > W - 130 && s > 24) { s -= 2; small(s); } c.fillText(p.line, mid, 1738); }
  c.font = `400 60px 'Belluh Display', Georgia, serif`; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ }
  c.fillText(p.foot, mid, 1822);
  c.restore();
}

/** Only the two of them, for a lock screen or a frame */
export function drawPlain(c: CanvasRenderingContext2D, p: Pick<Poster, 'left' | 'right' | 'ends' | 'top' | 'pair'>): void {
  const mid = W / 2, cut = bottom(p.ends), z = Math.max(1, 1330 / Math.max(900, cut - p.top * SHEET.h)), w = (SHEET.w / 2) * z;
  c.save(); ([0, 1] as const).forEach(i => {
    const im = i ? p.right : p.left, k = im.height / SHEET.h; c.fillStyle = p.pair[i]; c.fillRect(i * mid, 0, mid, H);
    c.save(); c.beginPath(); c.rect(i * mid, 0, mid, H); c.clip(); c.drawImage(im, 0, 0, im.width, cut * k, i ? mid : mid - w, H - cut * z, w, cut * z); c.restore();
  }); c.restore();
}

export async function still(draw: (c: CanvasRenderingContext2D) => void): Promise<Blob | null> {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); if (!c) return null;
  c.imageSmoothingQuality = 'high'; draw(c);
  return new Promise(done => cv.toBlob(done, 'image/jpeg', 0.93));
}
/** The display letters as this page sets them, for a canvas */
export function serifHere(): string { const s = document.createElement('span'); s.className = 'font-display'; document.body.appendChild(s); const f = getComputedStyle(s).fontFamily; s.remove(); return f; }
