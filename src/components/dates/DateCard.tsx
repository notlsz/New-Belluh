// One evening for the two of you: when, what, why it suits you, where, and two faces that come together as each of you
// says yes. Pink while it's a question, blue once it's on. It only draws and asks: DateNight.tsx talks to the server on
// Home, and the landing page plays the same card.
import React, { useState } from 'react';
import BelluhOrb from '../BelluhOrb';
import { Big, Emoji } from '../../lib/emoji3d';
import { stickerFor } from '../../lib/sticker';
import { useI18n, useUi } from '../../i18n';
import card from '../../i18n/ui/dateCard';
import { whenText } from '../../../supabase/functions/_shared/datewords';
import type { Answer, Hint, NightView, StopView } from '../../../supabase/functions/_shared/dates';

export interface Face { name: string; avatar: string }

/** One dark button, and quiet ones beside it, all the same height so a row of them sits on one line */
export const MAIN = 'h-12 px-7 rounded-full bg-slate-900 text-white text-[15px] font-bold hover:bg-black transition-colors disabled:opacity-60 inline-flex items-center justify-center text-center leading-tight';
export const QUIET = 'h-12 px-3 rounded-full text-[15px] font-semibold text-slate-600 hover:text-slate-900 transition-colors disabled:opacity-60 inline-flex items-center justify-center text-center leading-tight';
export const TONE = { ask: { bg: 'bg-[#fdeaf5]', ink: 'text-[#9a3f7a]' }, on: { bg: 'bg-[#e1f0f5]', ink: 'text-[#2f6577]' } };

/** The two of you. Faint until you're in; side by side while it's a question; together once it's on. */
export const Faces: React.FC<{ me: Face; them: Face | null; mine: boolean; theirs: boolean; on: boolean }> = ({ me, them, mine, theirs, on }) => (
  <span className="relative flex items-center shrink-0" aria-hidden="true">
    {[{ p: me, is: mine }, { p: them, is: theirs }].map(({ p, is }, i) => (
      <span key={i} className={`block w-12 h-12 rounded-full overflow-hidden transition-[margin,opacity,filter] duration-700 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none ${p ? 'ring-[3px] ring-white bg-white' : 'border-2 border-dashed border-[#dfa3cb]'}`}
        style={{ marginLeft: i ? (on ? -14 : 9) : 0, opacity: is || on || !p ? 1 : 0.5, filter: is || on ? 'none' : 'grayscale(1)', zIndex: 2 - i }}>
        {p && <img src={p.avatar} alt="" className="w-full h-full object-cover" />}
      </span>
    ))}
    {on && <span className="belluh-pop absolute -top-4 left-1/2 -ml-3.5 z-10"><Emoji e="💞" size={28} /></span>}
  </span>
);

/** What the evening is, at a glance: the first place large, the second leaning on it */
export const Stickers: React.FC<{ list: string[]; later?: boolean }> = ({ list, later }) => (
  <span aria-hidden="true" className="flex items-end -ml-1.5 mb-5">
    {list.map((e, i) => <span key={e} className="belluh-pop block drop-shadow-[0_10px_12px_rgba(15,23,42,0.13)]" style={{ marginLeft: i ? -10 : 0, zIndex: list.length - i, ['--r' as any]: i % 2 ? '9deg' : '-8deg', animationDelay: `${120 + i * 110}ms` }}><Big e={e} size={i ? 76 : 104} now={!later} /></span>)}
  </span>
);

