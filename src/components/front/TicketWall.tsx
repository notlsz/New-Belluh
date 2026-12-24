// What a year of it looks like: every date is a ticket, and they pile up. The titles are examples, described and never a
// real business; the first three are the evenings from the deck above (src/i18n/ui/datesLanding.ts).
import React from 'react';
import Ticket from '../deck/Ticket';
import Title from './Title';
import { FADE_X } from '../LogoMarquee';
import { TONES, type Tone } from '../../lib/deck';
import { useNear } from '../../lib/useNear';
import { useI18n, useUi } from '../../i18n';
import dates from '../../i18n/ui/datesLanding';
import hero from '../../i18n/ui/hero';

const STOCK: Tone[] = ['rose', 'sky', 'butter', 'peach', 'mint', 'lilac'];
const MORE = ['🎬', '🕯️', '🔭', '🧺', '🎤'];
// A Thursday, a Saturday, a Sunday...: weekdays read the same whenever and wherever the page is opened
const DAYS = [4, 6, 0, 5, 3, 6, 0, 5];

const TicketWall: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const L = useUi(dates), T = useUi(hero);
  const { date } = useI18n();
  const [box, near] = useNear<HTMLDivElement>();
  const list = [...L.evenings.map((e, i) => ({ t: e.title, e: e.stops[0]?.e ?? (i === 1 ? '🥟' : '🌇') })), ...T.more.map((t, i) => ({ t, e: MORE[i] }))];
  const day = (i: number) => date(new Date(Date.UTC(2026, 0, 4 + DAYS[i])), { weekday: 'long', timeZone: 'UTC' });
  const row = (hide: boolean, turn: number) => list.map((_, k) => { const i = (k + turn) % list.length, x = list[i], s = TONES[STOCK[(i + 1) % STOCK.length]]; return (
    <li key={`${hide}-${i}`} aria-hidden={hide || undefined} className="shrink-0 w-[19.5rem] md:w-[25rem] mr-4 md:mr-6"><Ticket big when={day(i).charAt(0).toUpperCase() + day(i).slice(1)} title={x.t} n={i + 1} icon={near ? x.e : null} ink={s.ink} paper={s.bg} line="#ffffff" /></li>
  ); });
  return (
    <section id="dates" className="pt-24 md:pt-36 pb-10 md:pb-16 overflow-hidden scroll-mt-16">
      <div className="page-x grid lg:grid-cols-[1.25fr_1fr] gap-7 lg:gap-16 lg:items-end">
        <Title>{[L.title1, L.title2]}</Title>
        <div>
          <p className="text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-600 [text-wrap:pretty]">{L.sub}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" onClick={onStart} className="deck-btn !px-8 bg-slate-900 text-white hover:bg-black">{L.cta}</button><p className="text-[16px] font-semibold text-slate-900">{L.note}</p></div>
        </div>
      </div>
      <div ref={box} className="mt-14 md:mt-20 space-y-4 md:space-y-6">
        {[0, 4].map((turn, r) => (
          <div key={turn} className="flex overflow-hidden group" style={FADE_X}>
            <ul className={`flex w-max ${r ? 'animate-marquee-reverse' : 'animate-marquee'} group-hover:[animation-play-state:paused]`} style={{ animationDuration: r ? '95s' : '80s' }}>{row(r > 0, turn)}{row(true, turn)}</ul>
          </div>
        ))}
      </div>
      <p className="mt-10 md:mt-14 px-6 text-center text-[17px] md:text-[19px] font-semibold text-slate-900 [text-wrap:balance]">{L.far}</p>
    </section>
  );
};

export default TicketWall;
