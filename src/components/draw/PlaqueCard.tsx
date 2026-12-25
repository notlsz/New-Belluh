// The card beside a work, with words that are ready (docs/draw-me.md): title, who made it out of whom, how, and one true thing about it
import React from 'react';

const PlaqueCard: React.FC<{ title?: React.ReactNode; /** What the one in it said that day, under the work's own title */ said?: React.ReactNode; by: string; how: string; note: React.ReactNode; sold?: string | null; small?: boolean; className?: string }> = ({ title, said, by, how, note, sold, small, className = '' }) => (
  <div className={`plaque ${small ? 'plaque-small' : ''} ${className}`} data-testid="plaque">
    {title && <p className="plaque-title">{title}</p>}
    {said && <p className="plaque-said">{said}</p>}
    <p className="plaque-by">{by}</p>
    <p className="plaque-how">{how}</p>
    <p className="plaque-note">{note}</p>
    {sold && <p className="plaque-sold" data-testid="sold"><span aria-hidden="true" />{sold}</p>}
  </div>
);
export default PlaqueCard;
