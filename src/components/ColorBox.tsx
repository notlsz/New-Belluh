// The box every color comes in (docs/colors.md): twenty-four macarons, the one that's only here this month, and a strip to mix any other.
// The same box on the front page and in the app; who it's for, and what happens with the color, is up to whoever opens it.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/colors';
import { COLORS, EVERY, WHEEL, colorOf, hueOf, mixKey, monthColor } from '../lib/colors';
import { middleOf, type At } from '../lib/wear';
import { calm } from '../lib/useSeen';
import { Mini } from './Macaron';
import { Big } from '../lib/emoji3d';

type Names = Record<string, string>;
/** What a color is called by whoever is reading */
export const useColorName = (): ((key: string | null | undefined) => string) => {
  const T = useUi(words);
  return key => { const c = colorOf(key); return !c ? T.every : hueOf(c.key) !== null ? T.mine : (T.names as Names)[c.key] ?? c.key; };
};
const STRIP = `linear-gradient(90deg, ${WHEEL.map((c, i) => `${c} ${((i / 36) * 100).toFixed(2)}% ${(((i + 1) / 36) * 100).toFixed(2)}%`).join(', ')})`;

const ColorBox: React.FC<{ value: string | null; onPick: (key: string, at: At | null) => void; /** In the app: back to a color with each card */ every?: boolean; className?: string }> = ({ value, onPick, every, className = '' }) => {
  const T = useUi(words), nameOf = useColorName(), { f, date } = useI18n(), strip = useRef<HTMLInputElement>(null);
  // Which month it is, the reader's own clock says; the page arrives without it
  const [now, setNow] = useState<Date | null>(null); useEffect(() => setNow(new Date()), []);
  const month = useMemo(() => (now ? monthColor(now) : null), [now?.getMonth()]), hue = hueOf(value), here = colorOf(value)?.key ?? EVERY;
  // Surprise me: round the box, slower and slower, and it stops on one
  const spin = useRef(0); useEffect(() => () => window.clearTimeout(spin.current), []);
  const surprise = (e: React.MouseEvent<HTMLElement>) => {
    const at = middleOf(e.currentTarget), pool = [...COLORS, ...(month ? [month] : [])].filter(c => c.key !== here), last = pool[Math.floor(Math.random() * pool.length)]; window.clearTimeout(spin.current);
    if (calm()) { onPick(last.key, null); return; }
    let i = Math.floor(Math.random() * 24), wait = 46; const turn = () => { wait *= 1.17; if (wait > 330) { onPick(last.key, at); return; } onPick(COLORS[(i += 7) % 24].key, null); spin.current = window.setTimeout(turn, wait); }; turn();
  };
  const tile = (on: boolean) => `min-w-0 rounded-[1.7rem] p-3.5 sm:p-4 min-h-[9.4rem] flex flex-col items-start justify-between gap-2 text-left transition-colors ${on ? 'bg-white' : 'bg-white/60 hover:bg-white/80'}`;
  const second = every ? { on: here === EVERY, art: <Mini color={null} className="!w-[4.6rem]" />, small: T.everyBody, big: T.every, go: (e: React.MouseEvent<HTMLElement>) => onPick(EVERY, middleOf(e.currentTarget)), id: EVERY } : { on: false, art: <Big e="🎲" size={52} now={false} />, small: '', big: T.surprise, go: surprise, id: 'surprise' };
  return (
    <div className={className} data-testid="color-box">
      <div className="grid grid-cols-6 gap-x-1.5 gap-y-3 sm:gap-x-3 sm:gap-y-4 mac-far">
        {COLORS.map(c => <button key={c.key} type="button" aria-label={nameOf(c.key)} title={nameOf(c.key)} aria-pressed={here === c.key} data-color={c.key} onClick={e => { window.clearTimeout(spin.current); onPick(c.key, middleOf(e.currentTarget)); }} className="mac-pick relative min-h-[2.75rem] flex items-center"><Mini color={c} /></button>)}
      </div>
      <div className="!mt-3 grid grid-cols-2 gap-3 mac-far">
        <button type="button" disabled={!month} aria-pressed={!!month && here === month.key} data-color="month" onClick={e => { window.clearTimeout(spin.current); if (month) onPick(month.key, middleOf(e.currentTarget)); }} className={tile(!!month && here === month.key)}>
          <span className="block w-[4.6rem] min-h-[3rem]">{month && <Mini color={month} />}</span>
          <span className="block min-w-0"><span className="block text-[14.5px] font-semibold leading-snug text-slate-700">{month && now ? f(T.month, { month: date(now, { month: 'long' }) }) : '\u00a0'}</span>
            <span className="block mt-0.5 font-display text-[1.35rem] leading-[1.08] text-slate-900 [overflow-wrap:anywhere]">{month ? nameOf(month.key) : '\u00a0'}</span></span>
        </button>
        <button type="button" aria-pressed={every ? second.on : undefined} data-color={second.id} onClick={second.go} className={tile(second.on)}>
          <span className="block min-h-[3rem]">{second.art}</span>
          <span className="block min-w-0">{second.small && <span className="block text-[14.5px] font-semibold leading-snug text-slate-700">{second.small}</span>}<span className="block mt-0.5 font-display text-[1.35rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{second.big}</span></span>
        </button>
      </div>
      <label className="block mt-6"><span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 mb-3"><span className="font-display text-[1.35rem] leading-tight text-slate-900">{T.mix}</span><span className="text-[14.5px] font-semibold text-slate-700">{T.mixBody}</span></span>
        <input ref={strip} type="range" min={0} max={359} step={3} value={hue ?? 200} onChange={e => { window.clearTimeout(spin.current); onPick(mixKey(+e.target.value), null); }} className="hue" style={{ ['--wheel' as any]: STRIP, ['--thumb' as any]: hue === null ? '#fff' : colorOf(value)?.shell }} data-color="mix" />
      </label>
      {every && <button type="button" onClick={surprise} data-color="surprise" className="mt-4 h-12 px-3 -ml-3 inline-flex items-center gap-2.5 text-[16px] font-semibold text-slate-900 hover:opacity-65"><Big e="🎲" size={28} now={false} />{T.surprise}</button>}
    </div>
  );
};
export default ColorBox;
