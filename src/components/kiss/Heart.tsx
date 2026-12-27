// Two thumbs that stand like a heart, waiting for the real ones (docs/kiss.md): the same drawing a kiss begins with, as part of the page, so it's there
// before any script is. Whichever thumb is still missing beats.
import React from 'react';
import { RIDGE, svgOf, type Tone } from '../../lib/kiss/print';
import type { Side } from '../../lib/kiss/kiss';

/** How high the paper is for its width. styles.css knows it too (.kiss-heart). */
const TALL = .82, none: Tone = { ground: '', ink: '' }, D = svgOf({ ms: 0, at: [[0, 0], [0, 0]], shake: [[0], [0]] }, 20261226, [none, none], TALL, 1), W = +D.box.split(' ')[2];
const Heart: React.FC<{ tones: readonly [Tone, Tone]; /** Down already */ there?: Side | null; calm?: boolean; /** From afar (docs/afar.md): the gap, as a part of the width of what it stands on, of which this is `of` wide */ apart?: number; of?: number; className?: string }> = ({ tones, there = null, calm, apart = 0, of = 1, className = '' }) => (apart ? <Two tones={tones} g={(W * apart) / of / 2} className={className} /> : (
  <svg viewBox={D.box} className={`kiss-heart ${calm ? '' : 'is-up'} ${className}`} data-there={there ?? undefined} aria-hidden="true">
    {D.sides.map((s, i) => <g key={i} className="kiss-side" fill="none"><path d={s.thumb} fill={tones[i].ink} />{s.ridges.map((d, j) => <path key={j} d={d} stroke="#fff" strokeWidth={RIDGE} />)}</g>)}
  </svg>
));
/** Its two halves, each cut where its side ends */
const Two: React.FC<{ tones: readonly [Tone, Tone]; g: number; className: string }> = ({ tones, g, className }) => { const id = React.useId(); return (
  <svg viewBox={D.box} className={`kiss-heart ${className}`} aria-hidden="true">
    <defs>{([0, 1] as const).map(i => <clipPath key={i} id={`${id}${i}`}><rect x={i ? g : -9} y={-9} width={9 - g} height={18} /></clipPath>)}</defs>
    {D.sides.map((s, i) => <g key={i} clipPath={`url(#${id}${i})`} fill="none"><g transform={`translate(${i ? g : -g} 0)`}><path d={s.thumb} fill={tones[i].ink} />{s.ridges.map((d, j) => <path key={j} d={d} stroke="#fff" strokeWidth={RIDGE} />)}</g></g>)}
  </svg>
); };
export default Heart;
