// Words whose lines never end inside a Japanese or Chinese word, in any browser (src/lib/phrases.ts). Only for what's drawn in
// the browser: a page written ahead is cut by the server's dictionary, and the two must match.
import React from 'react';
import { phrases } from '../lib/phrases';

const Phrased: React.FC<{ text: string; /** Names in it, which no dictionary knows */ whole?: string[] }> = ({ text, whole }) => <>{/[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? phrases(text, whole).map((x, i) => <React.Fragment key={i}>{x.trim() && <span className="inline-block max-w-full">{x.trim()}</span>}{/\s$/.test(x) ? ' ' : ''}</React.Fragment>) : text}</>;
export default Phrased;
