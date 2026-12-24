// A headline of two short sentences, each on a line of its own: "Tinder finds love." over "Belluh keeps it."
import React from 'react';

export const sentences = (s: string): string[] => s.split(/(?<=[.!?。！？])\s*/).filter(Boolean);
const Lines: React.FC<{ text: string }> = ({ text }) => <>{sentences(text).map((x, i) => <span key={i} className="block">{x}{' '}</span>)}</>;
export default Lines;
