// Cards for the tables (docs/day.md, "The book"): four to a sheet, each its own color so they can be cut where the colors meet, with the question, a code and what's in it. The same on the
// screen as on paper, A4 or Letter. It asks to be printed by itself.
import React, { useEffect } from 'react';
import Code from '../Code';
import { addressHere, webOrigin } from '../../lib/address';
import { bookLink, type Book } from '../../lib/day/link';
import { TONES } from '../../lib/deck';
import type { DayBookWords } from '../../i18n/ui/dayBook';
import type { Say } from './useSay';

const Cards: React.FC<{ say: Say; B: DayBookWords; b: Book; onBack: () => void }> = ({ say, B, b, onBack }) => {
  const url = bookLink(webOrigin(), '/day', b);
  useEffect(() => { let off = false; void Promise.resolve(document.fonts?.ready).then(() => setTimeout(() => { if (!off) window.print(); }, 400)); return () => { off = true; }; }, []);
  return <div className="poster-room"><article className="cards" data-testid="cards">{(['butter', 'rose', 'sky', 'mint'] as const).map(t => <div key={t} className="card4" style={{ background: TONES[t].bg }}><h2 className="font-display">{say.W.ask}</h2><p>{say.f(B.card, { names: `${b.a} & ${b.b}` })}</p><div><Code url={url} /><span>{addressHere('/day')}</span></div></div>)}</article>
    <button type="button" onClick={onBack} className="word-link cards-back" data-testid="cards-back">{B.who}</button></div>;
};
export default Cards;
