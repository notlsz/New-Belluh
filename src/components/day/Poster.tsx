// A place's poster (docs/day.md, "A place"): the question as large as it goes, a code to point a phone at, and what's in it for the first hundred. The same on the screen as on paper, A4 or
// Letter, in the language of the address it's opened at. It asks to be printed by itself; whoever only wants to look can say no.
import React, { useEffect, useRef } from 'react';
import { Big } from '../../lib/emoji3d';
import { Code } from '../word/Big';
import { addressHere, webOrigin } from '../../lib/address';
import type { Place } from '../../lib/day/api';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';

const Poster: React.FC<{ say: Say; M: DayMoreWords; spot: Place }> = ({ say, M, spot }) => {
  const { W, f, num, at } = say, path = at('/day'), ask = useRef<HTMLHeadingElement>(null);
  // As large as the question goes in the space it has, in any language; then, once the letters and the pictures are there, on paper: that can't load anything later
  useEffect(() => {
    let off = false; const fit = () => { const h = ask.current, box = h?.parentElement; if (!h || !box) return; let a = 6, b = 40; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; h.style.fontSize = `${m}cqw`; if (h.scrollHeight <= box.clientHeight && h.scrollWidth <= box.clientWidth) a = m; else b = m; } h.style.fontSize = `${a}cqw`; };
    fit(); void Promise.all([document.fonts?.ready, ...[...document.querySelectorAll<HTMLImageElement>('.poster img')].map(i => i.decode().catch(() => {}))]).then(() => { if (off) return; fit(); setTimeout(() => { if (!off) window.print(); }, 350); });
    return () => { off = true; };
  }, []);
  return <div className="poster-room"><article className="poster" data-testid="poster">
    <div className="poster-ask"><h1 ref={ask} className="font-display">{W.ask}</h1></div>
    <div className="poster-pics" aria-hidden="true">{['🌅', '🗺️', '🎂', '💌', '💐'].map((e, i) => <Big key={e} e={e} className={`poster-pic is-${i}`} />)}</div>
    <div className="poster-low"><div className="poster-code"><Code url={`${webOrigin()}${path}?at=${spot.code}`} /></div>
      <div><p className="poster-seat font-display">{f(M.seat.replace(' {last}', '\u00a0{last}'), { n: num(spot.seats), place: spot.name, last: say.last })}</p><p className="poster-at">{addressHere(`${path}?at=${spot.code}`)}</p></div></div>
  </article></div>;
};
export default Poster;
