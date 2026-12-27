// What each card in the day's deck shows. They only draw; what a yes does is in src/pages/Today.tsx.
import React, { useState } from 'react';
import { Check } from 'lucide-react';
import BelluhOrb from '../BelluhOrb';
import Fit from './Fit';
import { Big, Emoji } from '../../lib/emoji3d';
import Halves from '../half/Halves';
import { PAIRS } from '../../lib/half/poster';
import { stickerFor } from '../../lib/sticker';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/deck';
import card from '../../i18n/ui/dateCard';
import { groundInk, TONES, lineOf, type Tone } from '../../lib/deck';
import { whenText } from '../../../supabase/functions/_shared/datewords';
import type { Hint, NightView } from '../../../supabase/functions/_shared/dates';
import type { Face } from '../dates/DateCard';
import type { Pastel } from '../../lib/colors';
import { Macaron } from '../Macaron';
import { tails } from '../../lib/tails';

export const Label: React.FC<{ tone: Tone; children: React.ReactNode }> = ({ tone, children }) => <p className="text-[15px] font-semibold leading-snug" style={{ color: groundInk(tone) }}>{children}</p>;
const Who: React.FC<{ who: Face | null; title: React.ReactNode; sub?: React.ReactNode; light?: boolean }> = ({ who, title, sub, light }) => (
  <div className="flex items-center gap-3 min-w-0">
    {who && <img src={who.avatar} alt="" draggable={false} className="w-[46px] h-[46px] rounded-full object-cover bg-slate-100 shrink-0" />}
    <span className="min-w-0"><span className={`block text-[16px] font-semibold leading-snug ${light ? 'text-white' : 'text-slate-900'}`}>{title}</span>{sub && <span className={`block text-[14px] leading-snug ${light ? 'text-white/80' : 'text-slate-500'}`}>{sub}</span>}</span>
  </div>
);
export const Art: React.FC<{ list: string[] }> = ({ list }) => (
  <div className="deck-art" aria-hidden="true">{list.slice(0, 2).map((e, i) => <Big key={e} e={e} style={{ transform: `rotate(${i ? 9 : -8}deg)` }} />)}</div>
);
const units = (s: string) => [...s].reduce((a, c) => a + (c > '\u2e80' ? 2 : 1), 0);
export const Title: React.FC<{ children: string }> = ({ children }) => <h2 className={`font-display text-slate-900 ${units(children) > 46 ? 'deck-title-long' : 'deck-title'}`}>{children}</h2>;

/** The pictures an evening is known by: its places, or what's being made at home */
export const artOf = (n: Pick<NightView, 'stops' | 'theirs' | 'title'>): string[] => {
  const icons = [...n.stops, ...(n.theirs ? [n.theirs] : [])].map(s => s.icon).filter((x, i, all) => all.indexOf(x) === i), made = stickerFor(n.title);
  return icons.length ? icons.slice(0, 2) : [made === '💞' ? '🕯️' : made];
};

/** The date neither of you planned */
export const EveningFace: React.FC<{ night: NightView; them: Face | null; name: string; tone?: Tone; status?: string; tonight?: boolean }> = ({ night: n, them, name, tone = 'sky', status, tonight }) => {
  const C = useUi(card), T = useUi(words);
  const { f, tag } = useI18n();
  return (
    <div className="deck-face">
      <Art list={artOf(n)} />
      <Label tone={tone}>{tonight ? `${T.tonight}${/^(ja|zh)/.test(tag) ? ' ' : ', '}${new Date(n.starts_at).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit', timeZone: n.tz })}` : whenText(n.starts_at, n.tz, tag)}</Label>
      {n.their_tz && <p className="mt-0.5 text-[14px] leading-snug text-slate-500">{f(C.theirTime, { when: whenText(n.starts_at, n.their_tz, tag), name })}</p>}
      <div className="mt-1.5"><Title>{n.title}</Title></div>
      {(tonight && n.ask ? n.ask : n.how) && <p className="deck-more mt-3 line-clamp-3">{tonight && n.ask ? n.ask : n.how}</p>}
      {!tonight && (them ? <div className="mt-5"><Who who={them} title={status ?? (n.partner ? f(C.theyreIn, { name }) : C.bothAsked)} /></div> : status && <p className="mt-4 text-[14.5px] font-semibold leading-snug [text-wrap:balance]" style={{ color: groundInk(tone) }}>{status}</p>)}
    </div>
  );
};

