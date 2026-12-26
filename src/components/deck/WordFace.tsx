// The first card of the day (docs/dont-say-it.md): black, with one sentence on it. And afterwards, at the top of Home until midnight, the word itself.
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import { ems } from '../../lib/ems';

const WordFace: React.FC<{ title: string; body: string; label?: string }> = ({ title, body, label }) => <div className="deck-face word-face" data-testid="word-face">{label && <p className="word-face-label">{label}</p>}<div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center"><p className="word-face-title font-display"><Phrased text={title} /></p><p className="word-face-body">{body}</p></div></div>;
export default WordFace;

export const WordBar: React.FC<{ word: string | null; /** Said since this morning: mine and theirs */ n: [number, number] | null; onOpen: () => void; className?: string }> = ({ word, n, onOpen, className = '' }) => {
  const T = useUi(words), { num } = useI18n();
  return <button type="button" onClick={onOpen} className={`word-bar-home ${className}`} data-testid="word-bar" data-word={word ?? ''} style={{ ['--ems' as any]: ems(word ?? '').toFixed(2) }} aria-label={word ? `${T.until}: ${word}` : T.show}><span className={word ? 'font-display' : 'is-shut'}>{word ?? T.now}</span>{word && n && n[0] + n[1] > 0 && <b>{num(n[0])} : {num(n[1])}</b>}</button>;
};
