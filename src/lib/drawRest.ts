/** A page that arrived as finished HTML draws its first screen alone (src/styles.css, data-drawn). This draws the rest,
 *  one section at a time while the browser has nothing better to do, once the full stylesheet is in: all at once would
 *  hold a slow phone for half a second just as someone starts to scroll. Returns the undo. */
export function drawRest(root: HTMLElement): () => void {
  const html = document.documentElement;
  if (html.dataset.drawn !== undefined) return () => {};
  const idle: (f: () => void) => number = 'requestIdleCallback' in window ? f => window.requestIdleCallback(f, { timeout: 2000 }) : f => window.setTimeout(f, 60);
  const left = [...root.querySelectorAll<HTMLElement>('section ~ section, footer')];
  let stopped = false;
  const next = () => {
    if (stopped) return;
    const el = html.dataset.drawn === undefined ? left.shift() : undefined;
    if (el) { el.style.contentVisibility = 'visible'; idle(next); return; }
    html.dataset.drawn = '';
    root.querySelectorAll<HTMLElement>('section, footer').forEach(x => x.style.removeProperty('content-visibility'));
  };
  const sheet = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][media="print"]');
  if (sheet) { sheet.addEventListener('load', () => idle(next), { once: true }); setTimeout(() => idle(next), 8000); } else idle(next);
  return () => { stopped = true; };
}