/** Half you, half them: the picture the two of them could be, on its two colors */
export const HalfFace: React.FC<{ title: string[] }> = ({ title }) => (
  <div className="half-card absolute inset-0">
    <Halves pair={PAIRS[0]} seam={50} sizes="(min-width: 1024px) 36rem, 120vw" className="w-full h-full"
      left={<p className="half-card-l font-display text-slate-900">{title[0]}</p>} right={<p className="half-card-r font-display text-slate-900">{title[1]}</p>} />
  </div>
);

/** "What would you rather?", on the card itself */
export const RatherFace: React.FC<{ onPick: (h: Hint | null) => void }> = ({ onPick }) => {
  const C = useUi(card);
  return (
    <div className="deck-face" data-still>
      <h2 className="font-display deck-title text-slate-900">{C.rather}</h2>
      <div className="mt-auto grid gap-2">
        {([null, 'cheaper', 'closer', 'home', 'new'] as (Hint | null)[]).map(h => (
          <button key={h ?? 'any'} type="button" onClick={() => onPick(h)} className="min-h-[3.25rem] px-5 rounded-full text-[16px] font-semibold text-slate-900 text-left transition-colors hover:brightness-95" style={{ background: TONES.sky.soft }}>{C.hints[h ?? 'any']}</button>
        ))}
      </div>
    </div>
  );
};

/** What they wrote. A photo fills the card. */
export const LineFace: React.FC<{ who: Face | null; when: string; text: string; photo?: string; foot: string; tone?: Tone; title?: string }> = ({ who, when, text, photo, foot, tone = 'rose', title }) => {
  const [lost, setLost] = useState(false);
  if (photo && !lost) return (
    <div className="absolute inset-0">
      <img src={photo} alt="" draggable={false} onError={() => setLost(true)} className="absolute inset-0 w-full h-full object-cover" />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.46)_0,rgba(0,0,0,0)_32%,rgba(0,0,0,0)_50%,rgba(0,0,0,.66)_100%)]" />
      <div className="deck-face">
        <Who who={who} title={title ?? who?.name} sub={when} light />
        <div className="mt-auto">{text && <p className="text-white text-[1.2rem] font-medium leading-[1.36] line-clamp-5 [text-wrap:pretty]">{lineOf(text, 190)}</p>}<p className="mt-3 text-[15px] font-semibold text-white/90">{foot}</p></div>
      </div>
    </div>
  );
  return (
    <div className="deck-face">
      <Who who={who} title={title ?? who?.name} sub={when} />
      <div className="flex-1 min-h-0 my-6 flex flex-col justify-center overflow-hidden"><Fit text={lineOf(text, 240)} max={44} min={20} /></div>
      <p className="text-[15px] font-semibold leading-snug" style={{ color: groundInk(tone) }}>{foot}</p>
    </div>
  );
};

/** The same question for both of you; theirs opens once yours is written */
export const QuestionFace: React.FC<{ question: string; label: string; them: Face | null; answered: string | null; note: string }> = ({ question, label, them, answered, note }) => (
  <div className="deck-face">
    <Label tone="butter">{label}</Label>
    <div className="flex-1 min-h-0 mt-2.5 mb-5 overflow-hidden"><Fit text={question} max={46} min={22} /></div>
    {answered ? (
      <div className="rounded-[1.6rem] p-5" style={{ background: TONES.butter.soft }}>
        <Who who={them} title={answered} />
        <div className="deck-optional mt-4 space-y-2.5" aria-hidden="true"><div className="h-[11px] w-11/12 rounded-full bg-[#f3dc93]" /><div className="h-[11px] w-7/12 rounded-full bg-[#f3dc93]" /></div>
        <p className="mt-3.5 text-[14.5px] leading-snug [text-wrap:balance]" style={{ color: TONES.butter.ink }}>{note}</p>
      </div>
    ) : <p className="text-[15px] leading-snug text-slate-500 [text-wrap:balance]">{note}</p>}
  </div>
);

/** Both answers, side by side at last */
export const BothFace: React.FC<{ question: string; mine: { who: Face; text: string }; theirs: { who: Face; text: string } }> = ({ question, mine, theirs }) => (
  <div className="deck-face">
    <Label tone="butter">{question}</Label>
    <div className="flex-1 min-h-0 mt-5 grid grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
      {[theirs, mine].map(({ who, text }, i) => (
        <div key={i} className="rounded-[1.6rem] p-4 flex items-center gap-3 overflow-hidden" style={{ background: i ? '#f3f6f8' : TONES.butter.soft }}>
          <img src={who.avatar} alt={who.name} draggable={false} className="w-9 h-9 rounded-full object-cover bg-slate-100 shrink-0" />
          <div className="min-w-0 flex-1 h-full overflow-hidden flex flex-col justify-center"><Fit as="p" text={lineOf(text, 220)} max={25} min={15} className="!leading-[1.22]" /></div>
        </div>
      ))}
    </div>
  </div>
);

