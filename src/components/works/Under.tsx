// What stands under something Bella said when she's done more than talk (docs/belluh-agent.md): the pages of theirs she found, a day she laid out,
// cards for the two of them, a place in Belluh, where she read something, and Undo.
import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import '../../lib/emojiMore';
import works from '../../i18n/ui/works';
import card from '../../i18n/ui/dateCard';
import { belluhAgent, type AgentMessage, type DayCard as Day } from '../../services/belluhAgent';
import { cardsLeft, settle, type Settle } from '../../services/settle';
import { isPlace, openPlace, opensByItself } from '../../lib/open';
import { TONES, type Tone } from '../../lib/deck';
import { Emoji } from '../../lib/emoji3d';
import { trackEvent } from '../../services/analytics';

export const CARD = 'rounded-[1.7rem] bg-white', MAIN = 'min-h-[3rem] px-5 rounded-full bg-slate-900 text-white text-[16px] font-semibold hover:bg-black disabled:opacity-60 inline-flex items-center justify-center gap-2', SOFT = 'min-h-[3rem] px-5 rounded-full bg-white text-slate-900 text-[16px] font-semibold hover:bg-slate-50 disabled:opacity-60 inline-flex items-center justify-center gap-2';
const PAGE_TONES: Tone[] = ['butter', 'rose', 'mint', 'peach'];
/** `by`: in the thread both of them read, whose page it is, so each reads "you" on their own */
interface PageCard { day: string; who: 'me' | 'them' | 'both'; line: string; kind: string; photo?: boolean; by?: string | null }
const atNoon = (day: string) => new Date(`${day}T12:00:00`);

