// One thing you can set: its own solid color, a picture, its name in the big voice, what it does in a line or two, and at
// most one main thing to press. Settings, your own page and Bella's sheet are all made of these.
import React from 'react';
import { TONES, type Tone } from '../lib/deck';
import { Big } from '../lib/emoji3d';

export const PRESS = 'min-h-[3.25rem] px-6 py-2 rounded-full bg-slate-900 text-white text-[16.5px] leading-tight font-semibold hover:bg-black disabled:opacity-60 inline-flex items-center justify-center gap-2 text-center';
export const PRESS_SOFT = 'min-h-[3.25rem] px-5 py-2 rounded-full bg-white text-slate-900 text-[16.5px] leading-tight font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2 text-center';
export const PRESS_QUIET = 'min-h-[3.25rem] px-3 text-[16px] leading-tight font-semibold text-slate-700 hover:text-slate-900 disabled:opacity-60';

const SettingCard: React.FC<{ e: string; tone?: Tone; title: string; aside?: React.ReactNode; children?: React.ReactNode; className?: string }> = ({ e, tone, title, aside, children, className = '' }) => (
  <section className={`rounded-[1.9rem] p-5 md:p-6 ${className}`} style={{ background: tone ? TONES[tone].bg : '#fff' }}>
    <div className="flex items-center gap-3.5">
      <Big e={e} size={40} className="shrink-0" now={false} />
      <h3 className="flex-1 min-w-0 font-display text-[1.6rem] leading-[1.08] text-slate-900 [text-wrap:balance] [word-break:auto-phrase]">{title}</h3>
      {aside}
    </div>
    {children && <div className="mt-2.5 text-[16px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{children}</div>}
  </section>
);
export default SettingCard;

/** On or off */
export const Switch: React.FC<{ on: boolean; label: string; busy?: boolean; onClick: () => void }> = ({ on, label, busy, onClick }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={onClick}
    className={`shrink-0 w-16 h-10 rounded-full relative transition-colors disabled:opacity-60 ${on ? 'bg-slate-900' : 'bg-slate-900/15'}`}>
    <span className={`absolute top-1 w-8 h-8 rounded-full bg-white transition-all ${on ? 'left-7' : 'left-1'}`} />
  </button>
);
