// A link on its way to somebody: the phone's own share sheet, or else the clipboard, with the apps people there text on beside it (sendWays.ts).
/** The apps, beside a link that's just been copied */
export const offerWays = (text: string, url = ''): void => { void import('./sendWays').then(x => x.offer(text, url)).catch(() => {}); };
/** The address, when nothing works; null when they closed the share sheet again. */
export async function passOn(text: string, url: string): Promise<'shared' | 'copied' | string | null> {
  try { if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { await navigator.share({ text, url }); return 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  offerWays(text, url);
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied'; } catch { return url; }
}
