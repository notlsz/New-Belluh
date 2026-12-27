// The tools that came on December 27, 2026, when she was put forty things couples ask and could do nine (scripts/bella-exam.mjs): what she
// sees, what she's told about it, and what her calls are held to. abilities.ts does the work. Pure, tested in Node.

const str = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');

export const MORE_TOOLS = [
  {
    name: 'look_back',
    description: "Search ALL of their journal, notes, plans and dates, years back, not only the last pages you are shown. Always first for anything about their past: 'what was that place', 'when did we', 'how many times', 'did we ever', 'a year ago today', 'what did he say he wanted'.",
    parameters: { type: 'OBJECT', properties: {
      words: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Two to six single words to look for, in the language their JOURNAL is written in (not the language they ask in), with other words for the same thing: ["Rome", "restaurant", "trattoria", "orange"]. Leave out for a stretch of time alone.' },
      from: { type: 'STRING', description: 'From when: YYYY, YYYY-MM or YYYY-MM-DD. For "a year ago today", three days before that day.' },
      to: { type: 'STRING', description: 'Until when, the same way. For "a year ago today", three days after that day.' },
      who: { type: 'STRING', description: 'me (written by the person you talk with) or them (by their partner). Leave out for both.' },
    } },
  },
  {
    name: 'look_outside',
    description: 'The weather and the light where they are or are going: rain, warmth and wind for up to nine days ahead, sunrise and sunset for any day. Always first when weather, rain, sunset or what to wear matters. You cannot know these otherwise.',
    parameters: { type: 'OBJECT', properties: {
      place: { type: 'STRING', description: 'City, with the neighborhood if you know it, from what you know about them' },
      days: { type: 'ARRAY', items: { type: 'STRING' }, description: 'The days, as YYYY-MM-DD. Leave out for today.' },
    } },
  },
  {
    name: 'read_link',
    description: 'Open a link they sent and read the page: an event, a restaurant, a hotel, a recipe, an article. Always first when their message has a link.',
    parameters: { type: 'OBJECT', properties: { url: { type: 'STRING', description: 'The link, exactly as they sent it' } }, required: ['url'] },
  },
  {
    name: 'look_up',
    description: 'Look something up in a travel guide and an encyclopedia: a town, an island, a museum, a film, a holiday, a word. Use it when they ask about something you are not certain of.',
    parameters: { type: 'OBJECT', properties: { about: { type: 'STRING', description: 'The name of it, e.g. "Naoshima"' }, place: { type: 'BOOLEAN', description: 'true when it is somewhere to go' } }, required: ['about'] },
  },
  {
    name: 'when_free',
    description: 'Find the evenings when both of them are free, from their calendars, their plans and the evenings that suit each of them. First for "when are we both free" and before you propose a time.',
    parameters: { type: 'OBJECT', properties: { from: { type: 'STRING', description: 'YYYY-MM-DD, today if left out' }, to: { type: 'STRING', description: 'YYYY-MM-DD, two weeks on if left out' } } },
  },
  {
    name: 'take_time',
    description: 'Call this first when they ask for something with several parts: a whole day or evening planned, a weekend, a trip day by day, a birthday or anniversary taken care of. It gives you more time and more steps. Not for a single question or a single task.',
    parameters: { type: 'OBJECT', properties: { goal: { type: 'STRING', description: 'What they want in the end, in a few words' }, parts: { type: 'ARRAY', items: { type: 'STRING' }, description: 'The three to six things you will find out or get ready, in order' } }, required: ['goal', 'parts'] },
  },
  {
    name: 'lay_out',
    description: 'Lay out a day, an evening or a trip you have planned, part by part, as a card they can keep and send to their partner to say yes to. Use real places you found with find_spots, in an order that can be walked, with times that fit the opening hours, the weather and the light. The last step of planning a day.',
    parameters: { type: 'OBJECT', properties: {
      title: { type: 'STRING', description: 'Short, in their language: "A rainy Saturday"' }, day: { type: 'STRING', description: 'YYYY-MM-DD, the first day' },
      parts: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
        at: { type: 'STRING', description: 'HH:mm, 24-hour' }, day: { type: 'STRING', description: 'YYYY-MM-DD, only if the plan runs over several days' }, what: { type: 'STRING', description: 'What they do: "Pastries at Tartine"' },
        place: { type: 'STRING', description: 'The place, exactly as find_spots named it' }, why: { type: 'STRING', description: 'A few words that make it theirs, or what to know' }, emoji: { type: 'STRING', description: 'One emoji' },
      }, required: ['at', 'what'] } },
    }, required: ['title', 'day', 'parts'] },
  },
  {
    name: 'do_later',
    description: "Set something you will do by yourself later, or again and again: 'every Sunday ask me what I'm grateful for', 'remind me on the first of every month', 'if it looks like rain on Saturday tell me on Friday and find something indoors'. Everything that repeats goes here, and everything with an if. It repeats only if they said so. For one plain reminder at one time, use remind_me.",
    parameters: { type: 'OBJECT', properties: {
      title: { type: 'STRING', description: 'What it is, short, in their words' }, at: { type: 'STRING', description: 'The first time, their local time, YYYY-MM-DDTHH:mm' },
      every: { type: 'STRING', description: 'day, weekday, week, two_weeks, month or year, if it repeats' }, until: { type: 'STRING', description: 'YYYY-MM-DD, if it ends' },
      say: { type: 'STRING', description: 'For a plain reminder: the words to send them, in their language' },
      todo: { type: 'STRING', description: 'For anything more: what you will do or find out then, as an instruction to yourself with the places, days and names it needs' },
      only_if: { type: 'STRING', description: 'The condition, if there is one: "it looks like rain in San Francisco on 2027-01-02". You check it then and stay quiet if it is not so.' },
    }, required: ['title', 'at'] },
  },
  {
    name: 'stop_doing',
    description: "Stop something you do for them again and again, or a reminder: 'stop asking me that on Sundays', 'forget the rent reminder'.",
    parameters: { type: 'OBJECT', properties: { which: { type: 'STRING', description: 'Which one, in a few words' }, all: { type: 'BOOLEAN', description: 'true only if they say all of them' } }, required: ['which'] },
  },
  {
    name: 'settle',
    description: "Help the two of them decide when they can't agree or don't know: what to eat, what to watch, where to go, a name for the cat or the baby, a color for the wall. You deal three to ten real cards. They swipe theirs, their partner gets the same ones the moment they begin, each swipes alone, and only what both want comes out. For food or places tonight, find real ones first with find_spots.",
    parameters: { type: 'OBJECT', properties: {
      question: { type: 'STRING', description: 'Short, in their language: "What do we eat tonight?"' },
      options: { type: 'ARRAY', items: { type: 'OBJECT', properties: { title: { type: 'STRING' }, line: { type: 'STRING', description: 'A few words on why or what it is, in their language. For a place you found: only what you were shown about it (what it is, which street, how late), never how good the food is' }, emoji: { type: 'STRING', description: 'One emoji that shows it' } }, required: ['title', 'emoji'] }, description: 'Different from each other, from what they both like, never what one of them cannot have' },
      one: { type: 'BOOLEAN', description: 'true when one answer is enough (dinner tonight), false when they want every match (names)' },
    }, required: ['question', 'options'] },
  },
  {
    name: 'in_app',
    description: "Work the Belluh app for them. open: home, journal, write, museum (their kisses and drawings), kiss, afar (for two who aren't in one room right now: a thumb each on two phones, holding on), song (play their song), word (today's word game), picks (five picks), draw (draw each other), date (their standing date), dates (saved dates), map, goals, activity (what you did and have going), memory (what you remember), afterglow, colors, calendar, notifications, settings, invite. color: change the color they wear.",
    parameters: { type: 'OBJECT', properties: { open: { type: 'STRING', description: 'Which place to open' }, color: { type: 'STRING', description: 'mint, sage, matcha, pistachio (greens), sky, blueberry, soda, seafoam (blues), lavender, ube, periwinkle (purples), ballet, rose, bubblegum, candyfloss (pinks), strawberry, grapefruit (reds), peach, apricot (oranges), butter, lemon, vanilla (yellows), oat, cloud, or a hue from 0 to 359; none for no color' } } },
  },
  {
    name: 'undo',
    description: "Take back something you did for them in the last day: 'undo that', 'no, take it back', 'I didn't mean to save that'.",
    parameters: { type: 'OBJECT', properties: { which: { type: 'STRING', description: 'Which one, only if it is not the last thing you did' } } },
  },
];

