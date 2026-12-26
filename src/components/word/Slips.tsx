// Around one slip: what was it, word for word; the moment somebody finds out they were heard; one of them again, to pay it or strike it; all of a day.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { spokenIn, useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import { Big } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { pieces } from '../../lib/word/say';
import { LINE, type Slip } from '../../lib/word/table';

export const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', WHITE = 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50', BIG = 'font-display [text-wrap:balance] leading-[1.02] [html:lang(ja)_&]:leading-[1.18] [html:lang(zh)_&]:leading-[1.18] [html:lang(ko)_&]:leading-[1.16]';
/** The hour, the way it's written there */
export const useHour = () => { const { tag } = useI18n(); return (t: number, tz?: string): string => { try { return new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(t); } catch { return new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit' }).format(t); } }; };
const MARKS: Record<string, [string, string]> = { en: ['“', '”'], ja: ['「', '」'], fr: ['« ', ' »'], de: ['„', '“'], it: ['«', '»'], es: ['«', '»'], nl: ['‘', '’'], pl: ['„', '”'], ro: ['„', '”'], sv: ['”', '”'], da: ['”', '”'], nb: ['«', '»'], ar: ['«', '»'], he: ['״', '״'], 'zh-TW': ['「', '」'], 'zh-HK': ['「', '」'] };
/** Between who it was and when */
export const useSep = (): string => { const { lang, own } = useI18n(), l = own ?? lang; return l === 'ar' ? '، ' : l === 'ja' ? '、' : /^zh/.test(l) ? '，' : ', '; };
/** What they said, between the marks of the language, the word standing out of it */
export const Quote: React.FC<{ text: string; word: string; className?: string; /** Only the word, when nothing else was written down */ bare?: boolean }> = ({ text, word, className = '' }) => {
  const { lang, own } = useI18n(), [a, b] = MARKS[own ?? lang] ?? MARKS.en;
  return <span className={`said-quote ${className}`}>{a}{text ? pieces(text, word).map((p, i) => (p.hot ? <mark key={i}>{p.text}</mark> : <React.Fragment key={i}>{p.text}</React.Fragment>)) : <mark>{word}</mark>}{b}</span>;
};
const Over: React.FC<{ children: React.ReactNode; bg: string; onClose?: () => void; label: string; testid: string; dark?: boolean }> = ({ children, bg, onClose, label, testid, dark }) => {
  const T = useUi(words), { own } = useI18n(), box = useRef<HTMLDivElement>(null), leave = useRef(onClose); leave.current = onClose;
  useEffect(() => { const before = document.activeElement as HTMLElement | null; if (!box.current?.contains(document.activeElement)) box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && leave.current) { e.stopPropagation(); leave.current(); } }; window.addEventListener('keydown', key, true); return () => { window.removeEventListener('keydown', key, true); before?.focus?.(); }; }, []);
  return createPortal(<div ref={box} {...spokenIn(own)} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} data-app data-over data-testid={testid} className={`word-over ${dark ? 'text-white' : 'text-slate-900'}`} style={{ background: bg }}>{onClose && <button type="button" onClick={onClose} aria-label={T.close} className="absolute z-10 top-2 end-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>}{children}</div>, document.body);
};

/** Straight after: it's counted already, and this is for what it was. Skipping is as easy as keeping it. */
export const Ask: React.FC<{ title: string; bg: string; onKeep: (line: string) => void; onSkip: () => void; onUndo: () => void }> = ({ title, bg, onKeep, onSkip, onUndo }) => {
  const T = useUi(words), [text, setText] = useState(''), field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { field.current?.focus(); }, []);
  const keep = () => { const t = text.trim(); if (t) onKeep(t); else onSkip(); };
  return (
    <Over bg={bg} onClose={onSkip} label={title} testid="what-said">
      <div className="word-ask">
        <h2 className={`${BIG} text-[clamp(2rem,9.4vw,3.6rem)]`}><Phrased text={title} /></h2>
        <textarea ref={field} value={text} maxLength={LINE} rows={2} onChange={e => setText(e.target.value.replace(/\n/g, ' '))} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); keep(); } }} placeholder={T.word} aria-label={T.word} enterKeyHint="done" autoCapitalize="sentences" data-testid="line" className="font-display" />
        <div className="mt-4 grid grid-cols-2 gap-2.5"><button type="button" onClick={onSkip} className={WHITE} data-testid="skip">{T.skip}</button><button type="button" onClick={keep} disabled={!text.trim()} className={DARK} data-testid="keep">{T.keep}</button></div>
        <button type="button" onClick={onUndo} className="mt-1 h-12 px-4 text-[15.5px] font-semibold hover:opacity-65" data-testid="undo">{T.undo}</button>
      </div>
    </Over>
  );
};

