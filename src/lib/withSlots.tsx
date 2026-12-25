import React from 'react';
/** A translated sentence with {slots} filled by links or styled text, so word order stays the language's own. */
export const withSlots = (s: string, slots: Record<string, React.ReactNode>) =>
  s.split(/(\{\w+\})/).map((part, i) => { const m = /^\{(\w+)\}$/.exec(part); return m && m[1] in slots ? <React.Fragment key={i}>{slots[m[1]]}</React.Fragment> : part; });
