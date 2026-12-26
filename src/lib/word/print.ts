// The day as something to post (docs/dont-say-it.md): a picture the size of a story on the day's color, the word blacked out, and what's owed in a heap.
// Drawn on this phone, nothing is uploaded, and the word isn't in it anywhere, not even in the file's name.
import { emojiKey } from '../emoji3d';
import { phrases } from '../phrases.ts';
import { Heap } from './heap.ts';
import { SQUARE } from './say.ts';

export const W = 1080, H = 1920;
export interface Print { /** With {x} where the word would be */ head: string; /** Only for how long the black is */ word: string; under?: string; pic: string; n: number; bg: string; foot: string; cjk: boolean; serif: string }
const image = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
type Bit = { t: string; bar: boolean; glue: boolean };
/** Pieces that stay whole: words where there are spaces, phrases where there are none, and the black bar with whatever leans on it */
function bits(head: string, words: string[]): Bit[] {
  const out: Bit[] = [], put = (t: string, bar = false) => { if (!t) return; out.push({ t, bar, glue: out.length > 0 && !/\s$/.test(out[out.length - 1].t) && !/^\s/.test(t) && !(SQUARE.test(t) && !/^[、。，！？」』”’.!?,»)]/.test(t) && !out[out.length - 1].bar && !bar) }); };
  head.split('{x}').forEach((part, i) => { if (i) put(words[0], true); for (const p of SQUARE.test(part) && !/[\uac00-\ud7af]/.test(part) ? phrases(part) : part.split(/(?<=\s)/)) put(p); }); return out;
}
export async function picture(p: Print): Promise<Blob | null> {
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.fillStyle = p.bg; c.fillRect(0, 0, W, H);
    const face = `${p.cjk ? '700' : '400'} 100px ${p.serif}`; const [pic] = await Promise.all([image(`/emoji/big/${emojiKey(p.pic)}.webp`), document.fonts.load(face, p.head).catch(() => {}), document.fonts.load("400 60px 'Belluh Display'", 'Belluh').catch(() => {}), document.fonts.load('600 40px Inter', p.foot).catch(() => {})]);
    const all = bits(p.head, ['█']), long = Math.max(2.1, Math.min(5.4, [...p.word].length * (SQUARE.test(p.word) ? .98 : .56))), set = (px: number) => { c.font = `${p.cjk ? '700' : '400'} ${px}px ${p.serif}`; try { (c as any).letterSpacing = p.cjk ? '0px' : `${-.026 * px}px`; } catch { /* an older browser: a little wider */ } };
    const wide = (b: Bit, px: number) => (b.bar ? long * px * .92 : c.measureText(b.t).width), room = W - 150, tall = p.cjk ? 1.24 : 1.04;
    // As large as five lines and a little more than a third of the picture allow
    let px = 190, lines: Bit[][] = []; for (; px > 60; px -= 4) {
      set(px); lines = [[]]; let x = 0, over = false; for (let i = 0; i < all.length; i++) { let w = 0, j = i; do { w += wide(all[j], px); j++; } while (j < all.length && all[j].glue); if (w > room + px * .3) over = true; if (x && x + w > room + px * .28) { lines.push([]); x = 0; } for (; i < j; i++) { lines[lines.length - 1].push(all[i]); } i--; x += w; }
      if (!over && lines.length <= 5 && lines.length * px * tall < H * .4) break;
    }
    set(px); c.textBaseline = 'alphabetic'; c.fillStyle = '#0f172a'; let y = 210 + px * .8;
    for (const l of lines) { let x = 75; for (const b of l) { const w = wide(b, px); if (b.bar) { c.fillStyle = '#0b0b0c'; c.beginPath(); c.roundRect(x, y - px * .74, w, px * .92, px * .07); c.fill(); c.fillStyle = '#0f172a'; } else c.fillText(b.t, x, y); x += w + (b.bar ? px * .04 : 0); } y += px * tall; }
    if (p.under) { c.font = '600 44px Inter, sans-serif'; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText(p.under, 79, y + 18, room); y += 60; }
    const top = Math.max(y + 20, H * .44), low = 1716, h = new Heap(W - 60, low - top); let s = 20261226; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; h.put(Array.from({ length: Math.min(60, p.n) }, (_, i) => String(i)), rnd); h.settle(900);
    if (pic) for (const b of h.balls) { const d = b.r * 2.16; c.save(); c.translate(30 + b.x, top + b.y); c.rotate(b.a); c.drawImage(pic, -d / 2, -d / 2, d, d); c.restore(); }
    c.fillStyle = '#0f172a'; c.textAlign = 'center'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1812); c.font = '600 34px Inter, sans-serif'; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText(p.foot, W / 2, 1868, W - 160);
    return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93));
  } catch { return null; }
}
/** Out through the phone's own share sheet; on a computer the picture is saved and the words are on the clipboard. Null: they closed it again. */
export async function post(file: File, text: string): Promise<'shared' | 'saved' | null> {
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(text); } catch { /* the picture is what counts */ } const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); return 'saved';
}
