// Home: one deck a day for the two of you, worked by the swipe you met with. The date neither of you planned, a line one of
// you wrote, a question for you both, a day come round again. It ends, and then it says so. What's in it and what order is
// decided in src/lib/deck.ts; the cards are drawn in src/components/deck.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InOwn, useI18n, useUi, localQuestion } from '../i18n';
import words from '../i18n/ui/deck';
import card from '../i18n/ui/dateCard';
import datesUi from '../i18n/ui/dates';
import storyUi from '../i18n/ui/story';
import photoStoryUi from '../i18n/ui/photoStory';
import howWeMetUi from '../i18n/ui/howWeMet';
import oneTap from '../i18n/ui/oneTap';
import { DAILY_PROMPTS } from '../constants';
import { questionForDay, isSameDay } from '../lib/daily';
import { FIRST_KISS, bigDaySoon, dateKey, dayNumber, dayOneOf, dinnerOf, deckOf, isBigDay, keepSeen, lineOf, localDate, lovedLine, memoryOf, newLines, period, readSeen, roundOf, unsee, ground, type CardKind, type Tone } from '../lib/deck';
import { colorOf, monthColor } from '../lib/colors';
import { middleOf, type At } from '../lib/wear';
import colorsUi from '../i18n/ui/colors';
import jinxUi from '../i18n/ui/jinx';
import twistUi from '../i18n/ui/twist';
import { dayBefore, score, type JinxDay } from '../lib/jinx';
import { jinx } from '../services/jinx';
import { setTwo } from '../lib/two';
import Jinx, { jinxWord } from '../components/deck/Jinx';
import drawUi from '../i18n/ui/draw';
import { useDrawing } from '../components/draw/useDrawing';
import { commissionOf } from '../lib/draw/day';
import { roomsOf, wasUnveiled, type One } from '../lib/draw/who';
import DrawFace from '../components/deck/DrawFace';
import wordUi from '../i18n/ui/word';
import { useOurs } from '../components/word/useOurs';
import kissUi from '../i18n/ui/kiss';
import { useKiss } from '../components/kiss/useKiss';
import Bell, { useBell } from '../components/kiss/Bell';
import { tonesOf, useAct } from '../components/kiss/Ours';
import { useSong } from '../components/kiss/useSong';
import { useSongLine } from '../components/kiss/SongLine';
import KissFace from '../components/kiss/KissFace';
import { ACTS } from '../lib/kiss/kiss';
import WordFace, { WordBar } from '../components/deck/WordFace';
import { alone, keepOff, putOff } from '../lib/word/keep';
import { useColorName } from '../components/ColorBox';
import { stickerFor } from '../lib/sticker';
import { isNative } from '../lib/native/platform';
import { Big, Emoji } from '../lib/emoji3d';
import { trackEvent } from '../services/analytics';
import { belluhAgent, type AgentMessage, type CheckinStatus, type Plan, type WeekView } from '../services/belluhAgent';
import type { Felt } from '../services/dates';
import { whenText } from '../../supabase/functions/_shared/datewords';
import type { JournalEntry } from '../types';
import BelluhActions from '../components/BelluhActions';
import PlanCard from '../components/PlanCard';
import DateNight from '../components/dates/DateNight';
import DateSetup from '../components/dates/DateSetup';
import type { Face } from '../components/dates/DateCard';
import { useDates } from '../components/dates/useDates';
import Deck, { DeckButtons, type DeckHandle, type DeckItem } from '../components/deck/Deck';
import Sheet from '../components/deck/Sheet';
import Ticket from '../components/deck/Ticket';
import Tickets, { type Stub } from '../components/deck/Tickets';
import ItsOn, { sawIt } from '../components/deck/ItsOn';
import KeepFace from '../components/deck/KeepFace';
import { useHalf } from '../components/half/useHalf';
import Phrased from '../components/Phrased';
import { ems } from '../lib/ems';
import { phrases } from '../lib/phrases';
import { heldOwes, holdOwes, waiting as halvesOut } from '../lib/half/keep';
import SeasonFace from '../components/deck/SeasonFace';
import worksUi from '../i18n/ui/works';
import farUi from '../i18n/ui/far';
import { realFirst } from '../lib/kiss/wall';
import { settle, waitsForMe, type Settle } from '../services/settle';
import { useTurn } from '../lib/useTurn';
import aheadUi from '../i18n/ui/dayAhead';
import moreUi from '../i18n/ui/dayMore';
import ourUi from '../i18n/ui/ourDays';
import { useOurDays } from '../components/day/useOurDays';
import { namesOf } from '../lib/day/book';
import { LAST } from '../lib/day/count';
import MissWhy from '../components/day/MissWhy';
import { lastOf } from '../services/together';
import { TONES as COLORS } from '../lib/deck';
import { BellaFace, BigDayFace, BothFace, DayOneFace, EveningFace, HalfFace, LineFace, LookingFace, MemoryFace, Pair, ColorFace, PlainFace, PlanFace, QuestionFace, RatherFace, artOf } from '../components/deck/faces';

const Talk = React.lazy(() => import('../components/day/Talk')), Daily = React.lazy(() => import('../components/draw/Daily')), WordDay = React.lazy(() => import('../components/word/Day')), KissDay = React.lazy(() => import('../components/kiss/Ours')), DayAhead = React.lazy(() => import('../components/day/Ahead'));

interface Props {
  /** Only this browser can open it so far (src/components/KeepIt.tsx) */
  guest?: boolean;
  entries: JournalEntry[];
  me: Face & { id: string };
  /** Null until a partner has joined */
  them: Face | null;
  partnerName?: string | null;
  /** The dates either of you saved, as they're kept (src/pages/Profile.tsx) */
  facts?: string;
  onDayOne: (d: Date) => Promise<boolean>;
  /** Their table on day 999,999, kept with the dates (docs/day.md) */
  onDinner: (t: { id: string; owner: string; key: string }) => void;
  /** Puts something to Bella in their words */
  onAsk: (text: string) => void;
  onLike: (id: string) => void;
  onCompose: (prompt?: string) => void;
  onOpenBella: () => void;
  /** Our story, at this entry if there is one */
  onStory: (entry?: string) => void;
  onPhotos: () => void;
  onHowWeMet: () => void;
  /** The camera of Other Half; with a link when the other half has come in since */
  onHalf: (link?: { id: string; key: string }) => void;
  /** What each of you wears, and whether the other one chose theirs */
  colors: { mine: string | null; theirs: string | null; picked: boolean };
  /** Whose picks yours are held against (docs/jinx.md) */
  themId: string | null;
  onColor: (key: string, at: At | null) => void;
  /** They came to draw, from the word on their phone (?tab=draw), for today's word (?tab=word), or because both phones said "now" (?tab=kiss) */
  draw?: boolean; word?: boolean; kiss?: boolean | 'far';
  approvals?: React.ReactNode;
  /** What Bella said about something you've just written: the next card, so it never sits over the buttons */
  reply?: string | null;
  onReply: (talk: boolean) => void;
  say: (text: string, type?: 'success' | 'error') => void;
}
/** What somebody came for opens once, not again every time they're back on this screen */
const came = { draw: false, word: false, kiss: false };
type Item = DeckItem & { tone: Tone; third?: { label: string; run: () => void }; bare?: boolean };
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'America/New_York'; } };