/** A day of yours, come round again */
export const MemoryFace: React.FC<{ day: string; date: string; text: string; photo?: string; by: string; /** Far down a page */ lazy?: boolean }> = ({ day, date, text, photo, by, lazy }) => {
  const [lost, setLost] = useState(false);
  if (photo && !lost) return (
    <div className="absolute inset-0">
      <img src={photo} alt="" loading={lazy ? 'lazy' : undefined} decoding={lazy ? 'async' : undefined} draggable={false} onError={() => setLost(true)} className="absolute inset-0 w-full h-full object-cover" />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.42)_0,rgba(0,0,0,0)_34%,rgba(0,0,0,0)_52%,rgba(0,0,0,.66)_100%)]" />
      <div className="deck-face text-white">
        <h2 className="font-display text-[clamp(2.2rem,9.4cqh,3rem)] leading-none">{day}</h2><p className="mt-2 text-[15px] font-semibold text-white/85">{date}</p>
        {text && <p className="mt-auto text-[1.2rem] font-medium leading-[1.36] line-clamp-5 [text-wrap:pretty]">{lineOf(text, 190)}</p>}
      </div>
    </div>
  );
  return (
    <div className="deck-face" style={{ background: TONES.peach.soft }}>
      <h2 className="font-display text-[clamp(2.2rem,9.4cqh,3rem)] leading-none text-slate-900">{day}</h2><p className="mt-2 text-[15px] font-semibold" style={{ color: TONES.peach.ink }}>{date}</p>
      <div className="flex-1 min-h-0 my-5 flex flex-col justify-center overflow-hidden"><Fit as="p" text={lineOf(text, 240)} max={36} min={19} /></div>
      <p className="text-[15px] font-semibold text-slate-600">{by}</p>
    </div>
  );
};

/** Day 1, asked once */
export const DayOneFace: React.FC<{ value: string; onChange: (v: string) => void; max: string; id?: string }> = ({ value, onChange, max, id = 'day-one' }) => {
  const T = useUi(words);
  return (
    <div className="deck-face">
      <Art list={['🗓️', '💞']} />
      <h2 className="font-display deck-title text-slate-900"><label htmlFor={id}>{T.oneTitle}</label></h2>
      <p className="deck-more mt-3">{T.oneBody}</p>
      <input id={id} type="date" value={value} max={max} min="1950-01-01" onChange={e => onChange(e.target.value)} className="mt-5 w-full h-[3.4rem] rounded-2xl px-4 text-[17px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900" style={{ background: TONES.rose.soft }} />
    </div>
  );
};

/** A round day, big */
export const BigDayFace: React.FC<{ day: string; since: string; faces: Face[] }> = ({ day, since, faces }) => (
  <div className="deck-face text-center">
    <div className="flex-1 min-h-0 flex items-center justify-center"><Pair faces={faces} /></div>
    <div className="h-[9rem] flex flex-col justify-end overflow-hidden"><Fit text={day} max={76} min={30} one className="!leading-[.98]" /></div>
    <p className="deck-more mt-3">{since}</p>
  </div>
);
/** The two of you as two photographs, overlapping */
export const Pair: React.FC<{ faces: Face[]; size?: number; moving?: boolean }> = ({ faces, size = 112, moving }) => (
  <span className="relative flex items-center justify-center" aria-hidden="true">
    {faces.slice(0, 2).map((p, i) => (
      <span key={i} className={moving ? (i ? 'meet-right' : 'meet-left') : ''} style={{ marginLeft: i ? -size * 0.2 : 0, zIndex: i }}>
        <span className="block overflow-hidden bg-white" style={{ width: size, height: size * 1.26, borderRadius: size * 0.2, border: `${Math.round(size * 0.042)}px solid #fff`, transform: `rotate(${i ? 6 : -7}deg) translateY(${i ? size * 0.07 : 0}px)`, boxShadow: '0 22px 40px -24px rgba(30,20,60,.55)' }}>
          <img src={p.avatar} alt="" draggable={false} className="w-full h-full object-cover bg-slate-100" />
        </span>
      </span>
    ))}
  </span>
);