const Place: React.FC<{ s: StopView; label?: string; walk?: number | null; link: boolean }> = ({ s, label, walk, link }) => {
  const T = useUi(card);
  const { f, tag } = useI18n();
  const kind = s.kind ? s.kind.charAt(0).toUpperCase() + s.kind.slice(1) : '';
  const line = [kind, walk ? f(T.walk, { n: String(walk) }) : s.at].filter(Boolean).join(tag.startsWith('ja') ? '、' : tag.startsWith('zh') ? '，' : ', ');
  return (
    <li className="flex items-center gap-4 md:gap-5">
      <span className={`min-w-0 flex-1 ${link ? 'md:flex-none md:max-w-[80%]' : ''}`}>
        {label && <span className="block text-[13px] font-semibold text-slate-500">{label}</span>}
        <span className="block text-[16px] font-semibold leading-snug text-slate-900">{s.name}{s.en && <span className="font-normal text-slate-500"> {s.en}</span>}</span>
        {line && <span className="block text-[14px] leading-snug text-slate-600">{line}</span>}
        {!s.sure && <span className="block text-[14px] leading-snug text-slate-500">{T.unsure}</span>}
      </span>
      {link && <a href={s.map} target="_blank" rel="noreferrer" aria-label={`${T.map}: ${s.name}`} className="shrink-0 h-11 -mr-2 px-2 inline-flex items-center text-[15px] font-semibold text-[#2f6577] hover:text-slate-900">{T.map}</a>}
    </li>
  );
};

interface Props {
  night: NightView;
  me: Face; them: Face | null; name: string;
  onAnswer?: (a: Answer, hint?: Hint | null) => void;
  /** Before a partner has joined: what's said beside the faces, and the button that asks them */
  asking?: { text: string; button: React.ReactNode };
  /** What there is to do once it's on */
  children?: React.ReactNode;
  busy?: boolean;
  /** The landing page's: no links out, nothing to call off */
  shown?: boolean;
  heading?: 'h2' | 'h3';
  /** In a narrow sheet, however wide the screen is */
  tight?: boolean;
}

