// Their day, opened from the number on Home (docs/day.md): what they've outlasted, the days ahead with everything that can be on one, and who's coming on the last. Bella does what's asked
// of her here the way she does anything: she looks, shows it, and nothing is booked, ordered or paid before a yes.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Count from './Count';
import DateField from './DateField';
import Start from './Start';
import { lastDay, Ours, type Keeps } from './Dinner';
import { useSay } from './useSay';
import { usePost } from './usePost';
import Title from '../front/Title';
import { Big } from '../../lib/emoji3d';
import aheadUi from '../../i18n/ui/dayAhead';
import daysUi from '../../i18n/ui/days';
import everUi from '../../i18n/ui/ever';
import { useUi } from '../../i18n';
import { ahead, canBe, left } from '../../lib/day/count';
import { calendar } from '../../lib/day/ics';
import { ownLink } from '../../lib/day/link';
import { outlasted } from '../../lib/day/things';
import { dateKey, dayNumber, localDate, TONES, type Tone } from '../../lib/deck';
import { ems } from '../../lib/ems';
import { webOrigin } from '../../lib/address';
import { belluhAgent } from '../../services/belluhAgent';
import { trackEvent } from '../../services/analytics';

/** Something that's on already, on a date */
export interface On { id: string; date: string; title: string; when: string; open: () => void }
interface Ahead { key: string; name: string; on: Date }
const TONE: Tone[] = ['butter', 'rose', 'mint', 'lilac', 'peach'], THINGS = ['dinner', 'trip', 'flowers', 'gift', 'fun'] as const, PICS = { dinner: '🍽️', trip: '🧳', flowers: '💐', gift: '🎁', fun: '🎟️' };

