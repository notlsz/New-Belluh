// A headline of two short sentences, each on a line of its own: "Tinder finds love." over "Belluh keeps it."
import React from 'react';

export const sentences = (s: string): string[] => s.split(/(?<=[.!?。！？])\s*/).filter(Boolean);
/** A sentence that doesn't fit on one line breaks after its comma, not wherever it runs out */
const clauses = (s: string): string[] => s.split(/(?<=[,，、])\s*/).filter(Boolean);
const Lines: React.FC<{ text: string; whole?: boolean }> = ({ text, whole }) => <>{sentences(text).map((x, i) => <span key={i} className="block">{whole ? clauses(x).map((c, k) => <span key={k} className="inline-block">{c}{/[,]$/.test(c) ? '\u00a0' : ''}</span>) : x}{' '}</span>)}</>;
export default Lines;
