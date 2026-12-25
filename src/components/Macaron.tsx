// The two of you as one macaron: your color on top, theirs underneath. It was drawn once, in no color (scripts/art/macaron.c): the pictures
// say where it is, how deep it goes and where it shines, and the page lays any color under them, so there's one for every color there is.
import React from 'react';
import type { Pastel } from '../lib/colors';

/** Every color at once, in solid pieces */
const ALL = 'linear-gradient(90deg,#ffb1c9 0 17%,#ffc3a0 0 34%,#fbdc7e 0 50%,#a5e0be 0 66%,#a9cdf5 0 83%,#cdb9fa 0)';
const look = (c: Pastel | null): React.CSSProperties => ({ ['--c' as any]: c?.shell ?? ALL });

export const Macaron: React.FC<{ top: Pastel | null; bottom: Pastel | null; className?: string; /** Which half has just changed, and how often one has */ jump?: { half: 0 | 1; n: number } }> = ({ top, bottom, className = '', jump }) => (
  <span className={`mac ${className}`} aria-hidden="true"><span className="mac-room">
    <span key={`b${jump?.half === 1 ? jump.n : ''}`} className={`mac-p mac-bottom ${jump?.half === 1 ? 'mac-in' : ''}`} style={look(bottom)} />
    <span className="mac-cream" />
    <span key={`t${jump?.half === 0 ? jump.n : ''}`} className={`mac-p mac-top ${jump?.half === 0 ? 'mac-in' : ''}`} style={look(top)} />
  </span></span>
);
/** One color, small: a place in the box */
export const Mini: React.FC<{ color: Pastel | null; className?: string }> = ({ color, className = '' }) => (
  <span className={`mac mac-small ${className}`} aria-hidden="true"><span className="mac-cream" /><span className="mac-p" style={look(color)} /></span>
);
