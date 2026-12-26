// A section's title on the front page: as large as its longest word allows in the space it has, in every language, and
// broken between words or phrases, never inside one (.front-title in src/styles.css).
import React from 'react';
import { ems } from '../../lib/ems';

const CJK = /[\u3040-\u30ff\u4e00-\u9fff]/, THAI = /[\u0e00-\u0e7f]/;
/** Japanese and Chinese have no spaces to break at: a line ends where the sentence breathes, so each clause stays whole
 *  as long as it isn't longer than a line can be */
const LINE = 11.5;
const clauses = (s: string) => s.split(/(?<=[、。，！？])(?![」』）”’])/).filter(Boolean);
const widest = (s: string) => (CJK.test(s)
  ? Math.max(8, ...clauses(s).map(ems).filter(n => n <= LINE), ...(s.match(/[\u30a1-\u30fa\u30fc]+[。、」]?|[^\s\u2e80-\u9fff\uff00-\uffef]+/g) ?? []).map(ems))
  // Thai breaks between words too, though it doesn't show where one ends: none of what's said here has one longer than this
  : THAI.test(s) ? 6.4 : Math.max(5.6, ...s.split(/\s+/).map(ems)));
const Line: React.FC<{ text: string }> = ({ text }) => (CJK.test(text) && clauses(text).length > 1 ? <>{clauses(text).map(c => <span key={c} className={ems(c) <= LINE ? 'inline-block' : ''}>{c}</span>)}</> : <>{text}</>);

const Title: React.FC<{ children: string | string[]; className?: string; /** The page's own title, not a section's */ first?: boolean }> = ({ children, className = '', first }) => {
  const H = first ? 'h1' : 'h2', lines = Array.isArray(children) ? children : [children];
  return <div className={`front-title-box ${className}`}><H className="front-title font-display" style={{ ['--word' as any]: (Math.max(...lines.map(widest)) * 1.03).toFixed(2) }}>{lines.length === 1 ? <Line text={lines[0]} /> : lines.map(x => <span key={x} className="block"><Line text={x} /></span>)}</H></div>;
};

/** What stands under a title, everywhere on the page */
export const Lead: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => <p className={`text-[18px] md:text-[1.3rem] leading-[1.5] [text-wrap:pretty] ${className}`}>{children}</p>;

export default Title;
