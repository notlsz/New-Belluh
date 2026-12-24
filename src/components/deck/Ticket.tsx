// What two yeses print: an evening on white stock, with a stub that admits two. Whole once you're both in; with the stub
// still pale while one of you hasn't said. The ones you've used stay on your wall (Tickets.tsx).
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/deck';
import { Big } from '../../lib/emoji3d';

export interface TicketProps {
  when: string; title: string;
  /** Which date of yours this is */
  n?: number | null;
  /** What the stub says instead, while someone hasn't answered */
  stub?: React.ReactNode;
  ink?: string; line?: string;
  /** The stock it's printed on */
  paper?: string;
  icon?: string | null;
  big?: boolean;
  className?: string;
}

const Ticket: React.FC<TicketProps> = ({ when, title, n, stub, ink = '#b03a86', line = '#f3b6d8', paper = '#fff', icon, big = false, className = '' }) => {
  const T = useUi(words);
  const { f, num } = useI18n();
  const long = [...title].reduce((a, c) => a + (c > '\u2e80' ? 2 : 1), 0) > 38;
  return (
    <span className={`relative block ${paper === '#fff' ? '[filter:drop-shadow(0_18px_22px_rgba(60,16,60,0.16))]' : ''} ${className}`}>
      <span className={`ticket relative grid ${big ? 'min-h-[10.4rem]' : 'min-h-[7.4rem]'}`} style={{ gridTemplateColumns: 'minmax(0,1fr) var(--stub)', background: paper, ['--line' as any]: line, ...(big ? { ['--stub' as any]: '6.7rem' } : {}) }}>
        <span className={`flex flex-col justify-center text-left ${big ? 'pl-5 pr-4 py-6' : 'pl-5 pr-4 py-4'}`}>
          <span className="flex items-center gap-1.5 text-[14px] font-semibold leading-snug" style={{ color: ink }}>{icon && <Big e={icon} size={big ? 26 : 22} className="shrink-0" />}<span className="min-w-0 [text-wrap:balance]">{when}</span></span>
          <span className={`font-display mt-1.5 text-slate-900 [text-wrap:balance] [word-break:auto-phrase] ${big ? (long ? 'text-[1.4rem] leading-[1.1]' : 'text-[1.7rem] leading-[1.06]') : (long ? 'text-[1.1rem] leading-[1.16]' : 'text-[1.3rem] leading-[1.1]')}`}>{title}</span>
        </span>
        <span className="flex flex-col items-center justify-center text-center px-2.5 py-3">
          {stub ?? <>
            <span className={`font-display text-slate-900 ${big ? 'text-[1.6rem]' : 'text-[1.25rem]'} leading-[1.02]`}>{T.admit}<br />{T.two}</span>
            {!!n && <span className="mt-2 text-[13px] font-semibold" style={{ color: ink }}>{f(T.no, { n: num(n) })}</span>}
          </>}
        </span>
      </span>
    </span>
  );
};

export default Ticket;