/** What she can open in Belluh; the app says the same (src/lib/open.ts), and tests/moretools.test.ts holds them together */
export const PLACES = ['home', 'journal', 'write', 'museum', 'map', 'kiss', 'afar', 'song', 'word', 'picks', 'draw', 'date', 'colors', 'goals', 'activity', 'memory', 'calendar', 'notifications', 'settings', 'invite', 'afterglow', 'dates'] as const;

export type MoreName = 'look_back' | 'look_outside' | 'read_link' | 'look_up' | 'when_free' | 'take_time' | 'lay_out' | 'do_later' | 'stop_doing' | 'settle' | 'in_app' | 'undo';
export const MORE_NAMES: readonly string[] = MORE_TOOLS.map(t => t.name);

/** What she's told about them, next to what she's told about the others (agent.ts, systemPrompt) */
export const LOOK_FIRST = (me: string, partner: string, writes: string | null = null) => `Look before you say (this matters more than being quick)
- You are shown only the last pages of their journal. Anything about their past (what was that place, when did we, how many times, did we ever, a year ago today, what ${partner} once said) needs look_back first, every time. Then answer with the date and their own words. If it isn't there, say you can't find it. Never make up a memory, a date, a name or a number.${writes ? ` Their journal is written in ${writes}: look for words in ${writes}, whatever language they ask you in.` : ''}
- You can't see the weather, the sky, a web page or ${partner}'s day from here. Rain, warmth, sunset: look_outside. A link in the message: read_link. When both are free: when_free. A place or a thing you aren't certain of: look_up. If a look fails, say so plainly; never fill it in.
- Looks that don't depend on each other go out together, in the same turn.
- What you said you would do has to be done by a tool that can do it: remind_me comes once, do_later comes again.`;
export const MORE_ACTIONS = (me: string, partner: string) => `- take_time and lay_out: for something with several parts, take_time first. Then do the parts: the weather and the light (look_outside), what they liked before (look_back), when they're free (when_free), real places close to each other (find_spots), and for a birthday or anniversary the gift, the table, the card and the reminders. A day or an evening ends with lay_out. ${partner} hears nothing of it until ${me} taps to ask.
- do_later: whatever repeats, and whatever has an if in it. Say back what you'll do and when. stop_doing ends it.
- settle: when they can't agree or say "I don't know, you pick". Don't argue for one; deal the cards. ${partner}'s swipes are ${partner}'s: you never say who turned what down, and you don't guess.
- in_app: when they want to see, hear or open something in Belluh, or change how it looks. "Show me our longest kiss" opens the museum, "play our song" the song, "today's word" the word: open it and answer in the same turn. When they miss each other and are apart, afar is there: offer it once, lightly, and open it if they say yes. You are never told today's word, so say it's a secret until they look.
- undo: when they take something back. What you did shows an Undo under your reply too.`;

