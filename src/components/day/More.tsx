// What else a number can do (docs/day.md), a line each: a letter for later, the lock screen, the calendar, day 999,999, and keeping count together.
import React from 'react';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { lastDay } from './Dinner';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';

const More: React.FC<{ say: Say; M: DayMoreWords; d: string; n: number; note: string | null; onLetter: () => void; onLock: () => void; onCal: () => void; onLast: () => void; /** Not in Belluh: there they're keeping count already */ onKeep?: () => void; onAgain: () => void; again?: string; onBack: () => void }> = ({ say, M, d, n, note, onLetter, onLock, onCal, onLast, onKeep, onAgain, again, onBack }) => {
  const { W, f } = say, said = say.day(n), all = [['💌', M.letter, onLetter, 'day-letter'], ['📱', M.lock, onLock, 'day-lock'], ['📅', W.cal, onCal, 'day-cal'], ['🎂', f(W.end, { last: say.last, weekday: say.week(lastDay(d)) }), onLast, 'day-last'], ...(onKeep ? [['💞', W.keep, onKeep, 'day-keep'] as const] : [])] as const;
  return <div className="day-in is-coming is-more"><div className="day-top"><h1 className="day-big font-display" style={{ ['--ems' as any]: Math.max(3, ems(said)).toFixed(2) }}>{said}</h1></div>
    <div className="day-on">{all.map(([e, t, go, id]) => <button key={id} type="button" onClick={go} data-testid={id}><Big e={e} size={40} /><span className="font-display">{t}</span></button>)}</div>
    <div className="day-low">{note && <p className="day-note" role="status" data-testid="day-note">{note}</p>}<div className="day-links"><button type="button" onClick={onBack} className="word-link">{said}</button><button type="button" onClick={onAgain} className="word-link" data-testid="day-again">{again ?? W.again}</button></div></div></div>;
};
export default More;
