// They said yes (docs/plot-twist.md): the ticket, telling each other, a mission for each that the other doesn't know about, and after the
// evening one question they both answer without seeing the other's answer. `side` 0 asked, 1 was asked.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/ask';
import twist from '../../i18n/ui/twist';
import deckUi from '../../i18n/ui/deck';
import Burst from '../Burst';
import Ticket from '../deck/Ticket';
import { Big } from '../../lib/emoji3d';
import { shareTicket, ticketImage } from '../../lib/ticketImage';
import { addressHere, webOrigin } from '../../lib/address';
import { buzz } from '../../lib/buzz';
import { asks, type Again } from '../../lib/ask/api';
import { holdDate } from '../../lib/ask/keep';
import { AFTER, askHash, calendarFile, dayKey, dayOf, EAT, evening, type Ask, type Picks } from '../../lib/ask/quiz';
import { keepDayOne } from '../../lib/dayOne';
import { setTwo } from '../../lib/two';
import { trackEvent } from '../../services/analytics';
import { useDateName, useEvening } from './Quiz';

const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', WHITE = 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50';
/** The same mission every time this one is opened, and never the same for the two of them */
const missionOf = (id: string, side: 0 | 1, n: number) => ([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) + side * 3) % n;

const Dated: React.FC<{ id: string; sealKey: string; owner?: string; ask: Ask; picks: Picks; side: 0 | 1; fresh?: boolean; again?: Again; onStart: () => void }> = ({ id, sealKey, owner, ask, picks, side, fresh, again, onStart }) => {
  const T = useUi(words), Q = useUi(twist), K = useUi(deckUi), { f, tag, lang, at } = useI18n(), E = useEvening(), nameOf = useDateName();
  const name = side ? ask.by : ask.to, me = side ? ask.to : ask.by, day = evening(ask, picks), title = nameOf(ask, picks), when = E.long(day, ask.hour), after = new Date(dayOf(day).setHours(ask.hour + 1, 30)).getTime() < Date.now();
  const [note, setNote] = useState<string | null>(null), [open, setOpen] = useState(false), [said, setSaid] = useState<Again>(again ?? null), [busy, setBusy] = useState(false), [rain, setRain] = useState(!!fresh || again === 'both'), timer = useRef(0);
  useEffect(() => { holdDate({ me, them: name, day }); return () => clearTimeout(timer.current); }, []);
  const say = (x: string) => { setNote(x); clearTimeout(timer.current); timer.current = window.setTimeout(() => setNote(null), 5000); };
  const link = `${webOrigin()}${at(side ? '/quiz' : '/crush')}${askHash(id, sealKey, side ? undefined : owner)}`;
  const tell = async () => {
    const text = f(T.tellText, { when }); trackEvent('ask_told');
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); say(f(T.copied, { name })); } catch { say(text); }
  };
  const calendar = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([calendarFile({ id, day, hour: ask.hour, title: `${title} (${me} & ${name})`, note: `${T.calNote}\n${link}` })], { type: 'text/calendar' })); a.download = 'date.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); trackEvent('ask_calendar');
  };
  const post = async () => {
    const probe = document.createElement('span'); probe.className = 'font-display'; document.body.appendChild(probe); const serif = getComputedStyle(probe).fontFamily; probe.remove(); trackEvent('ask_posted');
    const line = side ? T.postMe : T.postThem, r = await shareTicket(`${line} ${addressHere(at('/crush'))}`, () => ticketImage({ itsOn: line, when, title, admit: K.admit, two: K.two, no: null, icons: [EAT[ask.eat[picks.p[0] ?? 0]], AFTER[ask.after[picks.p[1] ?? 0]]], cjk: ['ja', 'zh', 'ko'].includes(lang), serif, foot: addressHere(at('/crush')) })); if (r === 'copied') say(T.pasted);
  };
  const start = () => { setTwo({ me, them: name }); if (after) keepDayOne(day); trackEvent('ask_to_belluh', { side }); onStart(); };
  const answer = async (yes: boolean) => { if (busy) return; setBusy(true); buzz(14); const r = await asks.again(id, yes, side ? undefined : owner); setBusy(false); if (!r.data) { say(T.broken); return; } setSaid(r.data.again); if (r.data.again === 'both') { setRain(true); buzz([30, 50, 30, 50, 120]); } };
  // Whoever answered first finds out when the other one does
  useEffect(() => {
    if (!after || said !== 'said') return; let off = false;
    const look = async () => { const r = side ? await asks.open(id) : await asks.look(id, owner!); if (!off && r.data?.again === 'both') { setSaid('both'); setRain(true); } }; const t = window.setInterval(() => { if (!document.hidden) void look(); }, 8000); return () => { off = true; clearInterval(t); };
  }, [after, said]);
  const soon = (() => { const d = Math.round((dayOf(day).getTime() - dayOf(dayKey(new Date())).getTime()) / 86_400_000); try { const s = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }).format(d, 'day'); return s.charAt(0).toLocaleUpperCase(tag) + s.slice(1); } catch { return ''; } })();
  const H = 'font-display text-slate-900 text-[clamp(2.7rem,13vw,4.4rem)] leading-[.98] [text-wrap:balance] [word-break:auto-phrase]', body = 'mt-3 text-[17px] md:text-[18.5px] leading-[1.42] text-slate-900 [text-wrap:balance]';
  const missions = T.missions, mission = missions[missionOf(id, side, missions.length)];

  return (
    <div className="absolute inset-0 overflow-y-auto text-center" data-testid="dated" data-again={said ?? undefined}>
      {rain && <Burst emoji={['💗', '🎉', '✨', EAT[ask.eat[picks.p[0] ?? 0]], '💖', '🥳']} onDone={() => setRain(false)} />}
      <div className="min-h-full w-full max-w-[28rem] mx-auto px-5 pt-[4.6rem] pb-[max(1.6rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
        {after ? (said === 'both' ? <><h1 className={H}>{T.both}</h1><p className={body}>{T.bothB}</p></> : said ? <><Big e="💌" className="w-36 h-36 mx-auto mb-3" /><h1 className={H}>{T.sealed}</h1><p className={body}>{f(T.sealedB, { name })}</p></>
          : <><h1 className={H}>{T.again}</h1><p className={body}>{T.againB}</p><div className="mt-7 grid grid-cols-2 gap-2.5"><button type="button" disabled={busy} onClick={() => void answer(false)} className={WHITE} data-testid="again-no">{T.notAgain}</button><button type="button" disabled={busy} onClick={() => void answer(true)} className={DARK} data-testid="again-yes">{T.yesAgain}</button></div></>)
          : <><h1 className={H}>{side ? T.itsOn : f(T.yes, { name })}</h1><p className={body}>{soon}</p></>}
        <div className="mt-7"><Ticket when={when} title={title} n={1} big icon={EAT[ask.eat[picks.p[0] ?? 0]]} /></div>
        {!after && <div className="mt-6 grid gap-2.5">
          {side === 1 && <button type="button" onClick={() => void tell()} className={DARK} data-testid="tell">{f(T.tell, { name })}</button>}
          <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={calendar} className={side ? WHITE : DARK} data-testid="calendar">{T.cal}</button><button type="button" onClick={() => void post()} className={WHITE} data-testid="post">{T.post}</button></div>
        </div>}
        <p className="min-h-[1.5rem] mt-3 text-[15px] font-semibold leading-snug text-slate-900" role="status">{note}</p>
        {!after && <button type="button" onClick={() => { setOpen(o => !o); buzz(10); }} aria-expanded={open} data-testid="mission" className="mt-2 w-full rounded-[1.9rem] bg-white/70 hover:bg-white/85 transition-colors p-5 min-h-[7.6rem] flex items-center gap-4 text-left">
          <Big e={open ? '🤫' : '💌'} className="w-[4.4rem] h-[4.4rem] shrink-0" />
          <span className="min-w-0"><span className="block font-display text-[1.45rem] leading-[1.1] text-slate-900 [text-wrap:balance]">{open ? mission : T.mission}</span><span className="block mt-1.5 text-[15px] leading-snug text-slate-800">{f(T.missionB, { name })}</span></span>
        </button>}
        <div className="mt-9"><p className="font-display text-[1.7rem] leading-tight text-slate-900">{after && said === 'both' ? '' : T.day0}</p>{!(after && said === 'both') && <p className="mt-1 text-[16px] leading-snug text-slate-900">{T.day0B}</p>}
          <button type="button" onClick={start} className={`mt-4 ${after ? DARK : WHITE}`} data-testid="open-ours">{T.keep}</button></div>
      </div>
    </div>
  );
};
export default Dated;
