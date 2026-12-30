// Every date the two of you have had, as the tickets they were: what's coming on top, then the ones you've used, newest
// first. Any of them can be sent as a picture.
import React, { useState } from 'react';
import Sheet from './Sheet';
import Ticket from './Ticket';
import { Emoji } from '../../lib/emoji3d';
import { shareTicket, ticketImage } from '../../lib/ticketImage';
import { trackEvent } from '../../services/analytics';
import { TONES } from '../../lib/deck';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/deck';
import card from '../../i18n/ui/dateCard';
import datesUi from '../../i18n/ui/dates';
import type { NightView } from '../../../supabase/functions/_shared/dates';

export interface Stub { id: string; when: string; title: string; icon: string | null; n: number | null; half: boolean; /** When it begins, for the day it's on (src/components/day/Ahead.tsx) */ at?: string; loved?: boolean; night?: NightView; open?: () => void }
/** Each on its own color of stock, the same one every time */
const STOCK = (['rose', 'sky', 'butter', 'peach', 'mint', 'lilac'] as const).map(t => TONES[t]);

/** The year of them, where it can be bought: `each` is what one date comes to */
export interface SeasonOffer { n: number; year: string; month: string; each: string; state: 'opening' | 'failed' | null; buy: (every: 'year' | 'month') => void }

const Tickets: React.FC<{ coming: Stub[]; past: Stub[]; count: number; name: string; started: boolean; season?: SeasonOffer | null; onClose: () => void; onSetup?: () => void }> = ({ coming, past, count, name, started, season, onClose, onSetup }) => {
  const T = useUi(words), C = useUi(card), D = useUi(datesUi);
  const { f, num, lang } = useI18n();
  const [note, setNote] = useState<string | null>(null);
  const send = async (s: Stub) => {
    trackEvent('ticket_shared', { past: true });
    const probe = document.createElement('span'); probe.className = 'font-display'; document.body.appendChild(probe); const serif = getComputedStyle(probe).fontFamily; probe.remove();
    const r = await shareTicket(`${s.when}: ${s.title}.`, () => ticketImage({ itsOn: s.n ? f(T.no, { n: num(s.n) }) : T.itsOn, when: s.when, title: s.title, admit: T.admit, two: T.two, no: null, icons: s.icon ? [s.icon] : [], cjk: ['ja', 'zh', 'ko'].includes(lang), serif }));
    setNote(r === 'copied' ? D.copied : null);
  };
  return (
    <Sheet title={T.tickets} onClose={onClose} testid="tickets">
      {!coming.length && !past.length && (
        <div className="py-8 text-center"><Emoji e="🎟️" size={84} className="mx-auto" /><p className="mt-6 text-[17px] leading-relaxed text-slate-600 [text-wrap:balance]">{T.noTickets}</p></div>
      )}
      <ul className="space-y-3.5">
        {[...coming, ...(season ? [null] : []), ...past].map((s, i) => {
          if (!s) return season && (
            <li key="season" className="rounded-[1.9rem] p-6 text-slate-900" style={{ background: '#f7a8d3' }} data-testid="season">
              <div className="flex items-start justify-between gap-4"><p className="font-display text-[1.9rem] leading-[1.04] [text-wrap:balance] [word-break:auto-phrase]">{D.seasonTitle}</p><Emoji e="🎟️" size={44} className="shrink-0 rotate-[8deg]" /></div>
              <p className="mt-2.5 text-[16px] leading-[1.45] [text-wrap:pretty]">{f(D.seasonBody, { n: num(season.n) })}</p>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-2"><span className="font-display text-[2.1rem] leading-none">{season.year}</span><span className="text-[15px]">{D.perYear}</span></p>
              <p className="mt-1.5 text-[15px] font-semibold">{f(T.each, { price: season.each })}</p>
              <button type="button" disabled={season.state === 'opening'} onClick={() => season.buy('year')} className="deck-btn w-full mt-5 bg-slate-900 text-white hover:bg-black">{season.state === 'opening' ? D.opening : D.seasonCta}</button>
              <button type="button" disabled={season.state === 'opening'} onClick={() => season.buy('month')} className="w-full h-12 mt-1 text-[16px] font-semibold hover:opacity-65">{f(D.orMonth, { price: season.month })}</button>
              <p className="mt-1 text-[13.5px] leading-snug text-center [text-wrap:balance]" role={season.state === 'failed' ? 'alert' : undefined}>{season.state === 'failed' ? D.failed : D.keepNote}</p>
            </li>
          );
          const c = STOCK[(s.n ?? i) % STOCK.length], body = <Ticket when={s.when} title={s.title} n={s.n} icon={s.icon} ink={c.ink} paper={c.bg} line="#ffffff" stub={s.half ? <span className="text-[13px] font-semibold leading-snug text-slate-600 [text-wrap:balance]">{f(C.waiting, { name })}</span> : undefined} />;
          return (
            <li key={s.id} className="relative">
              <button type="button" onClick={() => (s.open ? s.open() : void send(s))} aria-label={s.open ? s.title : `${T.shareTicket}: ${s.title}`} className="block w-full text-left">{body}</button>
              {s.loved && <Emoji e="💞" size={34} label={D.bothLoved} className="absolute -top-2 right-4 rotate-[9deg]" />}
            </li>
          );
        })}
      </ul>
      {note && <p role="status" className="mt-4 text-center text-[14.5px] text-slate-600">{note}</p>}
      {(count > 0 || onSetup) && <p className="mt-6 flex items-center justify-between gap-4 text-[15px] text-slate-500"><span>{count === 1 ? D.countOne : count > 1 ? f(D.count, { n: num(count) }) : ''}</span>{onSetup && <button type="button" onClick={onSetup} className="h-11 font-semibold text-slate-900">{started ? D.changeTitle : D.offerCta}</button>}</p>}
    </Sheet>
  );
};
export default Tickets;
