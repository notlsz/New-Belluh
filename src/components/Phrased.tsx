// Words whose lines never end inside a Japanese or Chinese word, in any browser (src/lib/phrases.ts). Only for what's drawn in
// the browser: a page written ahead is cut by the server's dictionary, and the two must match.
import React from 'react';
import { phrases } from '../lib/phrases';

const Phrased: React.FC<{ text: string }> = ({ text }) => <>{/[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? phrases(text).map((x, i) => <span key={i} className="inline-block max-w-full">{x}</span>) : text}</>;
export default Phrased;