const DateCard: React.FC<Props> = ({ night: n, me, them, name, onAnswer, asking, children, busy = false, shown = false, heading: H = 'h2', tight = false }) => {
  const T = useUi(card);
  const { f, tag } = useI18n();
  const [picking, setPicking] = useState(false);
  // Why it suits you is for deciding: once it's settled and you come back to it, the evening alone is enough
  const [settled] = useState(n.status === 'on');
  const on = n.status === 'on', tone = on ? TONE.on : TONE.ask;
  const icons = [...n.stops, ...(n.theirs ? [n.theirs] : [])].map(s => s.icon).filter((x, i, all) => all.indexOf(x) === i);
  // An evening at home has no place to show: what's being made, or a candle
  const made = stickerFor(n.title), pictures = icons.length ? icons.slice(0, 2) : [made === '💞' ? '🕯️' : made];
  const status = on ? T.itsOn : asking ? asking.text : n.mine ? f(T.waiting, { name }) : n.partner ? f(T.theyreIn, { name }) : T.bothAsked;
  const choose = (hint: Hint | null) => { setPicking(false); onAnswer?.('other', hint); };

  const said = <p aria-live="polite" className={`min-w-0 leading-snug [text-wrap:balance] ${on ? 'font-display text-[1.6rem] text-slate-900' : asking ? 'text-[15px] text-slate-600' : 'text-[15px] font-semibold text-slate-800'}`}>{status}</p>;
  // On a phone, and in the landing page's narrower column, the yes sits beside the two of you, so it's on the first
  // screen, and what's said about it goes underneath. With room, everything is on one line.
  const wide = !shown && !tight, main = !on && !picking && (asking ? asking.button : !n.mine && <button type="button" disabled={busy} onClick={() => onAnswer?.('in')} className={`${MAIN} w-full ${wide ? 'md:w-auto md:min-w-[8rem]' : ''}`}>{T.imIn}</button>);
  const question = on && n.ask && (
    <div className="mt-6 pb-2 md:pb-0">
      <p className={`text-[14px] font-semibold ${tone.ink}`}>{T.askEachOther}</p>
      <p className="mt-1.5 font-display text-[1.45rem] leading-[1.16] text-slate-900 [text-wrap:balance]">{n.ask}</p>
    </div>
  );

  return (
    <section aria-label={n.title} className={`relative rounded-[2.2rem] ${tone.bg} px-6 pt-7 pb-5 md:px-9 md:pt-9 md:pb-8 transition-colors duration-700 [word-break:auto-phrase]`}>
      <Stickers list={pictures} later={shown} />
      <p className={`text-[15px] font-semibold leading-snug ${tone.ink}`}>{whenText(n.starts_at, n.tz, tag)}</p>
      {n.their_tz && <p className="mt-0.5 text-[14px] leading-snug text-slate-600">{f(T.theirTime, { when: whenText(n.starts_at, n.their_tz, tag), name })}</p>}
      <H className="date-title mt-2">{n.title}</H>
      {n.how && <p className="mt-3 max-w-[38rem] text-[16px] leading-relaxed text-slate-700 [text-wrap:pretty]">{n.how}</p>}
      {n.why && !settled && <p className="mt-3 max-w-[38rem] flex items-start gap-2.5 text-[16px] leading-relaxed text-slate-900"><span className="shrink-0 mt-[3px]"><BelluhOrb size={20} /></span><span className="min-w-0 [text-wrap:pretty]">{n.why}</span></p>}

      {(n.stops.length > 0 || n.theirs) && (
        <ul className={`mt-5 grid gap-3.5 ${n.stops.length + (n.theirs ? 1 : 0) > 1 ? 'md:grid-cols-2 md:gap-8' : ''}`}>
          {n.stops.map((s, i) => <Place key={s.name} s={s} link={!shown} label={n.theirs ? T.nearYou : undefined} walk={i ? n.walk : null} />)}
          {n.theirs && <Place s={n.theirs} link={!shown} label={name} />}
        </ul>
      )}
      {(n.cost || n.free) && <p className="mt-4 text-[15px] text-slate-600">{n.free ? T.free : f(T.cost, { cost: n.cost! })}</p>}

      <div className={`mt-6 ${wide ? 'md:mt-7 md:flex md:items-center md:justify-between md:gap-8' : ''}`}>
        <div className="flex items-center gap-4 min-w-0">
          <Faces me={me} them={them} mine={n.mine} theirs={n.partner} on={on} />
          {main ? <><span className={`flex-1 ${wide ? 'md:hidden' : 'sm:max-w-[14rem]'}`}>{main}</span>{wide && <span className="hidden md:block min-w-0">{said}</span>}</> : said}
        </div>
        {main && <div className={`mt-4 ${wide ? 'md:hidden' : ''}`}>{said}</div>}
        {!on && !picking && (main || n.more) && (
          <div className={`mt-1 flex items-center gap-1 shrink-0 -mx-3 ${wide ? 'md:mt-0 md:gap-2 md:mx-0' : ''}`}>
            {main && wide && <span className="hidden md:block">{main}</span>}
            {n.more && <button type="button" disabled={busy} onClick={() => setPicking(true)} className={QUIET}>{T.another}</button>}
            {(!n.mine || asking) && <button type="button" disabled={busy} onClick={() => onAnswer?.('no')} className={QUIET}>{T.notThis}</button>}
          </div>
        )}
      </div>
      {!on && picking && (
        <div className="mt-5 pb-1">
          <p className="text-[15px] font-semibold text-slate-800">{T.rather}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {([null, 'cheaper', 'closer', 'home', 'new'] as (Hint | null)[]).map(h => (
              <button key={h ?? 'any'} type="button" disabled={busy} onClick={() => choose(h)} className="h-11 px-4 rounded-full bg-white text-[15px] font-semibold text-slate-800 hover:text-black hover:shadow-[0_6px_16px_-8px_rgba(15,23,42,0.35)] transition-shadow">{T.hints[h ?? 'any']}</button>
            ))}
          </div>
        </div>
      )}
      {shown && question}
      {on && children}
      {!shown && question}
    </section>
  );
};

export default DateCard;