/** Their phone goes black */
export const Caught: React.FC<{ slip: Slip; word: string; by: string; tz: string; pic: string; owe: string; onFair: () => void; onNot: () => void }> = ({ slip, word, by, tz, pic, owe, onFair, onNot }) => {
  const T = useUi(words), { f } = useI18n(), hour = useHour(); useEffect(() => { buzz([60, 50, 60, 50, 140]); }, []);
  return (
    <Over bg="#0b0b0c" label={T.caught} testid="caught" dark>
      <div className="word-caught">
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center w-full">
          <Big e={pic} className="w-[min(8.5rem,20vh)] aspect-square caught-pic" />
          <h2 className={`${BIG} mt-5 text-[clamp(3rem,15vw,7rem)] !leading-[.98] caught-word`}>{T.caught}</h2>
          <p className={`${BIG} mt-6 text-[clamp(1.45rem,6.4vw,2.4rem)]`}><Quote text={slip.quote} word={word} /></p>
          <p className="mt-5 text-[17px] leading-snug text-white/85 [text-wrap:balance]">{f(T.heard, { name: by, time: hour(slip.at, tz) })}<br />{owe}</p>
        </div>
        <div className="word-caught-do"><button type="button" onClick={onNot} className="deck-btn w-full bg-white/15 text-white hover:bg-white/25" data-testid="not">{T.not}</button><button type="button" onClick={onFair} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-100" data-testid="fair">{T.fair}</button></div>
      </div>
    </Over>
  );
};

/** One of the heap: the sentence it cost, and what can be done about it */
export const One: React.FC<{ slip: Slip; word: string; who: string; by: string; tz: string; pic: string; owes: string; bg: string; /** Whoever is looking said it, or wrote it down */ mine: boolean; heard: boolean; onPaid: () => void; onNot: () => void; onClose: () => void }> = ({ slip, word, who, by, tz, pic, owes, bg, mine, heard, onPaid, onNot, onClose }) => {
  const T = useUi(words), { f } = useI18n(), hour = useHour(), sep = useSep();
  return (
    <Over bg={bg} onClose={onClose} label={who} testid="one-slip">
      <div className="word-caught">
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center w-full">
          <Big e={pic} className="w-[min(8rem,20vh)] aspect-square" />
          <p className={`${BIG} mt-6 text-[clamp(1.9rem,8.6vw,3.6rem)]`}><Quote text={slip.quote} word={word} /></p>
          <p className="mt-5 text-[17px] leading-snug text-slate-800 [text-wrap:balance]">{who}{sep}{hour(slip.at, tz)}{by !== who ? <><br />{f(T.owes, { name: who, other: by })} {pic}</> : <><br />{owes}</>}</p>
        </div>
        <div className={`word-caught-do ${mine || heard ? '' : '!grid-cols-1'}`}>{(mine || heard) && <button type="button" onClick={onNot} className={WHITE} data-testid="strike">{mine ? T.not : T.undo}</button>}<button type="button" onClick={onPaid} className={DARK} data-testid="paid">{T.done} {pic}</button></div>
      </div>
    </Over>
  );
};