const Today: React.FC<Props> = ({ guest, entries, me, them, partnerName, facts, colors, onColor, themId, draw, word, kiss, onDayOne, onDinner, onAsk, onLike, onCompose, onOpenBella, onStory, onPhotos, onHowWeMet, onHalf, approvals, reply, onReply, say }) => {
  const T = useUi(words), C = useUi(card), D = useUi(datesUi), S = useUi(storyUi), P = useUi(photoStoryUi), H = useUi(howWeMetUi), G = useUi(oneTap), CO = useUi(colorsUi), J = useUi(jinxUi), TW = useUi(twistUi), colorName = useColorName();
  const { d: dict, f, num, date, tag } = useI18n();
  const a = dict.app, now = new Date(), deck = useRef<DeckHandle>(null);

  // Coming back to the app, or a new word from Bella, looks again
  const [tick, setTick] = useState(0);
  /** When Duo has just been paid for, the next evening is what they came back to see */
  const comesFirst = useRef(0);
  useEffect(() => {
    const bump = (e?: Event) => { if ((e as CustomEvent | undefined)?.detail?.first) comesFirst.current = Date.now(); if (document.visibilityState !== 'hidden') setTick(t => t + 1); };
    window.addEventListener('focus', bump); document.addEventListener('visibilitychange', bump); window.addEventListener('belluh:refresh', bump);
    const iv = setInterval(() => bump(), 120_000);
    return () => { window.removeEventListener('focus', bump); document.removeEventListener('visibilitychange', bump); window.removeEventListener('belluh:refresh', bump); clearInterval(iv); };
  }, []);
  // On a phone Bella floats over the bottom corner, where a card's buttons are: here she sits at the top instead (styles.css)
  useEffect(() => { document.documentElement.dataset.deck = ''; return () => { delete document.documentElement.dataset.deck; }; }, []);

  const d = useDates(me.id, { tick, joined: !!them }), view = d.view, night = view?.night ?? null, solo = !them;
  const [half, halfTold] = useHalf(tick), owes = heldOwes();
  const [week, setWeek] = useState<WeekView | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [waiting, setWaiting] = useState<AgentMessage[]>([]);
  useEffect(() => {
    let off = false;
    belluhAgent.thisWeek(me.id, (partnerName || '').trim().split(/\s+/)[0] || null).then(w => { if (!off) setWeek(w); }).catch(() => {});
    belluhAgent.homePlans().then(p => { if (!off) setPlans(p); }).catch(() => {});
    belluhAgent.latest().then(r => {
      if (off) return;
      // What she's waiting on, else her last word if it's from today and not said elsewhere on this screen
      const m = r.message, fresh = m && !r.waiting.length && Date.now() - Date.parse(m.created_at) < 86_400_000 && !['weekly', 'entry', 'date', 'duo'].includes(m.meta?.kind) && !m.meta?.entry_id;
      setWaiting(r.waiting.length ? r.waiting : fresh ? [m] : []);
    }).catch(() => {});
    return () => { off = true; };
  }, [me.id, partnerName, tick]);
  // "What do we eat?", waiting for this one to swipe, or just settled (docs/belluh-agent.md, "Settling it")
  const WK = useUi(worksUi), [asks, setAsks] = useState<Settle[]>([]);
  useEffect(() => { let off = false; settle.list().then(x => { if (!off) setAsks((x ?? []).filter(waitsForMe).slice(0, 2)); }).catch(() => {}); return () => { off = true; }; }, [me.id, tick]);
  // Today's five, and yesterday's, for whoever went to bed before the other one played
  const jinxDay = dateKey(now), [five, setFive] = useState<{ today: JinxDay | null; before: JinxDay | null }>({ today: null, before: null }), [jinxOpen, setJinxOpen] = useState<string | null>(null);
  useEffect(() => {
    if (!themId || !them) return; let off = false;
    Promise.all([jinx.day(jinxDay, themId), jinx.day(dayBefore(jinxDay), themId)]).then(([today, before]) => { if (!off) setFive({ today, before }); }).catch(() => {});
    return () => { off = true; };
  }, [themId, !!them, jinxDay, tick]);
  // The day's drawing, and yesterday's when both of them hung it and nobody here has looked (docs/draw-me.md)
  const X = useUi(drawUi), who = useMemo<{ me: One; them: One | null }>(() => ({ me: { id: me.id, name: me.name.split(' ')[0], color: colors.mine }, them: them && themId ? { id: themId, name: (them.name || partnerName || '').trim().split(/\s+/)[0] || dict.common.partner, color: colors.theirs } : null }), [me.id, me.name, colors.mine, them?.name, themId, partnerName, colors.theirs]), drawing = useDrawing(who.me, who.them, tick, now), rooms = roomsOf(who.me, who.them);
  useEffect(() => { if (draw && who.them && !came.draw) { came.draw = true; drawing.setOpen(drawing.day); } }, [draw, !!who.them]);
  // The word nobody can say today (docs/dont-say-it.md)
  const V = useUi(wordUi), said = useOurs(who.me, who.them, tick);
  useEffect(() => { if (word && who.them && !came.word) { came.word = true; said.setOpen(true); } }, [word, !!who.them]);
  // The kiss: what all of it leads to, the last card of the day and the only one that stays (docs/kiss.md)
  const FA = useUi(farUi), KI = useUi(kissUi), K = useKiss(me.id, who.them?.id ?? null, tick), song = useSong(who.them ? me.id : '', who.them?.id ?? null, tick), says = useSongLine(), songNext = song.now && !song.now.done ? says.more(song.now.chords) : null, [act] = useAct(), tones = tonesOf(who.me, who.them), nth = ACTS.indexOf(act), bell = useBell(!!who.them), [ringing, setRinging] = useState(false);
  // From afar everybody has a half of their own, the same one on both phones (far_open): the card shows it the way it opens
  const farTones = who.them && me.id > who.them.id ? ([tones[1], tones[0]] as const) : tones;
  useEffect(() => { if (kiss && !came.kiss) { came.kiss = true; K.setOpen(kiss); } }, [kiss]);
  useEffect(() => { const open = () => K.setOpen(true); window.addEventListener('belluh:kiss', open); return () => window.removeEventListener('belluh:kiss', open); }, []);
  // Put off for days, it isn't dealt every day any more: once a week, and whenever the other one is playing
  const wanted = putOff() < 4 || !!said.today?.theirs || period(1, now) % 7 === 0; useEffect(() => { if (said.today?.mine && putOff()) keepOff(null); }, [!!said.today?.mine]);
  const od = useOurDays(me.id, !!them, tick, tag), [missing, setMissing] = useState(false), [talking, setTalking] = useState(false), M = useUi(moreUi);
  // Nothing is dealt until the evening is known, and what opens today, so the first card never changes under a thumb
  const known = d.known && drawing.known && said.known && K.known && od.known, [ready, setReady] = useState(known);
  useEffect(() => { if (known) { setReady(true); return; } const t = setTimeout(() => setReady(true), 2200); return () => clearTimeout(t); }, [known]);

  const [seen, setSeen] = useState(() => readSeen(me.id));
  const gone = useCallback((id: string) => setSeen(keepSeen(me.id, id)), [me.id]);
  const back = (id: string | null) => setSeen(unsee(me.id, id));
  const [rather, setRather] = useState(false);
  const [sheet, setSheet] = useState<'setup' | 'evening' | 'tickets' | null>(null);
  // Their day, opened from the number at the top (docs/day.md)
  const AH = useUi(aheadUi), O = useUi(ourUi), [dayOpen, setDayOpen] = useState<'count' | 'coming' | 'letter' | 'book' | { letter: string } | { line: number } | null>(null);
  // A letter whose day it is or that has just been sealed, their number among a place's first hundred, and whether they'd miss it (docs/day.md, docs/numbers.md)
  useEffect(() => { const open = () => setDayOpen('count'); window.addEventListener('belluh:day', open); return () => window.removeEventListener('belluh:day', open); }, []);
  const [planOpen, setPlanOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [felt, setFelt] = useState<{ id: string; title: string } | null>(null);
  const [one, setOne] = useState('');
  const [busy, setBusy] = useState(false);
  // The panel with everything about your dates opens from Bella's messages too
  useEffect(() => { const open = () => setSheet('evening'); window.addEventListener('belluh:evening', open); return () => window.removeEventListener('belluh:evening', open); }, []);

  // Bella opened something of today's: at once, or as soon as it's known what there is
  const [wants, setWants] = useState<'picks' | 'date' | null>(null);
  useTurn(['kiss', 'afar', 'word', 'draw', 'picks', 'date'], w => { if (w === 'kiss') K.setOpen(true); else if (w === 'afar') K.setOpen(who.them ? 'far' : true); else if (w === 'word') said.setOpen(true); else if (w === 'draw') drawing.setOpen(drawing.day); else setWants(w as 'picks' | 'date'); });
  useEffect(() => { if (wants === 'picks' && five.today) { setWants(null); setJinxOpen(jinxDay); } if (wants === 'date' && view) { setWants(null); setSheet(view.setup ? 'evening' : 'setup'); } }, [wants, five.today, view]);

  const name = (them?.name || partnerName || view?.partner || '').trim().split(/\s+/)[0] || dict.common.partner, named = !!(them?.name || partnerName || view?.partner);
  const dayOne = useMemo(() => dayOneOf(facts), [facts]), day = dayNumber(dayOne, now);
  const question = questionForDay(DAILY_PROMPTS), today = (e: JournalEntry) => e.prompt === question && isSameDay(e.timestamp, now);
  const mine = entries.find(e => e.userId === me.id && today(e)), theirs = entries.find(e => e.userId !== me.id && !e.isPrivate && today(e));
  const dayText = (when: Date) => { const n = dayNumber(dayOne, when); return n ? f(T.day, { n: num(n) }) : null; };
  const longDate = (x: Date) => date(x, { year: 'numeric', month: 'long', day: 'numeric' });
  const ago = (x: Date) => {
    const n = Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
    if (n < -6) return longDate(x);
    try { const s = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }).format(n, 'day'); return s.charAt(0).toLocaleUpperCase(tag) + s.slice(1); } catch { return longDate(x); }
  };
  const onToday = !!night && night.status === 'on' && dateKey(new Date(night.starts_at)) === dateKey(now);

  // ---------- What's in it ----------
  const lines = newLines(entries, me.id, seen, theirs?.id ?? null, now), loved = lovedLine(entries, me.id, seen, now), memory = memoryOf(entries, now);
  const toPick = plans.filter(p => p.status === 'proposed'), sayings = waiting.filter(m => !(m.meta?.kind === 'plan_nudge' && toPick.some(p => p.id === m.meta?.plan_id)));
  /** The season ticket can be bought here: payments are on where they are, neither has it, and this isn't a store's app */
  const sellable = !!view?.setup && !view.setup.paused && view.pay.on && !view.pay.duo && !view.pay.stopped && !!view.pay.each && !isNative();
  // One color at a time: what they've just put on, else yours to pick, else the one that's only here this month
  const month = monthColor(now), colorId = them && colors.picked && !seen.has(`color:they:${colors.theirs}`) ? `color:they:${colors.theirs}` : !colorOf(colors.mine) ? `color:pick:${period(14, now)}` : colors.mine !== month.key ? `color:${dateKey(now).slice(0, 7)}` : null;
  const few = entries.filter(e => e.userId === me.id).length < 3;
  /** What the two of them do today, both, neither seeing the other's first; what the other one has begun is dealt whatever day it is */
  const round = roundOf(now);
  const drawnDay = drawing.today?.mine && drawing.today.theirs ? (wasUnveiled(me.id, drawing.day) ? null : drawing.day) : drawing.late;
  const has: ({ kind: CardKind; id: string } | false | null | undefined | '')[] = [
    // Their thumb is on another phone right now, waiting for this one (docs/afar.md)
    K.far && !K.open && { kind: 'kiss', id: `kiss:far:${Math.floor(K.far / 1_800_000)}` },
    K.now && !K.far && !K.open && { kind: 'kiss', id: `kiss:${K.day}` },
    // They never have: once, before anything, because everything else here leads to it
    !!them && !solo && !K.now && !K.open && !!K.x && !K.x.n && { kind: 'kiss', id: FIRST_KISS },
    od.opens && { kind: 'letter', id: `letter:${od.opens.id}` },
    od.sealed && !od.opens && { kind: 'letter', id: `letter:new:${od.sealed.id}` },
    od.lines.length > 0 && { kind: 'waited', id: `waited:${od.lines[0].n}:${od.lines[0].on}` },
    od.back && { kind: 'back', id: `back:${lastOf(od.back)}` },
    od.seat && { kind: 'seat', id: `seat:${od.seat.n}` },
    said.today && !said.today.mine && wanted && { kind: 'word', id: `word:${said.day}` },
    solo && wanted && !alone(said.day) && { kind: 'word', id: `word:${said.day}` },
    ...asks.map(s => ({ kind: 'settle' as const, id: `settle:${s.id}:${s.status}` })),
    drawnDay && { kind: 'drawn', id: `drawn:${drawnDay}` },
    drawing.today && !drawing.today.mine && (round === 'draw' || drawing.today.played) && { kind: drawing.today.played ? 'drawme' : 'draw', id: `${drawing.today.played ? 'drawme' : 'draw'}:${drawing.day}` },
    reply && { kind: 'reply', id: `reply:${reply.slice(0, 60)}` },
    !!day && isBigDay(day) && { kind: 'day', id: `day:${day}` },
    view?.after && { kind: 'after', id: `after:${view.after.id}` },
    felt && { kind: 'wrote', id: `wrote:${felt.id}` },
    half && { kind: 'halfnews', id: `halfnews:${half.kind === 'in' ? half.id : half.v}` },
    onToday && night && { kind: 'tonight', id: `tonight:${night.id}` },
    night?.status === 'open' && (solo || !night.mine) && { kind: 'evening', id: `evening:${night.id}:${night.title}` },
    view?.setup && !view.setup.paused && view.pay.stopped && !isNative() && { kind: 'keep', id: `keep:${period(3, now)}` },
    // They both loved one, and the free ones aren't used up: the year of them, once a fortnight at most
    sellable && view?.past.some(p => p.loved) && { kind: 'season', id: `season:${period(14, now)}` },
    view && !view.setup && { kind: 'offer', id: `offer:${period(2, now)}` },
    ...toPick.map(p => ({ kind: 'plan' as const, id: `plan:${p.id}` })),
    loved && !solo && { kind: 'loved', id: `loved:${loved.id}` },
    ...lines.map(e => ({ kind: 'line' as const, id: `line:${e.id}` })),
    ...(five.today?.theirs ? [{ kind: 'jinxed' as const, id: `jinxed:${jinxDay}` }] : five.before?.theirs ? [{ kind: 'jinxed' as const, id: `jinxed:${dayBefore(jinxDay)}` }] : []),
    five.today && !five.today.mine && (round === 'jinx' || five.today.played) && { kind: 'jinx', id: `jinx:${jinxDay}` },
    mine && theirs && { kind: 'both', id: `both:${theirs.id}` },
    !mine && (solo || round === 'question' || theirs) && { kind: 'question', id: `question:${dateKey(now)}` },
    od.ask && { kind: 'miss', id: 'miss:it' },
    // Came in with one tap: it's theirs on any phone once there's an email or Google to it
    guest && { kind: 'safe', id: `safe:${period(2, now)}` },
    // The two of them as one face: once a month at most, and not while one is out
    !half && !halvesOut().length && { kind: 'half', id: `half:${period(30, now)}` },
    !dayOne && { kind: 'dayone', id: `dayone:${period(4, now)}` },
    colorId && { kind: 'color', id: colorId },
    them && !night && { kind: 'crush', id: `crush:${period(14, now)}` },
    ...sayings.map(m => ({ kind: 'bella' as const, id: `bella:${m.id}` })),
    week && week.mine !== 'done' && week.mine !== 'skipped' && { kind: 'week', id: `week:${week.id}` },
    few && { kind: 'story', id: `story:met:${period(7, now)}` },
    few && { kind: 'story', id: `story:photos:${period(7, now)}` },
    memory && { kind: 'memory', id: `memory:${memory.id}` },
  ];
  const dealt = deckOf(has.filter((x): x is { kind: CardKind; id: string } => !!x), seen);
  // A card that arrives while you're on one goes under it
  const top = useRef<string | null>(null), held = dealt[0]?.kind === 'kiss' && dealt[0].id !== FIRST_KISS ? 0 : dealt[0]?.kind === 'evening' && Date.now() - comesFirst.current < 30_000 ? 0 : dealt.findIndex(c => c.id === top.current);
  const cards = held > 0 ? [dealt[held], ...dealt.slice(0, held), ...dealt.slice(held + 1)] : dealt;
  useEffect(() => { top.current = ready ? cards[0]?.id ?? null : null; });

  // ---------- What a yes does ----------
  const answer = async (id: string, kind: 'in' | 'no') => { gone(id); const r = await d.answer(kind); if (!r) back(id); };
  // The card to write it down on comes straight after, not once the server has answered
  const feel = async (id: string, past: { id: string; title: string }, k: Felt) => { gone(id); if (k === 'loved') setFelt(past); if (!(await d.felt(past.id, k))) { setFelt(null); back(id); } };
  const pickPlan = async (id: string, p: Plan, option: string) => {
    gone(id); const r = await belluhAgent.planRespond(p.id, option);
    if (!r?.plan) { back(id); say(D.failed, 'error'); return; }
    trackEvent('plan_answered', { picked: true }); setPlans(all => all.map(x => (x.id === p.id ? r.plan : x))); setTick(t => t + 1);
  };
  const check = async (id: string, w: WeekView, status: CheckinStatus) => { gone(id); const r = await belluhAgent.checkin(w.id, status); if (r?.week) { trackEvent('weekly_checkin', { status }); setWeek(r.week); } else { back(id); say(S.saveFailed, 'error'); } };
  const sendMemory = async (id: string, e: JournalEntry) => {
    gone(id); trackEvent('memory_sent');
    const head = [dayText(e.timestamp), longDate(e.timestamp)].filter(Boolean).join(', '), r = await belluhAgent.usSend(e.content.trim() ? `${head}: “${lineOf(e.content, 280)}”` : head, false);
    if (r) say(f(T.sent, { name })); else { back(id); say(D.failed, 'error'); }
  };
  const saveOne = async (v: string) => { const x = localDate(v); if (!x) return; setBusy(true); const ok = await onDayOne(x); setBusy(false); if (!ok) say(D.failed, 'error'); };

  // The two of you look the same on every card as you do at the top
  const face = (e: JournalEntry): Face => { const who = (e.authorName || '').split(' ')[0]; return e.userId === me.id ? me : them && (!who || who === them.name.split(' ')[0]) ? { ...them, name: who || name } : { name: who, avatar: e.authorAvatar || them?.avatar || me.avatar }; };
  const itemFor = (id: string, kind: CardKind, tone: Tone): Item | null => {
    const next = { label: T.next, run: () => gone(id) }, later = { label: T.later, run: () => gone(id) };
    if (kind === 'kiss' && id.startsWith('kiss:far:')) { const open = { label: FA.cta, stay: true, run: () => K.setOpen('far') }, head = f(FA.card, { name }); return { id, tone, label: head, open: open.run, face: <KissFace tones={farTones} names={[who.me.name, name]} act={act} head={head} song={FA.cardB} far={K.x?.days ?? 0} />, left: later, right: open }; }
    if (kind === 'kiss') { const away = K.now && !!K.x?.apart, open = { label: away ? FA.cta : f(KI.cta[nth], { name }), stay: true, run: () => K.setOpen(away ? 'far' : true) }; if (id === FIRST_KISS && K.x?.away) return { id, tone, label: FA.page.ask, open: () => K.setOpen('far'), face: <KissFace tones={farTones} names={[who.me.name, name]} act={act} head={FA.page.ask} song={FA.page.askB} far={K.x.days ?? 0} />, left: { label: KI.later, run: () => gone(id) }, right: { label: FA.cta, stay: true, run: () => K.setOpen('far') } }; if (id === FIRST_KISS) { const here = f(KI.here, { name }); return { id, tone, label: here, open: open.run, face: <KissFace tones={tones} names={[who.me.name, name]} act={act} owed={K.x?.owed} head={here} />, left: { label: KI.later, run: () => gone(id) }, right: open }; } return { id, tone, label: KI.now, open: open.run, face: <KissFace now tones={away ? farTones : tones} names={[who.me.name, name]} act={act} owed={away ? undefined : K.x?.owed} song={away ? FA.nowB : undefined} far={away ? K.x?.days ?? 0 : undefined} />, left: { label: KI.hush, run: () => { gone(id); K.hush(); } }, right: open }; }
    if (kind === 'word' && solo) { const open = { label: V.show, stay: true, run: () => window.dispatchEvent(new Event('belluh:word')) }; return { id, tone, label: V.cover, open: open.run, face: <WordFace title={V.cover} body={named ? f(V.cardB, { name }) : V.coverB} />, left: { label: T.later, run: () => { keepOff(said.day); gone(id); } }, right: open }; }
    if (kind === 'word' && said.today) {
      // What yesterday came to is on it, for whoever hasn't looked since
      const eve = said.today.slips.filter(s => s.day < said.day && s.plea !== 'not'), n = [eve.filter(s => s.me).length, eve.filter(s => !s.me).length], line = (who: string, x: number) => f(x === 1 ? V.r1 : V.rN, { name: who, n: num(x) }), open = { label: V.show, stay: true, run: () => said.setOpen(true) };
      return { id, tone, label: V.cover, open: open.run, face: <WordFace title={V.cover} body={said.today.theirs ? f(V.from, { name }) : f(V.cardB, { name })} label={n[1] ? line(name, n[1]) : n[0] ? line(who.me.name, n[0]) : undefined} />, left: { label: T.later, run: () => { keepOff(said.day); gone(id); } }, right: open };
    }
    if (kind === 'settle') {
      const s = asks.find(x => `settle:${x.id}:${x.status}` === id); if (!s) return null;
      const won = s.status === 'settled' ? s.both.map(i => s.options[i]).filter(Boolean) : [], run = () => { gone(id); window.dispatchEvent(new CustomEvent('belluh:settle', { detail: s.id })); }, open = { label: s.status === 'open' ? WK.settle.start : T.seeIt, stay: true, run }, title = won.length ? won.map(o => o.title).join(', ') : s.status === 'none' ? WK.settle.none : s.question;
      return { id, tone, label: title, open: run, face: <PlainFace art={(won.length ? won : s.options).slice(0, 2).map(o => o.emoji)} tone={tone} label={won.length || s.status === 'none' ? s.question : s.mine_asked || s.phone ? WK.settle.still : f(WK.settle.home, { name })} title={title} body={won.length ? (won.length === 1 ? WK.settle.both : WK.settle.these) : s.status === 'none' ? WK.settle.noneLine : `${s.one ? WK.settle.rule : WK.settle.ruleAll}${s.mine_asked && !s.sent && !s.phone ? ` ${f(WK.settle.goes, { name })}` : ''}`} />, left: later, right: open };
    }
    if (kind === 'reply' && reply) return { id, tone, label: 'Bella', open: () => onReply(true), face: <BellaFace label="Bella" body={reply} />, left: { label: T.gotIt, run: () => { gone(id); onReply(false); } }, right: { label: T.talk, stay: true, run: () => onReply(true) } };
    if (kind === 'day' && day) return { id, tone, label: f(T.day, { n: num(day) }), face: <BigDayFace day={f(T.day, { n: num(day) })} since={f(T.since, { date: longDate(dayOne!) })} faces={them ? [me, them] : [me]} />, left: next, right: { label: T.writeDown, run: () => { gone(id); onCompose(f(T.day, { n: num(day) })); } }, third: { label: AH.all, run: () => { trackEvent('day_ask', { what: 'all', from: 'deck' }); gone(id); onAsk(`${f(T.day, { n: num(day) })}, ${date(now, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}. ${AH.askAll}`); } } };
    if (kind === 'after' && view?.after) { const p = view.after; return { id, tone, label: C.howWas, face: <PlainFace art={[stickerFor(p.title)]} tone={tone} label={p.title} title={C.howWas} body={C.onlyBella} />, left: { label: C.notUs, run: () => void feel(id, p, 'not_us') }, right: { label: C.loved, run: () => void feel(id, p, 'loved') }, third: { label: C.fine, run: () => void feel(id, p, 'fine') } }; }
    if (kind === 'wrote' && felt) return { id, tone, label: C.writeIt, face: <PlainFace art={['😍']} tone={tone} label={C.loved} title={felt.title} body={C.writeIt} />, left: later, right: { label: T.writeDown, run: () => { gone(id); onCompose(felt.title); } } };
    if (kind === 'tonight' && night) return { id, tone, label: night.title, open: () => setSheet('evening'), face: <EveningFace night={night} them={them} name={name} tonight />, left: { label: T.gotIt, run: () => gone(id) }, right: { label: T.seeIt, stay: true, run: () => setSheet('evening') } };
    if (kind === 'evening' && night) {
      if (d.looking) return { id, tone, label: D.looking[0], bare: true, face: <LookingFace lines={D.looking.map(x => f(x, { place: (view?.setup?.place ?? '').split(',')[0].trim() }))} /> };
      if (rather) return { id, tone, label: C.rather, bare: true, face: <RatherFace onPick={h => { setRather(false); void d.answer('other', h); }} />, third: { label: T.notNow, run: () => setRather(false) } };
      const other = night.more ? { label: C.another, stay: true, run: () => setRather(true) } : { label: C.notThis, run: () => void answer(id, 'no') };
      if (solo) return {
        id, tone, label: night.title, open: () => setSheet('evening'), left: other, third: { label: T.later, run: () => gone(id) },
        face: <EveningFace night={night} them={null} name={name} status={d.asked === 'copied' ? D.copied : d.asked === 'failed' ? D.sendFailed : d.asked === 'shared' || night.mine ? D.shared : D.soloSees} />,
        right: { label: d.asked === 'making' ? D.making : named ? f(D.send, { name }) : D.sendNoName, stay: true, run: () => void d.askOut() },
      };
      return { id, tone, label: night.title, open: () => setSheet('evening'), face: <EveningFace night={night} them={them} name={name} />, left: other, right: { label: C.imIn, run: () => void answer(id, 'in') }, third: night.more ? { label: C.notThis, run: () => void answer(id, 'no') } : later };
    }
    if (kind === 'keep' && view?.setup) return { id, tone, label: D.keepTitle, face: <KeepFace every={D.everyWords[view.setup.every]} price={view.pay.month} failed={d.pay === 'failed'} />, left: later, right: { label: d.pay === 'opening' ? D.opening : D.keepCta, stay: true, run: () => void d.checkout('month') }, third: { label: f(D.orYear, { price: view.pay.year }), run: () => void d.checkout('year') } };
    if (kind === 'season' && view) return { id, tone, label: D.seasonTitle, face: <SeasonFace n={view.pay.season} price={view.pay.year} each={view.pay.each} failed={d.pay === 'failed'} />, left: later, right: { label: d.pay === 'opening' ? D.opening : D.seasonCta, stay: true, run: () => void d.checkout('year') }, third: { label: f(D.orMonth, { price: view.pay.month }), run: () => void d.checkout('month') } };
    if (kind === 'halfnews' && half) {
      if (half.kind === 'in') return { id, tone, label: T.halfIn, face: <PlainFace art={['💌', '📸']} tone={tone} title={T.halfIn} />, left: later, right: { label: T.halfSee, stay: true, run: () => { onHalf({ id: half.id, key: half.key }); } } };
      const title = half.win === null ? T.tie : f(T.wins, { name: half.names[half.win] }), debt = half.win === null ? '' : half.names[half.win ? 0 : 1];
      return { id, tone, label: title, face: <PlainFace art={['👑']} tone={tone} title={title} body={debt ? f(T.owes, { name: debt }) : undefined} />, left: { label: T.gotIt, run: () => { gone(id); halfTold(); } }, right: { label: T.planIt, stay: true, run: () => { if (debt) holdOwes(debt); gone(id); halfTold(); setSheet(view?.setup ? 'evening' : 'setup'); } } };
    }
    if (kind === 'letter') {
      const l = id.startsWith('letter:new:') ? od.sealed : od.opens; if (!l) return null; const now1 = l === od.opens, see = () => { if (!now1) gone(id); setDayOpen({ letter: l.id }); };
      return { id, tone, label: f(O.wrote, { name }), open: see, face: <PlainFace art={['💌']} tone={tone} label={f(T.day, { n: num(l.day) })} title={f(O.wrote, { name })} body={now1 ? O.today : f(O.opens, { date: longDate(localDate(l.on)!) })} />, left: now1 ? later : { label: T.gotIt, run: () => gone(id) }, right: now1 ? { label: M.letterOpen, stay: true, run: see } : { label: M.letterReply, stay: true, run: () => { gone(id); setDayOpen('letter'); } } };
    }
    if (kind === 'waited') { const [l, ...rest] = od.lines; if (!l) return null; const t = rest.length ? f(O.lines, { n: num(rest.length + 1) }) : f(O.line, { who: namesOf(l.who) }), see = () => setDayOpen(rest.length ? 'book' : { line: l.n }); return { id, tone, label: t, open: see, face: <PlainFace art={['💌']} tone={tone} title={t} body={rest.length ? undefined : l.days ? f(T.day, { n: num(l.days) }) : O.today} />, left: later, right: { label: M.letterOpen, stay: true, run: see } }; }
    if (kind === 'back' && od.back) { const last = od.back.talk[od.back.talk.length - 1]?.text ?? ''; return { id, tone, label: O.back, open: () => setTalking(true), face: <PlainFace art={['💬']} tone={tone} title={O.back} body={last.length > 120 ? `${last.slice(0, 118).trimEnd()}…` : last} /> }; }
    if (kind === 'seat' && od.seat) return { id, tone, label: f(O.seat, { place: od.seat.name, n: num(od.seat.n) }), face: <PlainFace art={['🎟️']} tone={tone} title={f(O.seat, { place: od.seat.name, n: num(od.seat.n) })} body={f(O.seatB, { last: num(LAST) })} />, left: later, right: { label: T.gotIt, run: () => gone(id) } };
    // Not answered by a swipe: a thumb goes left and right out of habit, and what they'd say is the point
    if (kind === 'miss') { const open = { label: T.answer, stay: true, run: () => setMissing(true) }; return { id, tone, label: O.miss, open: open.run, face: <PlainFace art={['🥹']} tone={tone} title={O.miss} />, left: later, right: open }; }
    if (kind === 'safe') return { id, tone, label: G.title, face: <PlainFace art={['🗝️', '📖']} tone={tone} title={G.title} body={G.body} />, left: later, right: { label: G.cta, stay: true, run: () => window.dispatchEvent(new Event('belluh:keep')) } };
    if ((kind === 'draw' || kind === 'drawme') && drawing.today) {
      const p = drawing.today.prompt ?? commissionOf(drawing.day, drawing.today.any).prompt, open = { label: f(X.drawName, { name }), stay: true, run: () => drawing.setOpen(drawing.day) };
      if (kind === 'drawme') return { id, tone, label: f(X.drewYou, { name }), open: open.run, face: <DrawFace frames={[{ room: rooms.theirs, cloth: true }]} tone={tone} title={f(X.drewYou, { name })} body={f(X.offBody, { name })} />, left: later, right: open };
      return { id, tone, label: f(X.prompts[p], { name }), open: open.run, face: <DrawFace frames={[{ room: rooms.mine }]} tone={tone} label={X.daily} title={p ? f(X.prompts[p], { name }) : f(X.of, { name })} body={X.dailyB} />, left: later, right: open };
    }
    if (kind === 'drawn') return { id, tone, label: X.ready, open: () => drawing.setOpen(id.slice(6)), face: <DrawFace frames={[{ room: rooms.theirs, cloth: true }, { room: rooms.mine, cloth: true }]} tone={tone} title={X.ready} body={X.readyB} />, left: later, right: { label: X.unveil, stay: true, run: () => drawing.setOpen(id.slice(6)) } };
    if (kind === 'jinx' && five.today) return { id, tone, label: J.name, open: () => setJinxOpen(jinxDay), face: <PlainFace art={['💗', '💥']} tone={tone} label={five.today.played ? f(J.turn, { name }) : J.name} title={J.title} />, left: later, right: { label: J.play, stay: true, run: () => setJinxOpen(jinxDay) } };
    if (kind === 'jinxed') {
      const d2 = id.slice(7), x = d2 === jinxDay ? five.today : five.before; if (!x?.mine || !x.theirs) return null; const n = score(x.mine, x.theirs);
      return { id, tone, label: J.open, open: () => { gone(id); setJinxOpen(d2); }, face: <PlainFace art={['💗', n >= 4 ? '💥' : '💬']} tone={tone} label={J.open} title={f(J.of, { n: num(n), all: num(5) })} body={jinxWord(J, n)} />, left: { label: T.gotIt, run: () => gone(id) }, right: { label: J.see, stay: true, run: () => { gone(id); setJinxOpen(d2); } } };
    }
    if (kind === 'crush') return { id, tone, label: f(TW.stillTitle, { name }), face: <PlainFace art={['👀', '😳']} tone={tone} title={f(TW.stillTitle, { name })} body={TW.stillBody} />, left: later, right: { label: f(TW.stillYes, { name }), stay: true, run: () => { gone(id); setTwo({ me: me.name.split(' ')[0], them: name }); window.dispatchEvent(new Event('belluh:ask')); } } };
    if (kind === 'color') {
      const open = { label: CO.open, stay: true, run: () => { gone(id); window.dispatchEvent(new Event('belluh:colors')); } }, mineNow = colorOf(colors.mine), theirsNow = colorOf(colors.theirs);
      if (id.startsWith('color:they:')) return { id, tone, label: f(CO.they, { name, color: colorName(colors.theirs) }), face: <ColorFace top={mineNow} bottom={theirsNow} tone={tone} title={f(CO.they, { name, color: colorName(colors.theirs) })} />, left: { label: T.gotIt, run: () => gone(id) }, right: open };
      if (id.startsWith('color:pick:')) return { id, tone, label: CO.card, open: open.run, face: <ColorFace top={null} bottom={theirsNow} tone={tone} title={CO.card} body={CO.cardBody} />, left: later, right: open };
      return { id, tone, label: colorName(month.key), face: <ColorFace top={month} bottom={theirsNow ?? month} tone={tone} label={f(CO.month, { month: date(now, { month: 'long' }) })} title={colorName(month.key)} body={CO.monthBody} />, left: later, right: { label: f(CO.wear, { color: colorName(month.key) }), run: () => { const b = document.querySelector('[data-testid="today"] .deck-btn:last-of-type'); gone(id); onColor(month.key, b ? middleOf(b) : null); } } };
    }
    if (kind === 'half') return { id, tone, label: T.halfTitle.join(' '), face: <HalfFace title={T.halfTitle} />, left: later, right: { label: T.halfYes, stay: true, run: () => { trackEvent('half_start', { app: true }); onHalf(); } } };
    if (kind === 'offer' && view) return { id, tone, label: D.offerTitle, face: <PlainFace art={['🍜', '📚']} tone={tone} label={owes ? f(T.owes, { name: owes }) : view.pay.left !== null ? D.onUs : undefined} title={solo ? (named ? f(D.soloTitle, { name }) : D.soloTitleNoName) : D.offerTitle} body={solo ? D.soloBody : D.offerBody} />, left: later, right: { label: D.offerCta, stay: true, run: () => { trackEvent('dates_opened', { solo }); setSheet('setup'); } } };
    if (kind === 'dayone') return { id, tone, label: T.oneTitle, face: <DayOneFace value={one} onChange={setOne} max={dateKey(now)} />, left: later, right: { label: T.oneYes, stay: true, run: () => { if (one) void saveOne(one); else { const i = document.getElementById('day-one') as HTMLInputElement | null; i?.focus(); try { i?.showPicker?.(); } catch { /* the field is enough */ } } } } };
    if (kind === 'loved' && loved) return { id, tone, label: f(T.lovedYours, { name }), open: () => onStory(loved.id), face: <LineFace who={them} title={f(T.lovedYours, { name })} when={ago(loved.timestamp)} text={loved.content} photo={loved.mediaUrl} foot="" />, left: next, right: { label: T.write, run: () => { gone(id); onCompose(); } } };
    if (kind === 'line') { const e = lines.find(x => `line:${x.id}` === id); if (!e) return null; return { id, tone, label: e.content, open: () => onStory(e.id), face: <LineFace who={face(e)} when={ago(e.timestamp)} text={e.content} photo={e.mediaUrl} foot={f(T.loveKnows, { name })} />, left: next, right: { label: T.love, run: () => { gone(id); onLike(e.id); } } }; }
    if (kind === 'both' && mine && theirs) return { id, tone, label: localQuestion(dict, question), face: <BothFace question={localQuestion(dict, question)} mine={{ who: me, text: mine.content || S.answeredMedia }} theirs={{ who: face(theirs), text: theirs.content || S.answeredMedia }} />, left: next, right: { label: T.love, run: () => { gone(id); if (!theirs.isLiked) onLike(theirs.id); } } };
    if (kind === 'question') return { id, tone, label: localQuestion(dict, question), face: <QuestionFace question={localQuestion(dict, question)} label={a.todaysQuestion} them={theirs ? face(theirs) : them} answered={theirs ? f(S.partnerAnswered, { name }) : null} note={theirs ? S.writeToSee : solo ? '' : T.bothAnswer} />, left: later, right: { label: T.answer, stay: true, run: () => { trackEvent('daily_question_opened', { partner_answered: !!theirs }); onCompose(question); } } };
    if (kind === 'plan') {
      const p = toPick.find(x => `plan:${x.id}` === id); if (!p) return null;
      const opts = p.options.map(o => ({ id: o.id, text: new Date(o.starts_at).toLocaleString(tag, { timeZone: tz(), weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) })), chosen = picked[p.id] ?? opts[0]?.id ?? '';
      return { id, tone, label: p.title, face: <PlanFace label={f(a.plan.wantsToPlan, { partner: name })} title={p.title} details={p.details} parts={p.parts?.map(x => ({ emoji: x.emoji, what: x.what, at: new Date(`2026-01-01T${x.at}:00`).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' }) }))} options={opts} picked={chosen} onPick={x => setPicked(all => ({ ...all, [p.id]: x }))} />, left: { label: opts.length === 1 ? C.another : a.plan.noneWork, stay: true, run: () => setPlanOpen(p.id) }, right: { label: opts.length === 1 ? C.imIn : a.plan.pick, run: () => void pickPlan(id, p, chosen) } };
    }
    if (kind === 'bella') {
      const m = sayings.find(x => `bella:${x.id}` === id); if (!m) return null;
      const update = (next: AgentMessage | null) => setWaiting(all => (next ? all.map(x => (x.id === m.id ? next : x)) : all.filter(x => x.id !== m.id))), offer = m.meta?.kind === 'offer';
      const extras = offer || m.meta?.kind === 'after_plan' || m.meta?.kind === 'plan_nudge' || (Array.isArray(m.meta?.links) && m.meta.links.length) || (Array.isArray(m.meta?.bookings) && m.meta.bookings.length);
      return {
        id, tone, label: 'Bella', open: onOpenBella,
        face: <BellaFace label={(m.meta?.kind === 'errand' && m.meta.title) || (m.meta?.kind === 'settled' && m.meta.question) || (a.cardLabels as Record<string, string>)[m.meta?.kind] || 'Bella'} body={m.meta?.kind === 'remind' ? m.body.replace(/^Reminder:\s*/, '') : m.body}>
          {extras ? <BelluhActions key={m.id + (m.meta?.status ?? '')} msg={m} partnerName={name} onCompose={onCompose} onAdded={(added, updated) => { update(updated.meta?.status === 'open' ? updated : null); if (added.length) onOpenBella(); }} /> : null}
        </BellaFace>,
        left: { label: offer ? T.later : T.gotIt, run: () => { gone(id); if (!offer) belluhAgent.dismiss(m.id); } }, right: { label: T.talk, stay: true, run: onOpenBella },
      };
    }
    if (kind === 'week' && week) return { id, tone, label: week.action, face: <LineFace who={null} title={week.partner_name ? S.thisWeekTogether : S.thisWeek} when="" text={week.action} foot={week.partner_name && week.partner === 'done' ? f(S.statusOf, { name: week.partner_name, status: S.done }) : week.why ? lineOf(week.why, 140) : ''} tone="lilac" />, left: { label: S.optNotYet, run: () => void check(id, week, 'not_yet') }, right: { label: week.partner_name ? S.weDidIt : S.optDone, run: () => void check(id, week, 'done') }, third: { label: S.optSkip, run: () => void check(id, week, 'skipped') } };
    if (kind === 'story') { const ph = id.startsWith('story:photos'); return { id, tone, label: ph ? P.nudgeTitle : H.nudgeTitle, face: <PlainFace art={ph ? ['📸', '🌅'] : ['💞', '💬']} tone={tone} title={ph ? P.nudgeTitle : H.nudgeTitle} body={ph ? P.nudgeBody : H.nudgeBody} />, left: { label: T.notNow, run: () => gone(id) }, right: { label: ph ? P.open : H.open, stay: true, run: ph ? onPhotos : onHowWeMet } }; }
    if (kind === 'memory' && memory) { const w = face(memory); return { id, tone, label: memory.content, open: () => onStory(memory.id), face: <MemoryFace day={dayText(memory.timestamp) ?? longDate(memory.timestamp)} date={dayText(memory.timestamp) ? longDate(memory.timestamp) : ''} text={memory.content} photo={memory.mediaUrl} by={memory.userId === me.id ? '' : w.name} />, left: next, right: them ? { label: f(T.sendTo, { name }), run: () => void sendMemory(id, memory) } : { label: T.write, run: () => { gone(id); onCompose(); } } }; }
    return null;
  };
  const items = ready ? cards.map(c => itemFor(c.id, c.kind, c.tone)).filter((x): x is Item => !!x) : [];
  const first = items[0], done = ready && !items.length, floor = ground(!ready ? 'paper' : first ? first.tone : 'paper');
  useEffect(() => { if (cards[0]?.kind !== 'evening') setRather(false); }, [cards[0]?.id]);
  useEffect(() => { if (done) trackEvent('deck_done'); }, [done]);

  // ---------- The end of it ----------
  /** The longest of today's, if there's been one */
  const hungToday = K.x?.today.length ? [...K.x.today].sort(realFirst)[0] : null;
  // Two who live in two places, or who held on from afar the last time, begin with two phones; "Same room after all" is one tap from there (docs/afar.md)
  const kissNow = () => K.setOpen(them && K.x?.away ? 'far' : true), live = !!them && !!K.x?.away && !hungToday;
  const more: { id: string; label: string; run: () => void }[] = [
    ...(drawing.today && !drawing.today.mine && !cards.some(c => c.kind === 'draw' || c.kind === 'drawme') ? [{ id: 'more-draw', label: f(X.drawName, { name }), run: () => drawing.setOpen(drawing.day) }] : []),
    ...(five.today && !five.today.mine && !cards.some(c => c.kind === 'jinx') ? [{ id: 'more-jinx', label: J.name, run: () => setJinxOpen(jinxDay) }] : []),
    ...(!mine && !cards.some(c => c.kind === 'question') ? [{ id: 'more-question', label: a.todaysQuestion, run: () => onCompose(question) }] : []),
    { id: 'more-write', label: T.write, run: () => onCompose() },
  ];

  // ---------- The tickets ----------
  const stubs: Stub[] = [
    ...(night && (night.status === 'on' || (night.mine && !solo)) ? [{ id: night.id, when: whenText(night.starts_at, night.tz, tag), title: night.title, icon: artOf(night)[0], n: (view?.count ?? 0) + 1, half: night.status !== 'on', at: night.starts_at, night, open: () => setSheet('evening') }] : []),
    ...plans.filter(p => p.status === 'confirmed' && p.id !== night?.plan).flatMap(p => { const o = p.options.find(x => x.id === p.chosen_option); return o ? [{ id: p.id, when: whenText(o.starts_at, tz(), tag), title: p.title, icon: stickerFor(p.title), n: null, half: false, at: o.starts_at, open: () => setPlanOpen(p.id) }] : []; }),
  ];
  const past: Stub[] = (view?.past ?? []).map((p, i) => ({ id: p.starts_at, when: date(new Date(p.starts_at), { month: 'long', day: 'numeric', year: 'numeric', timeZone: p.tz }), title: p.title, icon: p.icon ?? stickerFor(p.title), n: (view?.count ?? 0) - i, half: false, loved: p.loved }));
  const soon = day ? bigDaySoon(day) : null, coming = stubs[0] ?? null;
  const strip = coming && <button type="button" onClick={coming.open} className="block w-full text-left" data-testid="ticket"><Ticket when={coming.when} title={coming.title} n={coming.n} stub={coming.half ? <span className="text-[13px] font-semibold leading-snug text-slate-500 [text-wrap:balance]">{f(C.waiting, { name })}</span> : undefined} /></button>;
  const moment = night && night.status === 'on' && them && !solo && !sawIt(night.id) && !sheet ? night : null;
  const [on, setOn] = useState<string | null>(null);
  useEffect(() => { if (moment) setOn(moment.id); }, [moment?.id]);

  // Once it's been seen, or put off, today's word is at the top of Home until midnight
  const todays = said.today?.slips.filter(s => s.day === said.day && s.plea !== 'not') ?? [], bar = said.today && (said.today.mine || !wanted || seen.has(`word:${said.day}`)) ? { word: said.today.mine ? said.entry?.[0] ?? null : null, n: [todays.filter(s => s.me).length, todays.filter(s => !s.me).length] as [number, number], onOpen: () => said.setOpen(true) } : null;
  const dayLine = day ? f(T.day, { n: num(day) }) : null, go = (w: 'left' | 'right') => deck.current?.go(w);
  const names = [me.name.split(' ')[0], them ? name : ''], headline = dayLine ?? (them ? names.join(' & ') : names[0]), wider = /[\u3040-\u9fff\uac00-\ud7af]/.test(headline) ? 1.1 : 1.03;
  const ending = done ? (soon ? (soon.days === 1 ? f(T.soonOne, { n: num(soon.day) }) : f(T.soon, { n: num(soon.day), d: num(soon.days) })) : null) : null;

  return (
    <div className="min-h-[100dvh] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-10 xl:gap-20 lg:pl-14 xl:pl-20 lg:pr-24 xl:pr-28 transition-[background-color] duration-500" style={{ background: floor }} data-testid="today">
      <header className="relative w-full max-w-[33rem] mx-auto px-6 pt-[max(1.35rem,env(safe-area-inset-top))] lg:max-w-none lg:p-0 lg:self-center">
        <div className="flex items-center justify-between h-[46px] pr-[58px] lg:pr-0">
          <button type="button" onClick={() => setDayOpen('count')} aria-label={dayLine ?? T.oneTitle} className="flex shrink-0 items-center" data-testid="open-day">
            {[me, ...(them ? [them] : [])].map((p, i) => <img key={i} src={p.avatar} alt="" className="w-[42px] h-[42px] lg:w-14 lg:h-14 rounded-full object-cover bg-white ring-[3px] ring-white" style={{ marginLeft: i ? -10 : 0, zIndex: 2 - i }} />)}
          </button>
          {bar && <WordBar {...bar} className="lg:hidden mx-2.5 flex-1 max-w-[13rem]" />}
          <button type="button" onClick={() => setSheet('tickets')} aria-label={T.tickets} title={T.tickets} className="relative shrink-0 w-11 h-11 flex items-center justify-center lg:hidden">
            <Big e="🎟️" size={36} />{stubs.length > 0 && <span className="absolute top-0.5 right-0 w-2.5 h-2.5 rounded-full bg-slate-900 ring-2" style={{ ['--tw-ring-color' as any]: floor }} />}
          </button>
        </div>
        {/* On one line when that leaves it large enough: what's under it needs the room. On a wide screen as large as its longest word allows. */}
        <div className="mt-2 lg:mt-7 [container-type:inline-size]"><h1 className="font-display text-slate-900 text-[length:min(clamp(2.4rem,13.2vw,3.25rem),max(2.1rem,calc((min(100vw,33rem)-3rem)/var(--w,6))))] lg:text-[length:min(clamp(4rem,8.2vw,7.6rem),calc(100cqw/var(--word,4)))] leading-[1.02] lg:leading-[.95] lg:!tracking-[-0.03em]" style={{ ['--w' as any]: (ems(headline) * wider).toFixed(2), ['--word' as any]: (Math.max(...phrases(headline, names).map((x, i, all) => ems(x.trim()) + (/^&/.test(all[i + 1]?.trim() ?? '') ? 1 : 0))) * wider).toFixed(2) }}>{dayLine ? <button type="button" onClick={() => setDayOpen('count')} className="text-left hover:opacity-80" data-testid="day-line"><Phrased text={headline} whole={names} /></button> : <Phrased text={headline} whole={names} />}</h1></div>
        {bar && <WordBar {...bar} className="max-lg:!hidden mt-7 !h-[3.4rem] !px-6 max-w-full" />}
        <div className="hidden lg:block mt-9 max-w-[26rem]">
          {strip ?? <p className="text-[19px] leading-relaxed text-slate-700 [text-wrap:pretty]">{view?.setup?.paused ? D.paused : view?.setup && !night ? (view.count ? D.next : D.searching) : T.noTickets}</p>}
          <div className="mt-5 flex items-center gap-6 text-[16px] font-semibold text-slate-900">
            <button type="button" onClick={() => setSheet('tickets')} className="h-11 inline-flex items-center gap-2 hover:opacity-70"><Emoji e="🎟️" size={22} />{T.tickets}</button>
            {view?.setup && <button type="button" onClick={() => setSheet('setup')} className="h-11 hover:opacity-70">{D.changeTitle}</button>}
          </div>
        </div>
      </header>

      <section className="w-full max-w-[33rem] mx-auto lg:max-w-none flex-1 lg:flex-none flex flex-col px-6 lg:px-0 pt-3 pb-[7.4rem] lg:py-10 lg:h-[100dvh] lg:max-h-[56rem] lg:justify-center" aria-label={T.today}>
        {!done ? <>
          <div className="relative flex-1 min-h-[19rem] max-h-[36rem] lg:max-h-[39rem]">
            {items.length > 0 ? <Deck ref={deck} items={items} hint={!seen.today.length && !seen.has('hinted')} className="absolute inset-0" />
              : <div className="absolute inset-0 rounded-[2.4rem] lg:rounded-[2.75rem] bg-white/80 animate-pulse" aria-hidden="true" />}
          </div>
          <div className="pt-[2.35rem] lg:pt-10">
            {first && !first.bare ? <DeckButtons item={first} go={go} busy={busy || d.busy} /> : <div className="h-[3.625rem]" />}
            <div className="h-11 -mb-2 flex items-center justify-center">
              {first?.third && <button type="button" disabled={d.busy} onClick={first.third.run} className="h-11 px-5 text-[15px] font-semibold text-slate-700 hover:text-slate-900">{first.third.label}</button>}
            </div>
            {d.note && <p role="status" className="text-center text-[14.5px] leading-snug text-slate-700">{d.note}</p>}
          </div>
        </> : (
          <div className="flex-1 lg:flex-none flex flex-col" data-testid="deck-done">
            <button type="button" onClick={kissNow} aria-label={live ? FA.cta : named ? f(KI.cta[nth], { name }) : KI.ctaOne[nth]} className="relative block w-full flex-1 min-h-[21rem] max-h-[36rem] lg:max-h-none lg:flex-none lg:h-[min(39rem,62dvh)] rounded-[2.4rem] lg:rounded-[2.75rem] overflow-hidden kiss-last" data-testid="kiss-last">
              <KissFace tones={live ? farTones : tones} names={named ? [who.me.name, name] : null} act={act} head={live ? FA.page.ask : undefined} song={live ? FA.page.askB : songNext} hung={hungToday} owed={live ? undefined : K.x?.owed} me={me.id} far={live ? K.x?.days ?? 0 : undefined} />
            </button>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => (hungToday ? kissNow() : onStory())} className="deck-btn bg-white text-slate-900 hover:bg-slate-50">{hungToday ? KI.again : T.story}</button>
              <button type="button" onClick={() => (hungToday ? onStory() : kissNow())} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="kiss-go">{hungToday ? T.story : live ? FA.cta : named ? f(KI.cta[nth], { name }) : KI.ctaOne[nth]}</button>
            </div>
            {/* What wasn't today's is still here for whoever wants more of it */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5" data-testid="more-today">
              {more.map(m => <button key={m.label} type="button" onClick={m.run} className="h-11 text-[16px] font-semibold text-slate-900 hover:opacity-65" data-testid={m.id}>{m.label}</button>)}
              {seen.today.length > 0 && <button type="button" onClick={() => back(null)} className="h-11 text-[16px] font-semibold text-slate-600 hover:text-slate-900">{T.again}</button>}
            </div>
            {ending ? <button type="button" onClick={() => setDayOpen('coming')} className="mt-1 min-h-[2.75rem] text-center text-[16.5px] font-semibold leading-[1.45] text-slate-900 underline underline-offset-4 [text-wrap:balance] hover:opacity-65" data-testid="day-soon">{ending}</button> : hungToday && <p className="mt-1 text-center text-[16.5px] leading-[1.45] text-slate-700 [text-wrap:balance]">{them ? f(T.be, { name }) : T.alone}</p>}
            {/* The next one is at a moment nobody knows, and this phone couldn't say so yet */}
            {them && (bell.state === 'off' || bell.state === 'needs-install') && <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[16px] text-slate-700">{KI.every}<button type="button" onClick={() => setRinging(true)} className="h-11 font-semibold text-slate-900 underline underline-offset-4 hover:opacity-65" data-testid="ring">{KI.ring}</button></p>}
            {strip && <div className="lg:hidden mt-5 w-full max-w-[24rem] mx-auto">{strip}</div>}
          </div>
        )}
        {approvals && <div className="mt-4 empty:hidden">{approvals}</div>}
      </section>

      {said.open && who.them && <React.Suspense fallback={<div className="fixed inset-0 z-[115] bg-[#0b0b0c]" />}><InOwn><WordDay me={who.me} them={who.them} ours={said} onPay={() => { said.setOpen(false); K.setOpen(true); }} onClose={() => said.setOpen(false)} /></InOwn></React.Suspense>}
      {drawing.open && who.them && <React.Suspense fallback={<div className="fixed inset-0 z-[115]" style={{ background: rooms.mine.bg }} />}><Daily key={drawing.open} me={who.me} them={who.them} day={drawing.open} now={drawing.open === drawing.day ? drawing.today : drawing.before} onState={x => drawing.put(drawing.open!, x)} onClose={() => drawing.setOpen(null)} onMuseum={() => { drawing.setOpen(null); onStory(); }} /></React.Suspense>}
      {K.open && <React.Suspense fallback={<div className="fixed inset-0 z-[125]" style={{ background: `linear-gradient(90deg, ${tones[0].ground} 50%, ${tones[1].ground} 50%)` }} />}><KissDay me={who.me} them={who.them} theirName={named ? name : ''} kiss={K} onClose={() => K.setOpen(false)} /></React.Suspense>}
      {ringing && bell.state && <Bell tones={tones} name={name} state={bell.state} onState={bell.set} onClose={() => setRinging(false)} />}
      {jinxOpen && them && themId && <Jinx me={{ ...me, name: me.name.split(' ')[0], color: colors.mine }} them={{ id: themId, name, avatar: them.avatar, color: colors.theirs }} day={jinxOpen} now={jinxOpen === jinxDay ? five.today : five.before} say={say} onClose={() => setJinxOpen(null)}
        onState={x => { setFive(v => (jinxOpen === jinxDay ? { ...v, today: x } : { ...v, before: x })); if (x.theirs) gone(`jinxed:${jinxOpen}`); }} />}
      {sheet === 'setup' && view && <DateSetup me={me.id} view={view} name={name} onClose={() => setSheet(null)} onDone={v => { setSheet(null); d.put(v); }} />}
      {sheet === 'evening' && <Sheet title={D.yours} heading={false} flush bg={night?.status === 'on' ? '#e1f0f5' : '#fdeaf5'} onClose={() => setSheet(null)} testid="evening"><DateNight me={me} them={them} theirName={partnerName} onWrite={p => { setSheet(null); onCompose(p); }} d={d} tight /></Sheet>}
      {sheet === 'tickets' && <Tickets coming={stubs} past={past} count={view?.count ?? 0} name={name} onClose={() => setSheet(null)} onSetup={view ? () => setSheet('setup') : undefined} started={!!view?.setup} season={sellable && view ? { n: view.pay.season, year: view.pay.year, month: view.pay.month, each: view.pay.each, state: d.pay, buy: every => void d.checkout(every) } : null} />}
      {dayOpen && <React.Suspense fallback={<div className="fixed inset-0 z-[125]" style={{ background: COLORS.sky.bg }} />}><DayAhead me={me.name.split(' ')[0]} them={named ? name : null} one={dayOne} first={dayOpen === 'count' ? undefined : dayOpen} letters={them && themId ? od.letters : null} book={{ kept: od.book, keep: od.keepBook, again: od.bookAgain }} onDayOne={async v => { const x = localDate(v); return x ? onDayOne(x) : false; }} onAsk={onAsk} onClose={() => setDayOpen(null)}
        ever={view?.pay.on && view.pay.ever && view.pay.every !== 'ever' && !isNative() ? { price: view.pay.ever, buy: () => void d.checkout('ever') } : null}
        table={{ read: () => dinnerOf(facts), save: onDinner }} on={stubs.flatMap(s => (s.half || !s.at ? [] : [{ id: s.id, date: dateKey(new Date(s.at)), title: s.title, when: s.when, open: () => { setDayOpen(null); s.open?.(); } }]))} /></React.Suspense>}
      {missing && <MissWhy onSay={od.said} onClose={(said, sent) => { setMissing(false); if (said) gone('miss:it'); if (sent) say(O.thanks); }} />}
      {talking && od.back && <React.Suspense fallback={null}><Talk said={od.back} name={me.name.split(' ')[0]} onSay={od.answered} onClose={sent => { const id = `back:${lastOf(od.back!)}`; setTalking(false); void od.answered(null); gone(id); if (sent) say(O.thanks); }} /></React.Suspense>}
      {planOpen && <Sheet title={T.tickets} heading={false} onClose={() => setPlanOpen(null)}><div className="pt-6"><PlanCard planId={planOpen} partnerName={name} onChanged={() => { setTick(t => t + 1); }} /></div></Sheet>}
      {on && night && night.id === on && night.status === 'on' && them && <ItsOn night={night} no={(view?.count ?? 0) + 1} me={me} them={them} name={name} onClose={() => setOn(null)} onSee={() => { setOn(null); setSheet('evening'); }} onCall={() => { d.call(); setOn(null); setSheet('evening'); }} />}
    </div>
  );
};

export default Today;