// ---------- Her calls, held to something ----------

export interface Part {
  at: string; day: string; what: string; place: string | null; why: string | null; emoji: string; map: string | null;
  /** Minutes on foot from the part before, when both are places she found */
  walk?: number;
}
export interface DayCard { title: string; day: string; parts: Part[] }
const EMOJI = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*/u;
const KIND: [RegExp, string][] = [[/coffee|café|cafe|breakfast|brunch|pastr|bak/i, '☕'], [/dinner|lunch|eat|restaurant|noodle|ramen|pizza|taco/i, '🍽️'], [/museum|gallery|art/i, '🖼️'], [/park|garden|walk|hike|beach/i, '🌳'], [/bar|wine|drink|cocktail/i, '🍷'], [/film|movie|cinema|show|concert/i, '🎟️'], [/home|bed|sleep/i, '🏠']];

/** A day she has laid out: two to ten parts, in the order of the clock, with the map of each place she really found. */
export function readDay(raw: Record<string, unknown>, today: string, maps: Record<string, string> = {}, key: (s: string) => string = s => s): DayCard | string {
  const title = str(raw.title, 60), day = str(raw.day, 10);
  if (title.length < 2) return 'Give it a short title.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < today) return 'day is YYYY-MM-DD, today or later.';
  const parts: Part[] = [];
  for (const p of (Array.isArray(raw.parts) ? raw.parts : []) as Record<string, unknown>[]) {
    const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(str(p?.at, 5)), what = str(p?.what, 80); if (!m || what.length < 2) continue;
    const place = str(p.place, 60) || null, d = str(p.day, 10), found = place ? maps[key(place)] ?? null : Object.entries(maps).find(([k]) => k.length > 3 && key(what).includes(k))?.[1] ?? null;
    parts.push({ at: `${m[1].padStart(2, '0')}:${m[2]}`, day: /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= day ? d : day, what: what.replace(EMOJI, '').trim() || what, place, why: str(p.why, 120) || null, emoji: EMOJI.exec(str(p.emoji, 16))?.[0] ?? KIND.find(([re]) => re.test(what))?.[1] ?? '✨', map: found });
    if (parts.length >= 10) break;
  }
  if (parts.length < 2) return 'parts are two to ten, each with at (HH:mm) and what.';
  // After midnight belongs to the evening before it, so a night out stays in order
  const order = (p: Part) => `${p.day}T${+p.at.slice(0, 2) < 4 ? `${+p.at.slice(0, 2) + 24}${p.at.slice(2)}` : p.at}`;
  return { title, day, parts: parts.sort((a, b) => order(a).localeCompare(order(b))) };
}

