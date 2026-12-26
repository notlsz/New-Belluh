// "6.4 seconds. Sam let go first." out into the world, as the picture or as the clip (docs/kiss.md)
import { useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import { ACTS, factsOf, type Kiss } from '../../lib/kiss/kiss';
import type { Tone } from '../../lib/kiss/print';
import { addressHere, webOrigin } from '../../lib/address';
import { faceOf } from '../../lib/word/hello';
import { trackEvent } from '../../services/analytics';
import { useSaid } from './said';

export function usePost(): { busy: boolean; note: string | null; go: (p: { kiss: Kiss; tones: readonly [Tone, Tone]; names: readonly [string, string] | null; day: string; over?: string; clip?: boolean }) => Promise<void> } {
  const T = useUi(words), S = useSaid(), { at, date, tag } = useI18n(), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null);
  return { busy, note, go: async p => {
    if (busy) return; setBusy(true); setNote(null); const { picture, film } = await import('../../lib/kiss/post'), fact = factsOf(p.kiss)[0], named = p.names && p.names.every(Boolean) ? p.names : null, when = date(new Date(`${p.day}T12:00:00`), { year: 'numeric', month: 'long', day: 'numeric' });
    const post = { kiss: p.kiss, tones: p.tones, secs: S.secs(p.kiss.ms), count: S.count, fact: fact ? S.fact(fact, p.names) : '', who: named ? `${named[0]} & ${named[1]}, ${when}` : when, over: p.over, yours: T.yours, foot: addressHere('/kiss'), serif: faceOf(), tag };
    const b = (p.clip && (await film(post))) || (await picture(post)), clip = b?.type === 'video/mp4', { post: out } = await import('../../lib/draw/print'); setBusy(false); if (!b) return;
    const how = await out(new File([b], clip ? 'belluh.mp4' : 'belluh.jpg', { type: b.type }), `${T.text[ACTS.indexOf(p.kiss.act)]} ${webOrigin()}${at('/kiss')}`); if (how) trackEvent('kiss_posted', { clip, act: p.kiss.act, s: Math.floor(p.kiss.ms / 1000) }); if (how === 'saved') setNote(T.saved);
  } };
}
