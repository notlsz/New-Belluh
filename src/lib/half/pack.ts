// Cut-outs as pictures. A phone's browser can't be counted on to save a photo with see-through parts in a small file, so one
// travels as a plain JPEG in two columns: the greys at full size, and how solid each place is beside them at half the size.
import type { Look } from './eye';
import type { Side } from './half';

const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pen = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;

/** The person on nothing, one side of the sheet or all of it */
export function cutOut(l: Pick<Look, 'w' | 'h' | 'grey' | 'solid'>, side?: Side, into?: HTMLCanvasElement | null): HTMLCanvasElement {
  const w = side ? l.w >> 1 : l.w, x0 = side === 'right' ? l.w >> 1 : 0, c = into ?? board(w, l.h);
  if (c.width !== w || c.height !== l.h) { c.width = w; c.height = l.h; }
  const img = new ImageData(w, l.h), d = new Uint32Array(img.data.buffer);
  for (let y = 0, i = 0; y < l.h; y++) for (let x = 0, k = y * l.w + x0; x < w; x++, k++, i++) d[i] = (l.solid[k] << 24) | (l.grey[k] * 0x010101);
  c.getContext('2d')!.putImageData(img, 0, 0);
  return c;
}

/** Where the hair begins, 0 to 1, near the middle where the two halves meet */
export function topOf(c: HTMLCanvasElement, side: Side): number {
  const w = Math.round(c.width * 0.45), d = pen(c).getImageData(side === 'left' ? c.width - w : 0, 0, w, c.height).data;
  for (let y = 0; y < c.height; y += 2) { let n = 0; for (let x = 0; x < w; x += 3) if (d[(y * w + x) * 4 + 3] > 140) n++; if (n > w / 24) return y / c.height; }
  return 0.1;
}

const jpeg = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('jpeg'))), 'image/jpeg', q));

/** One or more cut-outs side by side, at most `tall` high, in the two columns */
export async function pack(cuts: HTMLCanvasElement[], tall = 1500, q = 0.84): Promise<Blob> {
  // JPEG works in squares of eight: a column that ended inside one would leave a hair of grey down the side of the other
  const one = Math.floor(cuts[0].width * Math.min(1, tall / cuts[0].height) / 8) * 8, k = one / cuts[0].width, h = Math.round(cuts[0].height * k / 2) * 2, ws = cuts.map(() => one), w = one * cuts.length, hw = w >> 1, hh = h >> 1;
  const flat = board(w, h), f = pen(flat); let x = 0;
  cuts.forEach((c, i) => { f.drawImage(c, x, 0, ws[i], h); x += ws[i]; });
  const a = f.getImageData(0, 0, w, h), b = new ImageData(w, h), p = new Uint32Array(a.data.buffer), g = new Uint32Array(b.data.buffer);
  for (let i = 0; i < p.length; i++) { const s = p[i] >>> 24, v = s ? p[i] & 255 : 128; g[i] = 0xff000000 | (v * 0x010101); p[i] = 0xff000000 | (s * 0x010101); }
  const out = board(w + hw, h), o = pen(out); o.fillStyle = '#000'; o.fillRect(0, 0, w + hw, h); o.putImageData(b, 0, 0); f.putImageData(a, 0, 0); o.drawImage(flat, w, 0, hw, hh);
  return jpeg(out, q);
}

async function picture(src: Blob | string): Promise<HTMLImageElement> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src), i = new Image();
  if (typeof src === 'string') i.crossOrigin = 'anonymous';
  try { await new Promise<void>((ok, no) => { i.onload = () => ok(); i.onerror = () => no(new Error('picture')); i.src = url; }); await i.decode?.().catch(() => {}); return i; } finally { if (typeof src !== 'string') setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
/** The other way: `parts` cut-outs of the same width */
export async function unpack(src: Blob | string, parts = 1): Promise<HTMLCanvasElement[]> {
  const i = await picture(src), h = i.naturalHeight, w = Math.round(i.naturalWidth * 2 / 3), hw = i.naturalWidth - w;
  if (!w || !h || w > 4000 || h > 4000) throw new Error('picture');
  const c = board(w, h), g = pen(c); g.drawImage(i, 0, 0, w, h, 0, 0, w, h); const a = g.getImageData(0, 0, w, h), p = new Uint32Array(a.data.buffer);
  // Lifted out before it's enlarged: enlarged in place, its first column would take on some of the grey beside it
  const m = board(hw, h >> 1); pen(m).drawImage(i, w, 0, hw, h >> 1, 0, 0, hw, h >> 1);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(m, 0, 0, w, h); const s = g.getImageData(0, 0, w, h).data;
  for (let k = 0; k < p.length; k++) { const v = s[k * 4]; p[k] = ((v < 6 ? 0 : v > 249 ? 255 : v) << 24) | (p[k] & 0xffffff); }
  const each = Math.floor(w / parts);
  return Array.from({ length: parts }, (_, n) => { const o = board(each, h); o.getContext('2d')!.putImageData(a, -n * each, 0); return o; });
}

/** A photo someone picked, upright and no larger than it needs to be, ready for the eye */
export async function photoOf(file: Blob, longest = 2000): Promise<ImageData> {
  const i = await picture(file), k = Math.min(1, longest / Math.max(i.naturalWidth, i.naturalHeight)), c = board(Math.max(1, Math.round(i.naturalWidth * k)), Math.max(1, Math.round(i.naturalHeight * k))), g = pen(c);
  g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}
