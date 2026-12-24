// Turns Belluh's legal texts (src/data/Terms, src/data/PrivacyPolicy) into numbered sections, for the pages people read
// on the site and the sheet inside the app.

export type Block = { kind: 'p' | 'item'; text: string } | { kind: 'sub'; num: string; title: string } | { kind: 'table'; rows: string[] };
export type Section = { num: string; title: string; id: string; blocks: Block[] };

const ACRONYMS = new Set(['AI', 'U.S.', 'CCPA', 'CPRA', 'GDPR', 'EU', 'UK', 'COPPA', 'IP', 'SMS', 'API']);
/** "AI-GENERATED INSIGHTS AND DISCLAIMERS" becomes "AI-generated insights and disclaimers". */
function sentenceCase(s: string): string {
  const words = s.trim().split(/\s+/).map((w, i) => {
    const parts = w.split('-').map((p, j) => {
      const bare = p.replace(/[^A-Za-z.]/g, '');
      if (ACRONYMS.has(bare.toUpperCase())) return p.toUpperCase();
      const low = p.toLowerCase();
      return i === 0 && j === 0 ? low.charAt(0).toUpperCase() + low.slice(1) : low;
    });
    return parts.join('-');
  });
  return words.join(' ');
}

/** Turns the plain legal text into numbered sections, subsections, paragraphs, list lines and tables. Also used by the legal pages. */
export function parse(text: string): { effective: string | null; sections: Section[]; intro: Block[] } {
  const lines = text.split('\n').map(l => l.trim());
  let effective: string | null = null;
  const sections: Section[] = [];
  const intro: Block[] = [];
  let cur: Section | null = null;
  const push = (b: Block) => (cur ? cur.blocks : intro).push(b);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (i === 0 && /TERMS OF SERVICE|PRIVACY POLICY/i.test(line)) continue;
    const eff = /^(?:Effective Date|Last Updated):\s*(.+)$/i.exec(line);
    if (eff) { effective = eff[1]; continue; }
    const sec = /^(\d+)\.\s+([A-Z0-9'’&,\-\s/()]+)$/.exec(line);
    if (sec) {
      const title = sentenceCase(sec[2]);
      cur = { num: sec[1], title, id: `s-${sec[1]}`, blocks: [] };
      sections.push(cur);
      continue;
    }
    const sub = /^(\d+\.\d+)\s+(.+)$/.exec(line);
    if (sub && sub[2].length < 90) { push({ kind: 'sub', num: sub[1], title: sub[2] }); continue; }
    if (line.includes(': Collected (')) {
      const rows = [line];
      while (i + 1 < lines.length && lines[i + 1].includes(': Collected (')) rows.push(lines[++i]);
      push({ kind: 'table', rows });
      continue;
    }
    // Lines that end a clause ("...;" or "...; and") read as list lines
    if (/;(\s*(and|or))?$/.test(line) || (/^[A-Z]/.test(line) && line.length < 140 && /[.;:]$/.test(line) === false)) {
      push({ kind: 'item', text: line.replace(/^[•\-]\s*/, '') });
      continue;
    }
    push({ kind: 'p', text: line.replace(/^[•\-]\s*/, '') });
  }
  return { effective, sections, intro };
}
