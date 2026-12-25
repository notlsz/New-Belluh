// The moment you're both in: two photographs meet, a ticket prints, and there's one thing left to do. Shown once for each
// evening, to whoever said yes last as they say it, and to the other the next time they open Belluh.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/deck';
import card from '../../i18n/ui/dateCard';
import datesUi from '../../i18n/ui/dates';
import Ticket from './Ticket';
import { Pair, artOf } from './faces';
import { Big } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { ticketImage } from '../../lib/ticketImage';
import { trackEvent } from '../../services/analytics';
import { whenText } from '../../../supabase/functions/_shared/datewords';
import type { NightView } from '../../../supabase/functions/_shared/dates';
import type { Face } from '../dates/DateCard';

const KEY = 'belluh_on_seen';
export const sawIt = (id: string): boolean => { try { return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]).includes(id); } catch { return true; } };
export const markSeen = (id: string) => { try { localStorage.setItem(KEY, JSON.stringify([id, ...(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]).filter(x => x !== id)].slice(0, 60))); } catch { /* storage off: once more, then */ } };

/** Sends the ticket as a picture where the phone can, and as words everywhere else. 'copied' means they still have to paste it. */
export async function shareTicket(text: string, picture: () => Promise<Blob | null>): Promise<'shared' | 'copied' | null> {
  const blob = await picture(), file = blob ? new File([blob], 'ticket.png', { type: 'image/png' }) : null;
  try {
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; }
    if (navigator.share) { await navigator.share({ text }); return 'shared'; }
  } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return null; }
}
export function useTicketShare() {
  const T = useUi(words);
  const { f, num, tag, lang } = useI18n();
  return (n: Pick<NightView, 'title' | 'starts_at' | 'tz' | 'stops' | 'theirs'>, no: number | null) => {
    trackEvent('ticket_shared');
    const when = whenText(n.starts_at, n.tz, tag), probe = document.createElement('span'); probe.className = 'font-display'; document.body.appendChild(probe); const serif = getComputedStyle(probe).fontFamily; probe.remove();
    return shareTicket(f(T.shareText, { when, title: n.title }), () => ticketImage({ itsOn: T.itsOn, when, title: n.title, admit: T.admit, two: T.two, no: no ? f(T.no, { n: num(no) }) : null, icons: artOf(n), cjk: ['ja', 'zh', 'ko'].includes(lang), serif }));
  };
}

const ItsOn: React.FC<{ night: NightView; no: number; me: Face; them: Face; name: string; onClose: () => void; onSee: () => void; onCall: () => void }> = ({ night: n, no, me, them, name, onClose, onSee, onCall }) => {
  const T = useUi(words), C = useUi(card), D = useUi(datesUi);
  const { f, tag } = useI18n();
  const [sent, setSent] = useState<string | null>(null);
  const share = useTicketShare(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    markSeen(n.id); trackEvent('its_on_seen');
    const t = setTimeout(() => buzz([18, 60, 34]), 430), was = document.body.style.overflow, before = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden'; box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { clearTimeout(t); window.removeEventListener('keydown', key); document.body.style.overflow = was; before?.focus?.(); };
  }, [n.id]);
  const size = [...T.itsOn].reduce((a, c) => a + (c > '\u2e80' ? 1.9 : 1), 0), b = n.book, table = b && b.state === 'none';
  return createPortal(
    <div data-app ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.itsOn} data-testid="its-on" className="fixed inset-0 z-[130] overflow-y-auto bg-[#f7a8d3] font-sans focus:outline-none animate-fade-in">
      <button type="button" onClick={onClose} aria-label={D.close} className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 w-12 h-12 flex items-center justify-center text-slate-900 z-10"><X size={24} /></button>
      <div className="min-h-full max-w-[27rem] mx-auto px-6 pt-[max(3.75rem,8dvh)] pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center">
        <h2 className="its-on font-display text-slate-900 text-center leading-[.95] !tracking-[-0.035em]" style={{ fontSize: `clamp(2.6rem, min(${(172 / size).toFixed(1)}vw, 13dvh), 7rem)` }}>{T.itsOn}</h2>
        <span className="relative block mt-[clamp(1.25rem,4.5dvh,2.5rem)]">
          <Pair faces={[me, them]} size={150} moving />
          <span className="belluh-pop absolute left-1/2 -bottom-7 -ml-12 z-10 [animation-delay:.45s]"><Big e="💞" size={96} /></span>
        </span>
        <div className="mt-[clamp(2.25rem,6dvh,3.25rem)] w-full ticket-print [animation-delay:.6s]"><Ticket when={whenText(n.starts_at, n.tz, tag)} title={n.title} n={no} big /></div>
        <div className="mt-auto pt-7 w-full grid gap-1">
          {table && b.call ? <button type="button" onClick={onCall} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{C.bookBella}</button>
            : table && b.url ? <a href={b.url} target="_blank" rel="noreferrer" onClick={() => trackEvent('date_book_opened')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{C.book}</a>
            : <button type="button" onClick={onSee} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{T.seeIt}</button>}
          <button type="button" onClick={async () => { const r = await share(n, no); setSent(r === 'copied' ? D.copied : null); }} className="h-12 text-[16px] font-semibold text-slate-900">{f(T.sendTicket, { name })}</button>
          {sent && <p role="status" className="text-center text-[14px] text-slate-800">{sent}</p>}
        </div>
      </div>
    </div>, document.body);
};

export default ItsOn;