/** Words with a picture over them: an offer, a nudge, how it was */
/** A color: theirs, yours to pick, or the one that's only here this month */
export const ColorFace: React.FC<{ top: Pastel | null; bottom: Pastel | null; tone: Tone; label?: string; title: string; body?: string }> = ({ top, bottom, tone, label, title, body }) => (
  <div className="deck-face">
    <div className="flex-1 min-h-0 flex items-center justify-center pb-3"><Macaron top={top} bottom={bottom} className="!w-[min(92%,calc(38cqh*1.51))]" /></div>
    {label && <Label tone={tone}>{label}</Label>}
    <div className={label ? 'mt-1.5' : ''}><Title>{title}</Title></div>
    {body && <p className="deck-more mt-3">{body}</p>}
  </div>
);
export const PlainFace: React.FC<{ art: string[]; tone: Tone; label?: React.ReactNode; title: string; body?: React.ReactNode; children?: React.ReactNode }> = ({ art, tone, label, title, body, children }) => (
  <div className="deck-face">
    <Art list={art} />
    {label && <Label tone={tone}>{label}</Label>}
    <div className={label ? 'mt-1.5' : ''}><Title>{title}</Title></div>
    {body && <p className="deck-more mt-3">{body}</p>}
    {children}
  </div>
);

/** Something Bella says, with whatever she has ready to press */
export const BellaFace: React.FC<{ label: string; body: string; children?: React.ReactNode; busy?: boolean }> = ({ label, body, children, busy }) => (
  <div className="deck-face">
    <div className="flex items-center gap-3"><BelluhOrb size={40} thinking={busy} /><Label tone="mint">{label}</Label></div>
    <div className="flex-1 min-h-0 mt-5 mb-4 overflow-hidden"><Fit text={body} max={36} min={19} /></div>
    {children && <div data-still className="max-h-[52%] overflow-y-auto no-scrollbar -mx-1 px-1">{children}</div>}
  </div>
);

/** A few times to choose from; the first is already chosen */
export const PlanFace: React.FC<{ label: string; title: string; details: string | null; /** A day in parts: the hour, and what it is */ parts?: { emoji: string; at: string; what: string }[]; options: { id: string; text: string }[]; picked: string; onPick: (id: string) => void }> = ({ label, title, details, parts, options, picked, onPick }) => (
  <div className="deck-face">
    <Label tone="mint">{label}</Label>
    {parts?.length ? <h2 className={`mt-1.5 font-display text-[2.2rem] leading-[1.03] text-slate-900 [text-wrap:balance] ${tails(title)}`}>{title}</h2> : <div className="flex-1 min-h-0 mt-2 mb-4 overflow-hidden"><Fit text={title} max={40} min={22} /></div>}
    {parts?.length ? (
      <ol className="flex-1 min-h-0 overflow-hidden mt-4 mb-4 flex flex-col justify-evenly gap-1.5" data-testid="plan-parts">
        {parts.slice(0, 5).map((p, i) => <li key={i} className="flex items-center gap-3 text-slate-900"><Emoji e={p.emoji} size={30} className="shrink-0" /><span className="min-w-0"><span className="block text-[14px] leading-tight font-semibold text-slate-600 tabular-nums">{p.at}</span><span className="block text-[16.5px] leading-[1.22] font-semibold line-clamp-2 [text-wrap:pretty]">{p.what}</span></span></li>)}
      </ol>
    ) : details && <p className="deck-more deck-optional mb-4 line-clamp-3">{details}</p>}
    <div role="radiogroup" aria-label={title} className="grid gap-2" data-still>
      {options.slice(0, 4).map(o => (
        <button key={o.id} type="button" role="radio" aria-checked={picked === o.id} onClick={() => onPick(o.id)} className="min-h-[3.1rem] rounded-2xl px-4 flex items-center justify-between gap-3 text-left text-[15.5px] font-semibold text-slate-900" style={{ background: picked === o.id ? TONES.mint.bg : '#f3f6f8' }}>
          <span className="min-w-0">{o.text}</span>{picked === o.id && <Check size={18} className="shrink-0" />}
        </button>
      ))}
    </div>
  </div>
);

/** Bella out looking for another evening */
export const LookingFace: React.FC<{ lines: string[] }> = ({ lines }) => {
  const [i, setI] = useState(0);
  React.useEffect(() => { const t = setInterval(() => setI(x => Math.min(x + 1, lines.length - 1)), 2600); return () => clearInterval(t); }, [lines.length]);
  return <div className="deck-face items-center justify-center text-center" role="status"><BelluhOrb size={96} thinking /><p key={i} className="mt-7 font-display text-[1.6rem] leading-[1.12] text-slate-900 animate-fade-in [text-wrap:balance]">{lines[i]}</p></div>;
};
