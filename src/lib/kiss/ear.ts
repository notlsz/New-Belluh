// Whether this phone may make a sound yet (docs/kiss-song.md). A browser only gives one out after a tap, and an iPhone wants to be asked in the middle of that tap: so whatever opens
// the kiss calls `wake` from its own click. Small, because it's on every page that can lead there; what's played is in sound.ts.
let ctx: AudioContext | null = null, asked = false;
export function wake(): AudioContext | null {
  const tap = (navigator as any).userActivation; asked ||= tap ? !!tap.isActive : true;
  // On silent, an iPhone gives out music and nothing else: this says that it's music
  try { const n = navigator as any; if (n.audioSession && n.audioSession.type !== 'playback') n.audioSession.type = 'playback'; } catch { /* not an iPhone, or not a new one */ }
  try { ctx ??= new (window.AudioContext ?? (window as any).webkitAudioContext)({ latencyHint: 'interactive' }); if (ctx.state !== 'running') void ctx.resume().catch(() => {}); return ctx; } catch { return null; }
}
export const awake = (): boolean => ctx?.state === 'running';
/** It is, or it's about to be: it was asked from a tap */
export const mayHear = (): boolean => awake() || (asked && !!ctx);
export const ears = (): AudioContext | null => ctx;
/** How many screens may still want to be heard. Once it's none, whatever else was playing on this phone may go on. */
let here = 0, leaving = 0;
export const stay = (): void => { here++; window.clearTimeout(leaving); };
export function leave(): void { here = Math.max(0, here - 1); window.clearTimeout(leaving); leaving = window.setTimeout(() => { if (here) return; asked = false; try { if (ctx?.state === 'running') void ctx.suspend().then(quiet, quiet); } catch { /* it stops by itself */ } }, 1500); }
/** An iPhone had stopped whatever else was playing on it. This tells it that we're done, so that can go on. */
function quiet(): void { try { const n = navigator as any; if (n.audioSession && !here) n.audioSession.type = 'auto'; } catch { /* not an iPhone, or not a new one */ } }
