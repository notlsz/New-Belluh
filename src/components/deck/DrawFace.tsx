// The day's drawing as a card (docs/draw-me.md): an empty frame, one with a cloth over it because the other one has been here, or both of them
import React from 'react';
import { Framed } from '../draw/Framed';
import { Big } from '../../lib/emoji3d';
import type { Room } from '../../lib/draw/work';
import { Label, Title } from './faces';
import type { Tone } from '../../lib/deck';

const DrawFace: React.FC<{ frames: { room: Room; cloth?: boolean }[]; tone: Tone; label?: string; title: string; body: string }> = ({ frames, tone, label, title, body }) => (
  <div className="deck-face">
    <div className="draw-face">{frames.map((x, i) => <span key={i} className={frames.length > 1 ? 'draw-face-two' : ''}><Framed small color={x.room.frame} paper={x.room.paper} cloth={x.cloth ? x.room.cloth : null}>{!x.cloth && <span className="absolute inset-0 flex items-center justify-center"><Big e="✏️" size="48%" className="easel-hint" /></span>}</Framed></span>)}</div>
    {label && <Label tone={tone}>{label}</Label>}
    <div className={label ? 'mt-1.5' : ''}><Title>{title}</Title></div>
    <p className="deck-more mt-3">{body}</p>
  </div>
);
export default DrawFace;
