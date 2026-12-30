// The number on a lock screen, going up by itself every morning (docs/day.md): the phone's own automation asks belluh-wall for the picture. On a new iPhone one sentence does it, on an
// older one it's three steps, and anybody can save today's. Nothing's asked for until they've set it up.
import React, { useMemo, useState } from 'react';
import Title from '../front/Title';
import { ems } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { passOn } from '../../lib/passOn';
import { webOrigin } from '../../lib/address';
import { supabaseUrl } from '../../lib/supabaseUrl';
import { ownLink } from '../../lib/day/link';
import { bigToday } from '../../lib/day/count';
import { dayNumber, localDate, TONES, type Tone } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';
import type { usePost } from './usePost';

const COLORS: Tone[] = ['sky', 'rose', 'butter', 'mint', 'lilac', 'peach'];
/** Where a shortcut can be asked for in a sentence (iOS 27): the languages Apple's own help lists */
const SAID = new Set('en da nl fr de it nb no pt es sv tr vi zh ja ko'.split(' '));
/** The address a phone asks for its picture, with the size of its own screen */
export function wallUrl(o: { d: string; tag: string; bg: string; tz?: string; w?: number; h?: number }): string {
  const k = window.devicePixelRatio || 1, side = [window.screen.width, window.screen.height].sort((a, b) => a - b), phone = side[0] < 500; let tz = o.tz; try { tz ??= Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* the day there is then the day in Greenwich */ }
  return `${supabaseUrl}/functions/v1/belluh-wall?${new URLSearchParams({ d: o.d.replace(/-/g, ''), z: tz || 'UTC', l: o.tag, c: o.bg.replace('#', ''), w: String(o.w ?? Math.round(phone ? side[0] * k : 1290)), h: String(o.h ?? Math.round(phone ? side[1] * k : 2796)) })}`;
}
const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent), iPhone = () => /iPhone|iPod/.test(ua()), phone = () => iPhone() || /Android/.test(ua());

/** The time the way a lock screen has it: hours and minutes, and nothing about the morning */
const clock = (d: Date, tag: string) => { try { return new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit' }).formatToParts(d).filter((x, i, l) => ['hour', 'minute'].includes(x.type) || (x.type === 'literal' && l[i - 1]?.type === 'hour' && l[i + 1]?.type === 'minute')).map(x => x.value).join(''); } catch { return '9:41'; } };

const Lock: React.FC<{ say: Say; M: DayMoreWords; d: string; tone: Tone; onTone: (t: Tone) => void; post: ReturnType<typeof usePost>; onBack: () => void }> = ({ say, M, d, tone, onTone, post, onBack }) => {
  const { W, f, tag, own, lang, at, date } = say, [old, setOld] = useState(() => !SAID.has((own ?? lang).split('-')[0]) || Number(/Version\/(\d+)/.exec(ua())?.[1] ?? 99) < 27), [note, setNote] = useState<string | null>(null), n = dayNumber(localDate(d)) ?? 1, said = say.day(n), now = new Date(), url = useMemo(() => wallUrl({ d, tag, bg: TONES[tone].bg }), [d, tag, tone]), dark = !!bigToday(localDate(d)!), c = TONES[tone];
  const copy = async (text: string, what: string) => { trackEvent('day_lock', { what }); try { await navigator.clipboard.writeText(text); setNote(M.lockCopied); } catch { setNote(text); } };
  const today = () => { trackEvent('day_lock', { what: 'today' }); void post.go(`lock-${n}`, '', async k => (await import('../../lib/day/print')).wallPicture({ ...k, day: said, bg: c.bg, ink: '#0f172a', dark })); };
  const too = async () => { const how = await passOn(M.lockText, ownLink(webOrigin(), at('/day'), d, true)); trackEvent('day_lock', { what: 'sent' }); setNote(how === 'copied' ? W.copiedAll : how === 'shared' || how === null ? null : how); };
  return <div className="day-in is-lock">
    <div className="day-top"><Title>{M.lock}</Title><p className="day-sub">{M.lockB}</p></div>
    <div className="day-mid"><button type="button" className="day-phone" onClick={() => { buzz(10); onTone(COLORS[(COLORS.indexOf(tone) + 1) % COLORS.length]); }} aria-label={M.lockTap} data-testid="lock-phone" data-tone={tone}>
      <span className="day-phone-in" style={dark ? { background: '#0f172a', color: c.bg } : { background: c.bg }}><span className="day-phone-date">{date(now, { weekday: 'long', month: 'long', day: 'numeric' })}</span><span className="day-phone-time">{clock(now, tag)}</span><span className="day-phone-n font-display" style={{ ['--ems' as any]: ems(said).toFixed(2) }}>{said}</span><span className="day-phone-foot font-display">Belluh</span></span></button><p className="day-phone-tap">{M.lockTap}</p></div>
    <div className="day-low">
      {(note || post.note) && <p className="day-note" role="status" data-testid="lock-note">{note || post.note}</p>}
      {iPhone() ? (old ? <ol className="day-steps">{M.lockSteps.map((s, i) => <li key={i}><b className="font-display">{say.num(i + 1)}</b><span>{s}</span></li>)}</ol>
        : <p className="day-safe">{M.lockNew}</p>) : <p className="day-safe">{phone() ? '' : M.lockPhone}</p>}
      {iPhone() ? <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={() => void copy(old ? url : f(M.lockSay, { url }), old ? 'address' : 'sentence')} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="lock-copy">{M.lockCopy}</button><a href="shortcuts://" className="deck-btn bg-white text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center" data-testid="lock-open">{M.lockOpen}</a></div>
        : phone() ? <button type="button" disabled={post.busy} onClick={today} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="lock-today">{M.lockToday}</button>
        : <button type="button" onClick={() => void too()} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="lock-too">{M.lockToo}</button>}
      <div className="day-links">{iPhone() && !old && <button type="button" onClick={() => { setNote(null); setOld(true); }} className="word-link" data-testid="lock-old">{M.lockOld}</button>}{(iPhone() || !phone()) && <button type="button" disabled={post.busy} onClick={today} className="word-link" data-testid="lock-today">{M.lockToday}</button>}{phone() && <button type="button" onClick={() => void too()} className="word-link" data-testid="lock-too">{M.lockToo}</button>}<button type="button" onClick={onBack} className="word-link">{said}</button></div>
      {iPhone() && <p className="day-safe">{M.lockSafe}</p>}
    </div></div>;
};
export default Lock;
