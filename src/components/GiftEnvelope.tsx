import React from 'react';
import { TONES, type Tone } from '../lib/deck';
import { Big } from '../lib/emoji3d';
import { useI18n, useUi } from '../i18n';
import deckUi from '../i18n/ui/deck';

/** In the order of gift.occasions: what's being celebrated gives a gift its colors. The number is kept with it. */
export const LOOKS: { tone: Tone; paper: string; e: string }[] = [
  { tone: 'sky', paper: '#63b5d5', e: '💞' }, { tone: 'butter', paper: '#f4bf3d', e: '💍' }, { tone: 'lilac', paper: '#a48ff0', e: '💐' },
  { tone: 'peach', paper: '#f59b72', e: '🎂' }, { tone: 'mint', paper: '#5fbf93', e: '🏠' }, { tone: 'rose', paper: '#ee83bf', e: '💌' },
];
export type Look = typeof LOOKS[number];
export const lookOf = (n: number): Look => LOOKS[n % LOOKS.length] ?? LOOKS[0];
const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const move = 'cubic-bezier(.65,0,.35,1)', still = 'motion-reduce:!transition-none';

/**
 * A year for two: a season ticket standing in its envelope. Closing it slides the ticket in, brings the flap down and
 * writes their names on the front; opening it does the same the other way round. The ticket takes its room even while it's
 * inside, so the whole of it stands at `shut` when closed and at `out` when open. It's tucked in as deep as the pocket's
 * front reaches (--tuck).
 */
const GiftEnvelope: React.FC<{ look: Look; names: string; note: string; from: string; /** Under the names, when it's closed */ line: string; closed: boolean; mailed?: boolean; label: string; shut?: string; out?: string; className?: string }> = ({ look, names, note, from, line, closed, mailed = false, label, shut = '-4rem', out = '0px', className = 'max-w-[29rem] lg:max-w-[33rem]' }) => {
  const { d } = useI18n();
  const K = useUi(deckUi), g = d.gift, ink = TONES[look.tone].ink, inside = mix(look.paper, '#0f172a', 0.34), fold = mix(look.paper, '#ffffff', 0.24), sample = `${d.common.me} & ${d.common.partner}`;
  const paint = { transition: 'fill .6s' }, big = [...(names || sample)].length > 18, at = (then: string, open: string) => (closed ? then : open);
  return (
    <div className={`relative isolate w-full [container-type:inline-size] [--tuck:25.5cqw] ${still} ${className}`} style={{ clipPath: 'inset(-4rem -4rem 0 -4rem)', transform: `translateY(${at(shut, out)})`, transition: `transform .9s ${move} ${at('0s', '.62s')}` }} role="img" aria-label={label}>
      <div className={`relative z-10 px-[6%] [filter:drop-shadow(0_-10px_24px_rgba(15,23,42,.1))] ${still}`} style={{ transform: closed ? 'translateY(calc(100% - var(--tuck) + .9rem))' : 'none', transition: `transform .9s ${move} ${at('0s', '.62s')}` }}>
        <div className="ticket relative grid min-h-[calc(var(--tuck)+11rem)]" style={{ gridTemplateColumns: 'minmax(0,1fr) var(--stub)', ['--stub' as any]: '6rem', ['--line' as any]: TONES[look.tone].bg }}>
          <div className="pl-5 pr-4 pt-6 pb-[calc(var(--tuck)+.8rem)] text-left">
            <p className="-mr-2 flex items-center gap-1.5 text-[13.5px] tracking-[-0.01em] font-semibold leading-snug" style={{ color: ink }}><Big e={look.e} size={26} className="shrink-0" now={false} />{g.yearFor}</p>
            <p className={`mt-2 font-display text-slate-900 break-words [text-wrap:balance] transition-opacity ${big ? 'text-[1.4rem] leading-[1.1]' : 'text-[1.9rem] leading-[1.04]'} ${names ? '' : 'opacity-35'}`}>{names || sample}</p>
            <p className="mt-2.5 text-[14.5px] leading-[1.4] text-slate-600 line-clamp-5 [text-wrap:pretty]">{note}</p>
            {from && <p className="mt-1.5 text-[14.5px] font-semibold text-slate-900 break-words">{from}</p>}
          </div>
          <p className="pt-9 text-center font-display text-[1.45rem] leading-[1.02] text-slate-900">{K.admit}<br />{K.two}</p>
        </div>
      </div>
      <div data-envelope className="relative -mt-[--tuck] aspect-[460/286]">
        {/* The inside of the envelope and its open flap, behind the ticket; the front pocket and the closed flap, before it */}
        <svg viewBox="0 0 460 140" preserveAspectRatio="none" aria-hidden className={`absolute z-0 inset-x-0 bottom-[calc(100%-1px)] w-full h-[46%] origin-bottom ${still}`} style={{ transform: closed ? 'scaleY(0)' : 'none', transition: `transform .36s ${at('ease-in .8s', 'ease-out .42s')}` }}><path d="M6 140 L206 16 Q230 1 254 16 L454 140 Z" fill={inside} style={paint} /></svg>
        <span className="absolute z-0 inset-x-0 top-0 bottom-1/4" style={{ background: inside, transition: 'background .6s' }} />
        <svg viewBox="0 0 460 286" aria-hidden className="absolute z-20 inset-0 w-full h-full">
          <path d="M0 0 L230 142 L460 0 V260 a26 26 0 0 1 -26 26 H26 a26 26 0 0 1 -26 -26 Z" fill={look.paper} style={paint} />
          <path d="M7 277 L204 119 Q230 99 256 119 L453 277 Q445 286 434 286 H26 Q15 286 7 277 Z" fill={fold} style={paint} />
        </svg>
        <svg viewBox="0 0 460 150" preserveAspectRatio="none" aria-hidden className={`absolute z-30 inset-x-0 top-0 w-full h-[52%] origin-top ${still}`} style={{ filter: 'drop-shadow(0 5px 7px rgba(15,23,42,.16))', transform: closed ? 'none' : 'scaleY(0)', transition: `transform .42s ${at('ease-out 1.16s', 'ease-in')}` }}><path d="M0 0 H460 L256 138 Q230 154 204 138 Z" fill={mix(look.paper, '#ffffff', 0.12)} style={paint} /></svg>
        <div className={`absolute z-40 inset-x-0 bottom-0 px-6 pb-[6%] text-center ${still}`} style={{ opacity: closed ? 1 : 0, transition: `opacity ${at('.6s 1.6s', '.2s')}` }}>
          <p className={`font-display text-slate-900 break-words ${big ? 'text-[1.35rem]' : 'text-[1.9rem]'} leading-[1.06]`}>{names}</p>
          <p className="mt-1.5 text-[15px] font-semibold text-slate-900">{line}</p>
        </div>
        {/* A stamp, when it's going by mail */}
        <span className="absolute z-40 right-[5%] top-[36%] w-[13%] aspect-[4/5] bg-white grid place-items-center rounded-[3px]" style={{ opacity: mailed ? 1 : 0, transform: mailed ? 'rotate(5deg)' : 'rotate(16deg) scale(.6)', transition: 'opacity .3s, transform .4s cubic-bezier(.3,1.4,.5,1)' }}><Big e={look.e} size="68%" now={false} /></span>
      </div>
    </div>
  );
};

export default GiftEnvelope;