/** A day, part by part: the time, what it is, and the few words that make it theirs. A place she really found opens on the map. */
export const DayParts: React.FC<{ parts: Day['parts']; day: string }> = ({ parts, day }) => {
  const { d, date, tag, f } = useI18n(), C = useUi(card), clock = (at: string) => { const x = new Date(`2026-01-01T${at}:00`); try { return x.toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' }); } catch { return at; } }, many = parts.some(p => p.day !== day);
  return (
    <ol className="space-y-4" data-testid="day-parts">
      {parts.map((p, i) => (
        <li key={i}>
          {many && (i === 0 || parts[i - 1].day !== p.day) && <p className="mb-3 mt-1 font-display text-[1.3rem] leading-tight text-slate-900">{date(atNoon(p.day), { weekday: 'long', month: 'long', day: 'numeric' })}</p>}
          {!!p.walk && <p className="-mt-1 mb-3 pl-11 text-[14.5px] text-slate-500">{f(C.walk, { n: String(p.walk) })}</p>}
          <div className="flex items-start gap-3">
            <span className="w-8 shrink-0 pt-0.5" aria-hidden="true"><Emoji e={p.emoji} size={30} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold text-slate-600 tabular-nums">{clock(p.at)}</p>
              <p className="text-[17px] font-semibold leading-[1.25] text-slate-900 [text-wrap:pretty]">{p.what}</p>
              {p.why && <p className="mt-0.5 text-[15.5px] leading-[1.4] text-slate-700 [text-wrap:pretty]">{p.why}</p>}
            </div>
            {p.map && p.map.startsWith('https://') && <a href={p.map} target="_blank" rel="noopener noreferrer" aria-label={`${d.app.acts.map}: ${p.place ?? p.what}`} className="shrink-0 w-11 h-11 -mr-2 flex items-center justify-center text-slate-900 hover:opacity-60"><MapPin size={22} /></a>}
          </div>
        </li>
      ))}
    </ol>
  );
};

/** Where a question to the two of them stands, as it is right now */
const SettleCard: React.FC<{ id: string; name: string | null }> = ({ id, name }) => {
  const T = useUi(works).settle, { f } = useI18n(), [s, setS] = useState<Settle | null | undefined>(undefined), who = name || T.other;
  useEffect(() => { let off = false; const load = () => { void settle.one(id).then(n => { if (!off) setS(n); }); }; load(); window.addEventListener('belluh:refresh', load); window.addEventListener('focus', load); return () => { off = true; window.removeEventListener('belluh:refresh', load); window.removeEventListener('focus', load); }; }, [id]);
  if (!s || s.status === 'closed') return null;
  const mine = s.status === 'open' && (cardsLeft(s).length > 0 || (s.phone && cardsLeft(s, true).length > 0)), won = s.status === 'settled' ? s.both.map(i => s.options[i]).filter(Boolean) : [];
  return (
    <button type="button" onClick={() => { trackEvent('settle_opened', { from: 'thread' }); window.dispatchEvent(new CustomEvent('belluh:settle', { detail: id })); }} className={`mt-3 w-full max-w-md p-5 text-left ${CARD}`} data-testid="settle-card" data-status={s.status}>
      <span className="flex items-center" aria-hidden="true">{(won.length ? won : s.options).slice(0, 6).map((o, i) => <span key={i} className="-mr-1.5"><Emoji e={o.emoji} size={36} /></span>)}</span>
      <span className="mt-3 block font-display text-[1.65rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{won.length ? won.map(o => o.title).join(', ') : s.question}</span>
      <span className="mt-1.5 block text-[15.5px] leading-snug text-slate-700">{won.length ? (won.length === 1 ? T.both : T.these) : s.status === 'none' ? T.none : mine ? `${s.one ? T.rule : T.ruleAll}${s.mine_asked && !s.sent && !s.phone ? ` ${f(T.goes, { name: who })}` : ''}` : f(T.waitT, { name: who })}</span>
      {mine && <span className={`mt-4 w-full ${MAIN}`}>{T.start}</span>}
    </button>
  );
};

const Under: React.FC<{ msg: AgentMessage; partnerName: string | null; /** In the thread the two of them share */ me?: string | null; /** She has only just said it: what she opens, opens */ fresh?: boolean; onAdded?: (added: AgentMessage[], updated: AgentMessage) => void; onNote?: (text: string) => void }> = ({ msg, partnerName, me, fresh, onAdded, onNote }) => {
  const W = useUi(works), { f, date } = useI18n(), m = msg.meta ?? {}, who = partnerName;
  const pages: PageCard[] = Array.isArray(m.pages) ? m.pages.filter((p: any) => typeof p?.line === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p?.day)).map((p: PageCard) => (me && p.by !== undefined ? { ...p, who: p.by === null ? 'both' : p.by === me ? 'me' : 'them' } : p)) : [];
  const sources: { label: string; url: string }[] = Array.isArray(m.sources) ? m.sources.filter((s: any) => typeof s?.label === 'string' && /^https:\/\//.test(s?.url ?? '')) : [];
  const day: Day | null = m.day && Array.isArray(m.day.parts) ? m.day : null, to = isPlace(m.go?.to) ? m.go.to : null;
  const undos: { id: string; action: string }[] = Array.isArray(m.undo) && Date.now() - Date.parse(msg.created_at) < 86_400_000 ? m.undo.filter((u: any) => typeof u?.id === 'string') : [];
  const [undone, setUndone] = useState<'no' | 'busy' | 'yes'>('no'), [asked, setAsked] = useState<boolean>(!!m.asked), [busy, setBusy] = useState(false);
  // It opens as she says so, once
  useEffect(() => { if (!fresh || !to || !opensByItself(to)) return; const t = setTimeout(() => { trackEvent('bella_opened', { to }); openPlace(to); }, 1300); return () => clearTimeout(t); }, []);
  const undo = async () => {
    setUndone('busy'); trackEvent('bella_undone', { action: undos[undos.length - 1]?.action });
    // Everything this answer did, the last thing first
    let ok = false, color: string | undefined; for (const u of [...undos].reverse()) { const r = await belluhAgent.undo(u.id); if (r?.ok) { ok = true; color = r.go?.color ?? color; } }
    if (color) window.dispatchEvent(new CustomEvent('belluh:wear', { detail: color }));
    setUndone(ok ? 'yes' : 'no'); if (!ok) onNote?.(W.tooLate);
  };
  const ask = async () => { setBusy(true); trackEvent('day_asked', { parts: day?.parts.length }); const r = await belluhAgent.proposeDay(msg.id); setBusy(false); if (!r) { onNote?.(W.day.over); return; } setAsked(true); onAdded?.(r.messages, { ...msg, meta: { ...m, asked: true } }); };
  return (
    <>
      {pages.length > 0 && (
        <div className="mt-3 w-[calc(100vw-3.9rem)] pr-4 md:w-full md:pr-0 flex gap-2.5 overflow-x-auto no-scrollbar" data-testid="found-pages">
          {pages.map((p, i) => (
            <figure key={i} className="shrink-0 w-[270px] rounded-[1.7rem] p-5 flex flex-col" style={{ background: TONES[PAGE_TONES[i % PAGE_TONES.length]].bg }}>
              <blockquote className="font-display text-[1.28rem] leading-[1.2] text-slate-900 line-clamp-5 [text-wrap:pretty]">{p.line}</blockquote>
              <figcaption className="mt-auto pt-3.5 text-[14.5px] font-semibold text-slate-700">{p.who === 'me' ? W.you : p.who === 'them' ? who ?? '' : W.both}<span className="block font-medium">{date(atNoon(p.day), { year: 'numeric', month: 'long', day: 'numeric' })}</span></figcaption>
            </figure>
          ))}
        </div>
      )}
      {day && (
        <div className={`mt-3 max-w-md p-5 md:p-6 ${CARD}`} data-testid="day-card">
          <p className="text-[15px] font-semibold text-slate-600">{date(atNoon(day.day), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h3 className="mt-0.5 mb-5 font-display text-[2rem] leading-[1.04] text-slate-900 [text-wrap:balance]">{day.title}</h3>
          <DayParts parts={day.parts} day={day.day} />
          {who && <button type="button" disabled={asked || busy} onClick={() => void ask()} className={`mt-6 w-full ${MAIN}`} data-testid="day-ask">{asked ? f(W.day.sent, { name: who }) : f(W.day.ask, { name: who })}</button>}
        </div>
      )}
      {typeof m.settle === 'string' && <SettleCard id={m.settle} name={who} />}
      {m.kind === 'settled' && typeof m.settle_id === 'string' && <SettleCard id={m.settle_id} name={who} />}
      {to && !(fresh && opensByItself(to)) && <button type="button" onClick={() => openPlace(to)} className={`mt-3 ${SOFT}`} data-testid="go-there">{W.open}</button>}
      {(sources.length > 0 || undos.length > 0) && (
        <div className="mt-2 px-1 flex flex-wrap items-center gap-x-4 text-[14.5px] leading-snug text-slate-700">
          {undos.length > 0 && <button type="button" disabled={undone !== 'no'} onClick={() => void undo()} className="min-h-[2.75rem] font-semibold text-slate-900 underline underline-offset-4 disabled:no-underline disabled:text-slate-700" data-testid="undo">{undone === 'yes' ? W.undone : W.undo}</button>}
          {sources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="min-h-[2.75rem] inline-flex items-center hover:text-slate-900 underline-offset-4 hover:underline">{s.label}</a>)}
        </div>
      )}
    </>
  );
};
export default Under;
