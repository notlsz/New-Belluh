// "13.4 seconds. Dan let go first." out into the world: as a clip that's heard, as the picture, or as a link that plays it (docs/kiss.md, docs/kiss-song.md)
import { useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import farWords from '../../i18n/ui/far';
import { ACTS, factsOf, write, type Kiss } from '../../lib/kiss/kiss';
import type { Tone } from '../../lib/kiss/print';
import { kissLink } from '../../lib/kiss/link';
import { passOn } from '../../lib/passOn';
import { addressHere, webOrigin } from '../../lib/address';
import { faceOf } from '../../lib/word/hello';
import { trackEvent } from '../../services/analytics';
import { useSaid } from './said';
import type { Played } from './Stage';

/** 'clip': seen and heard, where a phone can make one. 'pic': the picture. 'link': whoever opens it hears it. */
export type As = 'clip' | 'pic' | 'link';
export interface Out { kiss: Kiss; played: Played; tones: readonly [Tone, Tone]; names: readonly [string, string] | null; day: string; over?: string }
export interface Posting { busy: As | null; /** What the button for the clip says now */ label: string; note: string | null; go: (p: Out, as?: As) => Promise<void> }
export function usePost(): Posting {
  const T = useUi(words), F = useUi(farWords), S = useSaid(), { at, date, tag } = useI18n(), [busy, setBusy] = useState<As | null>(null), [note, setNote] = useState<string | null>(null), [far, setFar] = useState(0), made = useRef<{ of: string; file: File } | null>(null), [ready, setReady] = useState('');
  const label = busy === 'clip' ? `${T.posting}${far ? ` ${far}%` : ''}` : note ?? (ready ? T.ready : T.post);
  return { busy, note, label, go: async (p, as = 'clip') => {
    if (busy) return; setBusy(as); setNote(null); const say = p.kiss.far === undefined ? T.text[ACTS.indexOf(p.kiss.act)] : F.page.post, line = write(p.kiss), named = p.names && p.names.every(Boolean) ? p.names : null, url = kissLink(webOrigin(), at('/kiss'), { line, tune: p.played.tune, from: p.played.from, names: named }), of = [line, p.played.from, p.played.tune.seed, p.over, ...(p.names ?? [])].join('|');
    if (as === 'link') { const r = await passOn(say, url); setBusy(null); if (r) trackEvent('kiss_sent', { how: r === 'shared' || r === 'copied' ? r : 'shown', act: p.kiss.act }); if (r === 'copied') setNote(T.copied); return; }
    let file = as === 'clip' && made.current?.of === of ? made.current.file : null; const slow = !file && as === 'clip';
    if (!file) {
      const { picture, film } = await import('../../lib/kiss/post'), fact = factsOf(p.kiss)[0], when = date(new Date(`${p.day}T12:00:00`), { year: 'numeric', month: 'long', day: 'numeric' });
      const post = { kiss: p.kiss, tones: p.tones, secs: S.secs(p.kiss.ms), count: S.count, fact: fact ? S.fact(fact, p.names) : '', who: named ? `${named[0]} & ${named[1]}, ${when}` : when, over: p.over, yours: T.yours, foot: addressHere('/kiss'), serif: faceOf(), tag, song: p.played };
      const b = (as === 'clip' && (await film(post, x => setFar(Math.round(x * 100))))) || (await picture(post)); setFar(0); if (!b) { setBusy(null); return; } file = new File([b], b.type === 'video/mp4' ? 'belluh.mp4' : 'belluh.jpg', { type: b.type }); if (as === 'clip') { made.current = { of, file }; setReady(of); }
      // A phone only opens its share sheet right after a tap, and that one's too long ago: the next one does it at once
      const nav = navigator as any; if (slow && nav.userActivation && !nav.userActivation.isActive && nav.canShare?.({ files: [file] })) { setBusy(null); return; }
    }
    const clip = file.type === 'video/mp4', { post: out } = await import('../../lib/draw/print'), how = await out(file, `${say} ${url}`); setBusy(null); if (how) { trackEvent('kiss_posted', { clip, act: p.kiss.act, s: Math.floor(p.kiss.ms / 1000) }); setReady(''); } if (how === 'saved') setNote(T.saved);
  } };
}
