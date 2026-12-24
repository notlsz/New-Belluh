// The part of the stylesheet a finished page needs to look right, to put inside its HTML (scripts/prerender.mjs). The
// whole stylesheet covers every screen of Belluh and used to hold the first drawing back until it arrived; with these
// rules in the page it follows at its own pace. A rule stays when the page has every class its selector names. Rules for
// pointing, pressing and focusing are left to the full stylesheet, which is there before anyone can do either.
import postcss from 'postcss';

const NAME = /\.((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[\w-]|[^\x00-\x7F])+)/g;
const plain = s => s.replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, '$1');
const LATER = /:(hover|focus|focus-visible|focus-within|active|disabled|checked)\b/;
const ranges = v => v.split(',').map(r => { const m = /U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(r); if (!m) return [0, 0x10ffff]; return m[1].includes('?') ? [parseInt(m[1].replace(/\?/g, '0'), 16), parseInt(m[1].replace(/\?/g, 'F'), 16)] : [parseInt(m[1], 16), parseInt(m[2] ?? m[1], 16)]; });

/** Reads a stylesheet once; the result gives any page its part */
export function stylesheet(css) {
  const root = postcss.parse(css);
  // Each selector's classes, worked out once. What :not() excludes isn't something the page must have.
  const wants = new Map();
  root.walkRules(r => {
    if (r.parent.type === 'atrule' && /keyframes$/.test(r.parent.name)) return;
    wants.set(r, r.selectors.map(s => ({ s, later: LATER.test(s), names: [...s.replace(/:not\([^)]*\)/g, '').matchAll(NAME)].map(m => plain(m[1])) })));
  });
  return html => {
    const has = new Set([...html.matchAll(/\sclass="([^"]*)"/g)].flatMap(m => m[1].replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').split(/\s+/)));
    const text = new Set([...html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, ' ')].map(c => c.codePointAt(0)));
    const used = new Set([...html.matchAll(/animation:\s*([\w-]+)/g)].map(m => m[1])), out = [];
    const keep = node => {
      if (node.type === 'rule') {
        const left = wants.get(node).filter(x => !x.later && x.names.every(n => has.has(n)));
        if (!left.length) return null;
        node.walkDecls(/^animation(-name)?$/, d => d.value.split(/[\s,]+/).forEach(w => used.add(w)));
        const c = node.clone(); c.selectors = left.map(x => x.s); return c;
      }
      if (node.type !== 'atrule') return null;
      if (node.name === 'font-face') {
        const range = node.nodes.find(d => d.prop === 'unicode-range')?.value;
        return !range || ranges(range).some(([a, b]) => [...text].some(c => c >= a && c <= b)) ? node.clone() : null;
      }
      if (/keyframes$/.test(node.name)) return node; // decided at the end, once it's known which are used
      if (!node.nodes) return node.clone();
      const inside = node.nodes.map(keep).filter(Boolean);
      return inside.length ? node.clone({ nodes: inside }) : null;
    };
    for (const n of root.nodes) { const k = keep(n); if (k) out.push(k); }
    return out.filter(n => !(n.type === 'atrule' && /keyframes$/.test(n.name)) || used.has(n.params)).map(n => n.toString()).join('');
  };
}
