// The moment the two halves meet, as a clip for a story: the same drawing as the picture, frame by frame, turned into an MP4
// on this phone. Where a browser can't (or takes too long), the picture is sent instead.
import { drawPoster, H, lettersFor, W, type Poster } from './poster.ts';

/** On the screen: when the halves touch, and when the words are all there, in seconds */
export const MEET = 0.92, LENGTH = 1.7;
/** The clip: it opens on the finished picture (that's what a feed shows first), comes apart, and meets again. It ends as it
 *  began, so where a feed plays it over and over there's no seam but the one between them. */
const SPLIT = 0.5, BACK = 1, AHEAD = BACK - 0.25, SETTLED = AHEAD + LENGTH; export const CLIP = 5.4;
const out3 = (t: number) => 1 - (1 - t) ** 3, clamp = (x: number) => Math.max(0, Math.min(1, x));
/** They come in slowly, faster the nearer they get, touch, give a little and stay */
export function frameAt(t: number): { apart: number; said: number } {
  const come = clamp((t - 0.25) / (MEET - 0.25)), after = t - MEET;
  return { apart: after < 0 ? 1 - come ** 2.6 : 0.016 * Math.exp(-after * 13) * Math.abs(Math.sin(after * 24)), said: out3(clamp((after - 0.12) / 0.45)) };
}
export function loopAt(t: number): { apart: number; said: number } {
  if (t < SPLIT) return { apart: 0, said: 1 };
  if (t < BACK) { const p = (t - SPLIT) / (BACK - SPLIT); return { apart: out3(p), said: 1 - clamp(p * 3) }; }
  return frameAt(t - AHEAD);
}

export async function clip(p: Poster, fps = 30): Promise<Blob | null> {
  const E = (window as any).VideoEncoder, F = (window as any).VideoFrame;
  if (!E || !F) return null;
  try {
    const w = 720, h = 1280, config = { codec: 'avc1.64001f', width: w, height: h, bitrate: 3_200_000, framerate: fps, avc: { format: 'avc' } };
    if (!(await E.isConfigSupported(config).catch(() => null))?.supported) return null;
    const { Muxer, ArrayBufferTarget } = await import('mp4-muxer'); await lettersFor(p);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.scale(w / W, h / H);
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' });
    let wrong: unknown = null; const enc = new E({ output: (chunk: any, meta: any) => muxer.addVideoChunk(chunk, meta), error: (e: unknown) => { wrong = e; } }); enc.configure(config);
    const all = Math.round(CLIP * fps), began = performance.now();
    for (let i = 0; i < all && !wrong; i++) {
      const { apart, said } = loopAt(i / fps); if (i / fps <= SETTLED + 0.1) drawPoster(c, p, apart, said);
      const f = new F(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      if (enc.encodeQueueSize > 6 || i % 8 === 0) await new Promise(r => setTimeout(r, 0));
      while (enc.encodeQueueSize > 12) await new Promise(r => setTimeout(r, 8));
      if (performance.now() - began > 25_000) { enc.close(); return null; }
    }
    await enc.flush(); enc.close(); if (wrong) return null; muxer.finalize();
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } catch { return null; }
}
