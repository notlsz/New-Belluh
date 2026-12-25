// A drawing in a frame far too good for it (docs/draw-me.md). The frame and the cloth were carved once, in no color (scripts/art/frame.c): the
// pictures say where they are, how deep they go and where they shine, and the page lays any color under them. Sold ones turn to gold.
import React, { forwardRef } from 'react';

export const GOLD = '#f3b92c';
/** `color` is the frame's, `paper` what's in it; `cloth` covers it (its own color) and `off` lets it fall */
export const Framed = forwardRef<HTMLSpanElement, { color: string; paper: string; small?: boolean; gold?: boolean; cloth?: string | null; off?: boolean; className?: string; style?: React.CSSProperties; children?: React.ReactNode }>(({ color, paper, small, gold, cloth, off, className = '', style, children }, ref) => (
  <span ref={ref} className={`frame ${small ? 'frame-small' : ''} ${gold ? 'is-gold' : ''} ${className}`} style={{ ['--c' as any]: gold ? GOLD : color, ['--paper' as any]: paper, ...style }}>
    <span className="frame-shadow" aria-hidden="true" />
    <span className="frame-paper"><span className="frame-sheet">{children}</span></span>
    <span className="frame-wood" aria-hidden="true" />
    {cloth && <span className={`frame-cloth ${off ? 'is-off' : ''}`} style={{ ['--c' as any]: cloth }} aria-hidden="true" data-testid="cloth" />}
  </span>
));
Framed.displayName = 'Framed';
