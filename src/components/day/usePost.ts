// Out with a picture: through the phone's own share sheet, or saved, with a line about what happened (src/lib/word/print.ts, post)
import { useState } from 'react';
import { post } from '../../lib/word/print';
import { addressHere } from '../../lib/address';
import { trackEvent } from '../../services/analytics';
import { isRtl } from '../../i18n';
import type { Say } from './useSay';

export function usePost(say: Say) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), { W, own, at } = say;
  const look = () => ({ serif: getComputedStyle(document.querySelector('.day .font-display') ?? document.body).fontFamily, rtl: isRtl(own), foot: addressHere(at('/day')) });
  const go = async (what: string, text: string, draw: (k: { serif: string; rtl: boolean; foot: string }) => Promise<Blob | null>) => {
    if (busy) return; setBusy(true); setNote(null); const b = await draw(look()); setBusy(false); if (!b) { setNote(W.trouble); return; }
    const r = await post(new File([b], `belluh-${what}.jpg`, { type: 'image/jpeg' }), text); trackEvent('day_posted', { what, how: r ?? 'closed' }); setNote(r === 'saved' ? W.saved : null);
  };
  return { busy, note, go, label: busy ? W.posting : W.post };
}
