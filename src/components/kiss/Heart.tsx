// Two thumbs that stand like a heart, waiting for the real ones (docs/kiss.md): the same drawing a kiss begins with, as part of the page, so it's there
// before any script is. Whichever thumb is still missing beats.
import React from 'react';
import { RIDGE, svgOf, type Tone } from '../../lib/kiss/print';
import type { Side } from '../../lib/kiss/kiss';

/** How high the paper is for its width. styles.css knows it too (.kiss-heart). */
const TALL = .82, none: Tone = { ground: '', ink: '' }, D = svgOf({ ms: 0, at: [[0, 0], [0, 0]], shake: [[0], [0]] }, 20261226, [none, none], TALL, 1);
const Heart: React.FC<{ tones: readonly [Tone, Tone]; /** Down already */ there?: Side | null; calm?: boolean; className?: string }> = ({ tones, there = null, calm, className = '' }) => (
  <svg viewBox={D.box} className={`kiss-heart ${calm ? '' : 'is-up'} ${className}`} data-there={there ?? undefined} aria-hidden="true">
    {D.sides.map((s, i) => <g key={i} className="kiss-side" fill="none"><path d={s.thumb} fill={tones[i].ink} />{s.ridges.map((d, j) => <path key={j} d={d} stroke="#fff" strokeWidth={RIDGE} />)}</g>)}
  </svg>
);
export default Heart;