/** A small model writes this year on a day that has passed ("January 14", said in December). It means the one to come. */
export function ahead(args: Record<string, unknown>, today: string): Record<string, unknown> {
  const fix = (v: unknown): unknown => {
    const m = typeof v === 'string' ? /^(\d{4})(-\d{2}-\d{2})(T.*)?$/.exec(v.trim()) : null; if (!m || `${m[1]}${m[2]}` >= today) return v;
    const next = `${+m[1] + 1}${m[2]}`, days = (Date.parse(`${next}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000; return days >= 0 && days < 330 && (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${m[1]}${m[2]}T00:00:00Z`)) / 86_400_000 > 30 ? `${next}${m[3] ?? ''}` : v;
  };
  const walk = (x: unknown): unknown => (Array.isArray(x) ? x.map(walk) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) : fix(x));
  return walk(args) as Record<string, unknown>;
}

/** Which of her calls make sense at all; the rest is checked by whoever does it (story.ts, errands.ts, settle.ts…) */
export function checkMore(name: string, a: Record<string, unknown>): { name: MoreName; args: Record<string, unknown> } | null {
  const ok = { read_link: () => str(a.url, 1500).length > 5, look_up: () => str(a.about, 120).length > 1, take_time: () => str(a.goal, 200).length > 1, lay_out: () => Array.isArray(a.parts), do_later: () => str(a.title, 90).length > 1 && str(a.at, 20).length > 9, settle: () => Array.isArray(a.options), stop_doing: () => str(a.which, 160).length > 0 || a.all === true } as Record<string, () => boolean>;
  return MORE_NAMES.includes(name) && (ok[name]?.() ?? true) ? { name: name as MoreName, args: a } : null;
}

/** What it was about, for the list of what she did and the line that shows while she does it. Never what one of them would rather keep to themselves. */
export function moreDetail(name: string, a: Record<string, unknown>): string | null {
  const list = (x: unknown) => (Array.isArray(x) ? x.map(v => str(v, 40)).filter(Boolean).slice(0, 4).join(', ') : str(x, 80));
  switch (name) {
    case 'look_back': return list(a.words) || [str(a.from, 10), str(a.to, 10)].filter(Boolean).join(' – ').replace(' – ', ' to ') || null;
    case 'look_outside': return str(a.place, 60) || null;
    case 'read_link': { try { return new URL(str(a.url, 1500)).hostname.replace(/^www\./, ''); } catch { return null; } }
    case 'look_up': return str(a.about, 80) || null;
    case 'take_time': return str(a.goal, 120) || null;
    case 'lay_out': case 'do_later': return str(a.title, 90) || null;
    case 'stop_doing': case 'undo': return str(a.which, 90) || null;
    case 'settle': return str(a.question, 90) || null;
    case 'in_app': return str(a.open, 20) || str(a.color, 20) || null;
    default: return null;
  }
}
/** When she did it but found no words for it */
export const MORE_DID: Record<string, string> = {
  look_back: 'I went back through your pages. What I found is right below.', look_outside: 'I looked at the sky for you.', lay_out: "It's all laid out below.", do_later: "It's set. I'll do it when the time comes.",
  stop_doing: "Stopped. You won't hear about it again.", settle: "The cards are dealt. Swipe yours, and only what you both want comes out.", in_app: 'There you go.', undo: 'Taken back.',
};