const AheadDay: React.FC<{ me: string; them: string | null; one: Date | null; on: On[]; table: Keeps; onDayOne: (v: string) => Promise<boolean>; onAsk: (text: string) => void; onClose: () => void; first?: 'coming'; /** What keeping it until then costs, where it can be bought */ ever?: { price: string; buy: () => void } | null }> = ({ me, them, one, on, table, onDayOne, onAsk, onClose, first, ever }) => {
  const say = useSay(), { W, N, f, num, tag, lang, place, date } = say, A = useUi(aheadUi), E = useUi(everUi), NAMES = useUi(daysUi) as Record<string, string>, post = usePost(say), box = useRef<HTMLDivElement>(null), [at, setAt] = useState<'count' | 'coming' | 'last' | 'start' | 'change'>(one ? first ?? 'count' : 'start'), [d, setD] = useState(one ? dateKey(one) : ''), [more, setMore] = useState<Ahead[]>([]), [pick, setPick] = useState(0), [names, setNames] = useState<[string, string]>([me, them ?? '']), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), [still, setStill] = useState(false);
  const start = canBe(d) ? localDate(d)! : null, n = dayNumber(start) ?? 1, go = (x: typeof at) => { setNote(null); setAt(x); box.current?.scrollTo({ top: 0 }); };
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); document.body.style.overflow = 'hidden'; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', key); was?.focus?.(); }; }, []);
  // What isn't one of their own numbers comes from the server: a birthday they've told her, a day couples there keep
  useEffect(() => { let off = false; belluhAgent.ideas().then(r => { if (off || !r?.days) return; setMore(r.days.flatMap(x => { const on = localDate(x.on); return on ? [{ key: x.on, on, name: x.kind === 'occasion' ? x.label : lang !== 'en' && x.local ? x.local : NAMES[x.name] ?? x.name }] : []; })); }).catch(() => {}); return () => { off = true; }; }, [lang]);
  const days = useMemo(() => { const own = start ? ahead(start, new Date(), 3).map(x => ({ key: dateKey(x.on), on: x.on, name: x.years ? say.years(x.years) : say.day(x.day) })) : [], taken = new Set(own.map(x => x.key)); return [...own, ...more.filter(x => !taken.has(x.key))].sort((a, b) => +a.on - +b.on).slice(0, 7).map(x => ({ ...x, name: x.name.charAt(0).toLocaleUpperCase(tag) + x.name.slice(1) })); }, [d, more, say, tag]);
  const x = days[Math.min(pick, days.length - 1)], away = (to: Date) => { const k = Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86_400_000); try { const s = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }).format(k, 'day'); return s.charAt(0).toLocaleUpperCase(tag) + s.slice(1); } catch { return ''; } };
  const ask = (what: typeof THINGS[number] | 'all') => { if (!x) return; const how = what === 'all' ? A.askAll : what === 'dinner' ? A.askDinner : what === 'trip' ? A.askTrip : what === 'fun' ? A.askFun : them ? f(what === 'flowers' ? A.askFlowers : A.askGift, { name: them }) : `${A[what]}.`; trackEvent('day_ask', { what }); onClose(); onAsk(`${x.name}, ${say.full(x.on)}. ${how}`); };
  const save = async (v: string) => { setBusy(true); const ok = await onDayOne(v); setBusy(false); if (!ok) { setNote(W.trouble); return; } setD(v); setStill(false); trackEvent('day_said', { n: dayNumber(localDate(v)) ?? 0, from: 'home' }); go('count'); };
  const cal = () => { if (!start) return; const { file } = calendar(start, { day: say.day, years: say.years, url: ownLink(webOrigin(), say.at('/day'), d) }), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar;charset=utf-8' })); a.download = 'belluh.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); setNote(W.calSaid); trackEvent('day_calendar', { from: 'home' }); };
  const picture = () => post.go(`day-${n}`, `${say.day(n)}. ${f(W.left, { n: num(left(n)) })} ${webOrigin()}${say.at('/day')}`, async k => { const all = outlasted(n, place, N), last = all[all.length - 1]; return (await import('../../lib/day/print')).countPicture({ ...k, day: say.day(n), left: f(W.left, { n: num(left(n)) }), than: last ? f(W.than, { thing: last.name }) : W.early, pics: all.map(t => t.pic), bg: TONES.sky.bg }); });
  const tone: Tone = at === 'count' ? 'sky' : at === 'last' ? 'mint' : at === 'coming' ? TONE[pick % TONE.length] : 'butter', line = note || post.note, here = x ? on.filter(o => o.date === x.key) : [];
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={start ? say.day(n) : W.ask} className="day is-over font-sans" style={{ background: TONES[tone].bg }} data-at={at} data-testid="day-ahead">
      <button type="button" onClick={onClose} aria-label={A.close} className="word-close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg></button>
      {at === 'start' && <Start say={say} head={W.ask} sub={W.askB} go={W.go} d="" w={null} onSay={v => void save(v)}>{note && <p className="day-note" role="alert">{note}</p>}</Start>}
      {at === 'count' && start && <Count key={d} say={say} n={n} still={still} onDone={() => setStill(true)}>
        {line && <p className="day-note" role="status">{line}</p>}
        <button type="button" onClick={() => { setPick(0); go('coming'); }} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-coming-up">{days[0] ? `${days[0].name}: ${away(days[0].on).toLocaleLowerCase(tag)}` : A.coming}</button>
        <button type="button" onClick={() => go('last')} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid="day-last">{f(W.end, { last: say.last, weekday: say.week(lastDay(d)) })}</button>
        <div className="day-links"><button type="button" onClick={() => void picture()} className="word-link">{post.label}</button><button type="button" onClick={cal} className="word-link" data-testid="day-cal">{W.cal}</button><button type="button" onClick={() => go('change')} className="word-link" data-testid="day-change">{A.change}</button></div>
      </Count>}
      {at === 'coming' && <div className="day-in is-coming">
        <div className="day-tabs" role="tablist" aria-label={A.coming}>{days.map((v, i) => <button key={v.key} type="button" role="tab" aria-selected={i === pick} onClick={() => setPick(i)}>{v.name}</button>)}</div>
        {x && <><div className="day-top"><h1 className="day-big font-display" style={{ ['--ems' as any]: Math.max(3, ems(x.name)).toFixed(2) }} data-testid="day-name">{x.name}</h1><p className="day-sub">{away(x.on)}. {date(x.on, { weekday: 'long', month: 'long', day: 'numeric', ...(x.on.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })}</p></div>
          <div className="day-on">
            {here.map(o => <button key={o.id} type="button" onClick={o.open} className="is-on"><Big e="✅" size={40} /><span className="font-display">{o.title}</span></button>)}
            {THINGS.map(k => <button key={k} type="button" onClick={() => ask(k)} data-testid={`day-${k}`}><Big e={PICS[k]} size={40} /><span className="font-display">{A[k]}</span></button>)}
          </div>
          <div className="day-low"><button type="button" onClick={() => ask('all')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-all">{A.all}</button><p className="day-safe">{A.safe}</p><button type="button" onClick={() => go('count')} className="word-link">{say.day(n)}</button></div></>}
      </div>}
      {at === 'last' && start && <Ours say={say} d={d} names={names} setNames={setNames} post={post} keeps={table} ever={ever ? { line: `${f(E.up, { last: say.last })}: ${ever.price}`, buy: ever.buy } : null} onBack={() => go('count')} />}
      {at === 'change' && <form className="day-in" onSubmit={e => { e.preventDefault(); const v = new FormData(e.currentTarget).get('day'); if (typeof v === 'string' && canBe(v)) void save(v); else setNote(W.no); }}>
        <div className="day-top"><Title>{W.from}</Title><p className="day-sub">{W.askB}</p></div><div className="day-mid"><Change say={say} d={d} /></div>
        <div className="day-low">{note && <p className="day-no" role="alert">{note}</p>}<button type="submit" disabled={busy} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-go">{W.go}</button><button type="button" onClick={() => go('count')} className="word-link">{say.day(n)}</button></div></form>}
    </div>
  );
};
const Change: React.FC<{ say: ReturnType<typeof useSay>; d: string }> = ({ say, d }) => { const [v, setV] = useState(d); return <><DateField say={say.long} value={v} onChange={setV} label={say.W.when} /><input type="hidden" name="day" value={v} /></>; };
export default AheadDay;
