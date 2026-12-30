// The standing date as a screen holds it: what the server said last, and the few things either of you can do about it.
// Home, the ticket's own page and the screen before a partner joins all draw from this (Today, DateNight, InviteFirst).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/dates';
import card from '../../i18n/ui/dateCard';
import { dates, duo, type Answer, type DateReply, type DateView, type Felt, type Hint } from '../../services/dates';
import { makeInviteLink } from '../../services/invites';
import { saidYes } from '../../lib/invite';
import { trackEvent } from '../../services/analytics';
import { offerWays } from '../../lib/passOn';
import { whenText } from '../../../supabase/functions/_shared/datewords';
import { useReturned } from '../../lib/useReturned';

export interface Dates {
  view: DateView | null;
  /** The server has answered at least once; with no view, it has no standing dates yet */
  known: boolean;
  busy: boolean;
  /** Bella is out looking for another evening */
  looking: boolean;
  note: string | null;
  pay: 'opening' | 'failed' | null;
  asked: 'making' | 'copied' | 'shared' | 'failed' | null;
  /** A sheet saved something, so this is how it is now */
  put: (v: DateView) => void;
  answer: (a: Answer, hint?: Hint | null) => Promise<DateReply | null>;
  felt: (id: string, f: Felt) => Promise<boolean>;
  evenings: (days: number[]) => void;
  booked: () => void;
  call: () => void;
  pause: (on: boolean) => void;
  checkout: (every: 'month' | 'year' | 'ever') => Promise<void>;
  /** Before they've joined, the evening is the invitation */
  askOut: () => Promise<void>;
}

export function useDates(me: string, o: { tick?: number; joined?: boolean; onView?: (v: DateView | null) => void } = {}): Dates {
  const T = useUi(words), C = useUi(card);
  const { f, tag, lang, country } = useI18n();
  const [view, setView] = useState<DateView | null>(() => dates.last(me));
  const [known, setKnown] = useState(view !== null);
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pay, setPay] = useState<Dates['pay']>(null);
  const [asked, setAsked] = useState<Dates['asked']>(null);
  const tell = useRef(o.onView); tell.current = o.onView;
  const calls = useRef(0);

  const show = useCallback((v: DateView | null) => { setView(v); tell.current?.(v); }, []);
  useEffect(() => {
    if (!me) return;
    let gone = false; const n = ++calls.current;
    dates.view(me).then(v => { if (gone || n !== calls.current) return; setKnown(true); if (v || !dates.last(me)) show(v); });
    return () => { gone = true; };
  }, [me, o.joined, o.tick, show]);

  /** One tap, sent. `now` is how it looks while the answer travels; if it doesn't arrive, it goes back. */
  const act = async (go: () => Promise<DateReply | null>, now?: DateView): Promise<DateReply | null> => {
    const was = view;
    calls.current++; setBusy(true); setNote(null);
    if (now) setView(now);
    const r = await go();
    setBusy(false); setLooking(false);
    if (!r?.dates) { setView(was); setNote(T.failed); return null; }
    show(r.dates);
    if (r.no_more) setNote(C.noMore); else if (r.said) setNote(r.said);
    return r;
  };
  const n = view?.night ?? null;
  const answer: Dates['answer'] = async (a, hint = null) => {
    if (!view || !n) return null;
    trackEvent('date_answer', { answer: a, hint });
    if (a === 'other') setLooking(true);
    const r = await act(() => dates.answer(me, n.id, a, hint), a === 'in' ? { ...view, night: { ...n, mine: true, status: n.partner ? 'on' : 'open' } } : undefined);
    if (r && (a === 'no' || r.dates?.night?.status === 'on')) window.dispatchEvent(new Event('belluh:refresh'));       // the calendar beside it changed too
    return r;
  };

  // They said "I'm in" on the invitation itself: once the two of you are connected, that was the answer
  const waiting = view && !view.solo && n?.status === 'open' && n.partner && !n.mine ? n.id : null;
  useEffect(() => { if (waiting && saidYes()) void answer('in'); }, [waiting]);
  // While Bella is on the phone with the restaurant, look again now and then
  const calling = n?.book?.state === 'calling';
  useEffect(() => { if (!calling) return; const t = setInterval(() => { dates.view(me).then(v => { if (v) show(v); }); }, 12_000); return () => clearInterval(t); }, [calling, me, show]);

  useReturned(() => setPay(null));

  return {
    view, known, busy, looking, note, pay, asked, answer,
    put: v => { calls.current++; setNote(null); show(v); },
    felt: async (id, felt) => { trackEvent('date_felt', { felt }); return !!(await act(() => dates.felt(me, id, felt))); },
    evenings: days => { trackEvent('date_evenings'); void act(() => dates.start(me, { evenings: days })); },
    booked: () => { if (n) { trackEvent('date_booked'); void act(() => dates.booked(me, n.id)); } },
    call: () => { if (n) { trackEvent('date_call'); void act(() => dates.call(me, n.id)); } },
    pause: on => { void act(() => dates.pause(me, on)); },
    checkout: async every => {
      setPay('opening'); trackEvent('duo_checkout', { every });
      const r = await duo.checkout(every);
      if (r?.url) { window.location.assign(r.url); return; }
      if (r?.error === 'keep') { setPay(null); window.dispatchEvent(new Event('belluh:keep')); return; }
      setPay(r?.already ? null : 'failed');
      if (r?.already) dates.view(me).then(v => { if (v) show(v); });
    },
    askOut: async () => {
      if (!n) return;
      setAsked('making'); trackEvent('date_asked_out');
      const url = await makeInviteLink(lang, country, true).catch(() => null);
      if (!url) { setAsked('failed'); return; }
      const text = f(T.shareText, { when: whenText(n.starts_at, n.tz, tag), title: n.title, url });
      let how: 'copied' | 'shared' | null = null;
      try { if (navigator.share) { await navigator.share({ text }); how = 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') { setAsked(null); return; } }
      if (!how) offerWays(text); if (!how) try { await navigator.clipboard.writeText(text); how = 'copied'; } catch { setAsked('failed'); return; }
      setAsked(how);
      if (!n.mine) void act(() => dates.answer(me, n.id, 'in'));
    },
  };
}
