/** Everything there is to press on a screen that can't be, because something lies over it or it's outside the page. Scrolls to each one, the way a thumb would. */
export const covered = (p, within = '.day') => p.evaluate(async sel => {
  const bad = [], wait = () => new Promise(r => requestAnimationFrame(() => r())); for (const e of document.querySelectorAll(`${sel} :is(button, a, input, textarea, select)`)) {
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || s.pointerEvents === 'none' || !e.getClientRects().length || e.closest('[aria-hidden=true], .day-tabs, .heap, .day-heap, .day-nav, header') || Number(s.opacity) === 0) continue; e.scrollIntoView({ block: 'center', behavior: 'instant' }); await wait();
    const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!x || !(e.contains(x) || x.contains(e) && x.tagName === 'LABEL' || e.labels && [...e.labels].some(l => l.contains(x)))) bad.push(`${(e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)} under ${x ? (x.textContent || x.tagName).trim().slice(0, 30) : 'nothing'}`);
  }
  return bad;
}, within);
