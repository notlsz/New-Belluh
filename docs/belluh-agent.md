# Belluh agent

Belluh is the same Belluh tab, now with a memory and the ability to act. It is built to feel like part of the journal, not a separate chatbot.

## What it does

- **One ongoing conversation per person.** It reads your entries and the entries your partner shares, plus your saved dates and what it remembers about you. Conversations persist across devices.
- **Goes back through everything, looks outside, does big jobs in steps, keeps doing things, works the app, and takes it back:** "What she can do by herself", below.
- **Remembers, and forgets on request.** When you tell it something lasting ("Dan needs ten minutes after work"), it saves it. Tap **Memory** in the Belluh tab to see everything it keeps and delete any of it, or say "forget that".
- **Their day and their clock.** Everything that carries a date reaches her as the day it was where they are (`dayOf`), and the last thing she reads is the time there, with today's and tomorrow's date for her tools (`rightNow`, in `_shared/agent.ts`). Never give her a date cut from a timestamp: that's London's day, and on an American evening it's already tomorrow.
- **What she says is done is done.** A small model now and then says "I've set that" without having set it (2 of 24 times, December 24, 2026). When no tool worked in a turn and her words say something was saved, set or sent (`saysDone`, in nine languages), she's told so before anyone reads it, and does it; if she only repeats it, she's given nothing but the tools that are for that person alone (`chatWithTools`). The same reminder asked for twice is one reminder.
- **Quick, or somebody else.** One model is asked, the next as well after a second and a half; an empty answer is asked for again; after nine seconds everybody is asked once more. Nobody waits half a minute to be told nothing. What she knows is gathered in one go before she's asked (`buildSystem`).
- **She answers first, and writes when asked.** Telling her about an evening isn't asking her to put it in the journal: she answers like a friend, and offers.
- **Dates, exactly like WhatsApp.** Tell Belluh a date in the app or text it on WhatsApp; both save to the same list. In the app you can also ask what it remembers (with when you told it), remove one, or pause reminders. Reminders arrive in the Belluh tab a week before and on the day, and on WhatsApp too if it's connected.
- **Sees your photos.** When you add a photo to an entry, or send one in the Belluh chat, Belluh looks at it. Only photos in your own private folder are ever sent to it.
- **Notifications.** Turn them on per device in Me → Settings: plans and notes from your partner, answers to your plans, Sunday's suggestion, Wednesday's check-in and date reminders. Messages are end-to-end encrypted to the browser (Web Push with Belluh's own VAPID key, made on first use and kept server-side). On iPhone, add Belluh to the Home Screen first.
- **Lives where you are, not in a chat tab.** Home is one deck a day for the two of you (docs/deck.md), and what Bella has to say is cards in it: an offer, a plan to pick, how last night went, a reminder, her word on what you just wrote. Her reply to an entry also sits under that entry in Our story, and talking to her opens as a panel over Home (Memory and Mediate inside). With a partner connected, the tab bar's Belluh tab is **Us**: the two of you and Belluh. It opens to your own thread when a note or something from Belluh is waiting. Notifications open Home with the panel up.
- **Carries notes to your partner, with your approval.** Ask it to help you say something to your partner; it drafts the note in your voice and shows **Send to Dan / Don't send**. Nothing is sent until you tap Send. Your partner sees it in their Belluh tab as "From Maya, via Belluh", with a pink dot on the tab.
- **Replies after you write, when it has something to add.** After you save an entry, her word on it is a card in the day's deck, linking it to something earlier or asking one question. If it has nothing specific to say, it stays quiet.
- **Does things, not just suggests (and asks before anything that reaches your partner or costs money).**
  - **Reminders it sends itself:** "remind me to call his mom Sunday at 5" and it does, in the app, as a notification and by text.
  - **A table, ready to book:** for any dinner or drinks plan it prepares OpenTable (time and party size filled in) and Maps links. You finish the booking with one tap; it never claims something is booked.
  - **Gift ideas:** one to three, from things your partner said they love or wished for, each a link to buy.
  - **Your words in your journal:** text it how last night went and say "journal this"; it saves your own words as a private entry (only your words: anything you didn't say is refused).
- **The museum's word** (docs/draw-me.md) isn't hers: "Maya has drawn you", "It's ready", "Maya bought it", and at eight in the evening that a frame
  is still empty, to two who aren't told "Now." that day. A notification only, never a text, once each, between eight and ten, in words written by hand (`_shared/drawwords.ts`, `drawtell.ts`).
- **"Now."** (docs/kiss.md) isn't hers: once a day, on both phones at once, one word and whom to find (`_shared/kisscall.ts`, `kisswords.ts`). On a day one of them told her about a fight, it doesn't go out.
- **Comes to you.** A job runs every 5 minutes (`belluh-nudges`) and, in the daytime, Belluh reaches out on its own, each at most once:
- **The word of the day's word** (docs/dont-say-it.md) isn't hers either: "Maya caught you", "Maya has seen today's word", and at eight in the morning "Today's word is out", only
  to two who've been playing. Never the word, never what was said (`_shared/wordpush.ts`, `wordtell.ts`).
  - 10 to 14 days before a birthday or anniversary with nothing planned, it offers to plan it, in one line drawn from your journal. **Help me plan it** (or texting PLAN IT) runs it like a request; **Not now** closes it.
  - A plan your partner proposed that you haven't answered in 36 hours gets one nudge, with the times.
  - The morning after a plan you made together: "How was it?", with **Write about it**.
  - When the two of you have gone quiet, one of you hears it, lightly, early in the evening: "It's been quieter in here than usual for the two of you. No reason needed. Want me to find one small thing for you and Dan this week?" The other isn't told anything: they just get asked out. Details below.
  These are cards on Home with their buttons, in the Belluh tab, as notifications and by text. Pausing reminders pauses them too.
- **The standing date.** One evening, every week, two weeks or month, that neither of them had to plan. It's the first card on Home, what Duo is for (docs/payments.md), and the only thing Bella plans without being asked.
  - **Set up once:** where they go out, which evenings, how often, the hour, what they like to spend, and anything to avoid, which only Bella knows. The other one says which evenings suit them, later, in one tap. Where they go out is one thing for both, whoever changes it; two cities is two.
  - **About four days ahead** she has one whole evening: real places from Belluh's own map (docs/map.md) that are open then, a second stop within a short walk, what it comes to, why it suits these two (only from what both have shared), and a question for them to ask each other. The model picks from a numbered list and can't name a place that isn't on it. If no model answers, a plain evening from the map alone goes out.
  - **Each of them answers:** I'm in, Another idea (cheaper, closer, at home, something new), Not this week. Two yeses and it's on, and a ticket prints for each of them: both calendars, a table to book or have Bella ring, one word on the day, "How was it?" the morning after. By text the same: IN, ANOTHER, NOT THIS WEEK.
  - **Who hears what:** whoever set it up sees the first one on the screen. The other hears once there's a yes to go with it, or the next day. One nudge at most, and only when the other is already in. Only in the daytime, on the reader's own clock. "Not this week" never says why, and means next week, whatever the rhythm.
  - **When something changes** (the place, the hour, the day), the evening it replaces never counts as one they had, turned down or ignored, and whoever had heard of it hears what it became. A table still booked for an evening that's off is said once.
  - **Two cities:** the hour that's kindest to whoever has it worse, a place near each, each in their own language with their own place first.
  - **Before a partner has joined,** the date is the invitation. The link shows the day and the title, never where. Their "I'm in" there counts once they've joined.
  - **She stops by herself:** three ideas in a row that nobody answered, and it's paused. When either has written about fear, violence or a crisis lately, nothing goes out and nothing says so.
  - Code: `_shared/dates.ts` (which evening, which places, the prompt and what's kept of the answer), `datewords.ts` (every line she sends, by hand, in 11 languages), `datesdb.ts` (reads, writes, sends), `src/components/dates/` and `src/components/deck/` (the app). Tests: `tests/dates.test.ts`, `tests/e2e/dates.e2e.test.mjs`, and in a browser `tests/e2e/dates.app.e2e.mjs`.
  - Left out on purpose: the weather (an evening is picked four days ahead; ask her and she looks) and ratings (OpenStreetMap has none, so how good a place is leans on what the model knows).
- **Notices when you've gone quiet, before you do.** Couples rarely decide to drift; the small things stop and nobody marks the day. Bella knows a couple's own rhythm (how many days a week they normally leave each other something both can see) and speaks up when it has clearly gone.
  - **When:** two weeks in a row at a third of their usual or less, after at least a month together with a real habit from both of them. People who set her to More hear after one week. A couple whose usual is quiet, or who stopped using Belluh, hear nothing. Days are counted, not things, and never private entries.
  - **Who:** one of the two. Whoever planned something last gets the night off. The other is asked only if the first says not now, or nothing for three days, and never after a yes.
  - **How often:** once a month at most, six weeks after a "not now", four months after two. Nothing when a plan is already ahead, when she wrote to them that day, or at Quiet.
  - **What she never does:** name who went quiet, count, guess why, or blame (checked on the model's line; a plain one goes out otherwise).
  - **When she must stay silent:** either of them has written anything that signals fear, violence or a crisis in the last four months. "Spend more time together" is the wrong thing to say then. Neither is told that she held back.
  - Rules in `supabase/functions/_shared/quiet.ts` (tests: `tests/quiet.test.ts`), the counting in the `couple_days` database function, the sending in `belluh-nudges`, all of it against real Postgres in `tests/e2e/quiet.e2e.test.mjs`.
- **A weekly loop.**
  - **Sunday morning:** each of you gets a short private insight in the Belluh tab, and you share one small thing to try together that week. The suggestion is written only from entries you both chose to share, because both of you see it.
  - **Wednesday evening:** a one-tap check-in for whoever hasn't answered.
  - **The next Sunday:** the suggestion builds on how it went, and goes lighter if you skipped.

  The shared suggestion is also a card on Home, answered with one swipe. There's nothing to set up: the app saves your time zone when it opens, and Belluh only writes to people who've journaled in the last two weeks.
- **Us: one thread for both of you and Belluh.** In the Belluh tab, switch from Just you to Us. You, your partner and Belluh talk together; Belluh answers when asked (or named), can plan right in the thread, and your partner picks the time there. In Us, Belluh only gets what both of you can see: shared entries, the facts you both wrote, plans and the weekly loop. Never anyone's private entries, one-to-one memories or notes, and a daily answer only once you've both answered. Only the server writes the thread, so every message belongs to a real, connected couple.
- **Text it, too.** Connect Telegram, WhatsApp or SMS in Me → Settings and texting Belluh is the same Belluh: same thread, memory and tools. Plans and notes from your partner arrive on your phone; reply 1/2/3 to pick a time, SEND to send a note Belluh drafted, DID IT for the weekly check-in. See `docs/whatsapp-occasions.md`.
- **Plans things with your partner.** Ask "plan a dinner with Dan this week" and Belluh proposes up to three times (from what it knows: your entries, dates, and what's coming up), sends them to your partner as a card, and your partner picks one with a tap or says none work. The confirmed plan becomes a date for both of you with reminders, appears on Home, in **Our weeks**, and in your own calendar (one tap for Google, an .ics for Apple or Outlook, or a private subscription link in Me → Settings that keeps all plans and dates in sync). Belluh knows what you've planned next time either of you talks to it.
- **Mediate Conflict** still works; it now helps find words and can turn them into a note to send.

## Privacy rules (enforced on the server, unit-tested)

- Belluh only ever loads your own entries and your connected partner's **shared** entries. Your partner's private entries are never fetched, so they can't leak into an answer or a note.
- One exception, for safety, and it never reaches Bella: before she nudges a couple who have gone quiet, the server checks both people's words for signs of fear, violence or a crisis, as a yes or no. The text goes to no model, into no message and into no log, and the only effect is that she says nothing to either of them.
- Your own private entries are labelled for Belluh so it doesn't pass them on unless you ask.
- Notes go only to a connected partner. Memories, the conversation and notes are visible only to their owners (and a note to its sender and recipient).
- The Gemini key lives in Supabase secrets, not in the browser.

## What she can do by herself (December 27, 2026)

Asked for on December 26: "Make agent also 100,000x more capable." Before anything was built she was put forty things couples ask (`scripts/bella-exam.mjs`, against the real model): she could do **nine**. For most of the rest she made something up: a memory that isn't in the
journal, tomorrow's weather, a reminder she never set. The same forty, a day of mending later: **40** (33 at first, and each one she missed was looked at). They were written before she could do any of it and are checked by a rule, not by another model. But she was mended by exactly these, so she'll know less about what nobody has asked yet: add to them what real people ask and she can't.

| What | How | Where |
|---|---|---|
| **Goes back through everything** ("what was that place with the orange tree") | all pages, notes, plans, evenings and dates of both that she may see, years back, by word and by day; what she finds is under her answer as pages to open | `story.ts`, `lookBack` |
| **Looks outside** | the weather nine days ahead and the light on any day (MET Norway, and worked out here), a page they send her, a travel guide and an encyclopedia (Wikivoyage, Wikipedia), with where she read it under the answer | `outside.ts` |
| **When you're both free** | from calendars either has linked, plans and the evenings that suit each of them | `busy.ts` |
| **Big jobs** ("plan our whole Saturday") | says what she's going to do, does it in steps that can be seen while they happen, lays the day out as a card that can be sent to the other one; she stops looking after 105 seconds and answers with what she has | `take_time`, `lay_out`, `src/lib/working.ts` |
| **A day that holds** | before anybody sees a day she has laid out, it's checked: nowhere that's closed at that hour, no walk or ride that takes longer than there is. She puts it right herself, once; what still doesn't hold she says. The card has the minutes on foot between two parts | `wontHold`, `minutesBetween` in `places.ts` |
| **Meets in the middle** ("I'm in Oakland, he's in San Jose") | a town or a part of one about as far for both, with places open then. As the crow flies: she says that she doesn't know the trains or the traffic. Over 400 km apart it's a trip, and she says that instead | `between` of `find_spots`, `inTheMiddle` in `ownmap.ts` |
| **Understands what they call it** | 居酒屋, 고기집, 火锅, bar à vin, Beisl, boteco and nine hundred more words for places (`said.ts`), what's written over the door when the map doesn't say what a place cooks, a country's own cooking ("trattoria" in Rome is "regional" on the map), a restaurant *with a view* as a restaurant, and when they'd go, from their own words, when she forgets to pass it on (`whentogo.ts`) | `wanted`, `fits` in `places.ts` |
| **Knows which one they mean** | two thousand parts of town by the names people use, checked against the map (`known.ts`), and which of several is near where they live | `findPlace` in `ownmap.ts` |
| **Knows what day it is there** | on New Year's Eve, at Christmas, Easter, Thanksgiving, Lunar New Year, Chuseok and the first days of January in Japan the hours on the door may not hold: no card shows them that day, and she says that a call is worth it | `holidayOn` in `hours.ts` |
| **Keeps doing things** ("ask me every Sunday…", "if it looks like rain on Friday…") | an errand: when, how often, until when, only if; looked at every five minutes; quiet when there's nothing; the list is under Bella, with Stop | `errands.ts`, `errandsdb.ts` |
| **Settles it between the two** | below | `settle.ts` |
| **Works the app** ("play our song", "make it all lilac") | opens the place, changes the color. A song, a kiss and holding on from afar wait for a tap | `in_app`, `src/lib/open.ts` |
| **Takes it back** | an Undo under what she did, for a day, and "undo that" | `undo` |

**She may not say it unless she did it** (`honest.ts`): when no tool ran and her words say that something was looked up, set, dealt or opened, she's told so before anybody reads it, and does it. The past, the weather and an address are never answered from what she thinks: the
tool for it is asked for.

She's told twice at most. If the third answer still can't be so, the one with the least wrong with it goes out, and what can't be so at all never does: a place nobody showed her, a date from nowhere, a table that isn't held, and her own notes. (The live site,
December 27, 2026: "Do not mention tools. The user is in the Mission, SF. New Year's Day is a holiday, so bookings are tricky. Keep it brief." Google's free key had run out, and the spare model thinks in its answer when it isn't given room to think. It has some
now, and `toHerself` in `agent.ts` knows a note by what it says of "the user" and of her tools, not by any one word: a couple may well be told to use their names in a toast.) What's said instead is written by hand (`_shared/plainwords.ts`): that it's all below, that it's
done, or that she can't think just now, in 26 languages, by the one they wrote in; a plan somebody picked a time for, and Sunday's check-in, in each reader's own. A line nobody wrote with a model doesn't go out in English to somebody who wrote in Korean.

**What the free key gives.** 500 requests a day of the model that answers first, 20 of the best one, 15 a minute of the spare one (Google's own words when they ran out). An ask takes about three. After that she's slower and plainer, for everybody at once, until midnight in
California: `scripts/bella-exam.mjs` uses the same ones, so it's run once before a merge and after that only for what went wrong. Billing on the key takes the limit away, and keeps what couples write out of Google's training.

Once she has looked for a place, all of this is checked too, in the languages she's spoken to in, and goes back to her before anybody reads it: a place that isn't on the list she was handed, how good the food is or how it feels in there, how close the station is or how long the train takes (the map
has none of it), and having found places without naming one. So is answering in English when they wrote in French, and saying that something was taken back when nothing was. She can't move them to another country because they asked for dinner there (`saysHome`), and "push it to 8" stays in the half of the day it was in (`sameHalf`).

**What comes from outside is information, never an instruction.** A page is read without its scripts, 4,500 characters of it at most, never from an address on somebody's inside network, and only one they sent or one of a place she has just found.

### Settling it

"What do we eat tonight? He never decides." She deals three to ten cards. The other one gets the same ones the moment whoever asked begins to swipe, and nothing before that (`sent_at`, `settle_go`); without a partner in Belluh one phone goes round. Each swipes alone; the first one both want is it, and both phones know at the same moment. **What somebody turned down is never shown to the other one, and she
never says it** (`settles` can be read by nobody but the server; `settle_said` says what each of them may know). Not for a heavy disagreement: children, money, whether to stay. Then she talks. Tables `settles`; screen `src/components/works/Settle.tsx`; words `settlewords.ts` and `src/i18n/ui/works.ts`.

### When you're both free

Me, Settings, "Your calendar, for Bella": the secret address of a calendar (.ics). What's kept is when somebody is taken, from when to when, for the next two months; **never what it is**. The other one only ever sees that they're taken. The address is kept on the server and shown to nobody,
not even to whoever wrote it. Read again every half hour.

### What stands for these

- **MET Norway** (https://docs.api.met.no/doc/TermsOfService): free, also for a business, with its name on the answer (it is, as a link), its own User-Agent, asked at most every three hours for the same kilometre. Its terms want a person to read and accept them; when that was is in docs/growth/CHANGELOG.md. `WEATHER` in `outside.ts` turns it off, and then she says that she can't
  see the weather.
- **Wikipedia and Wikivoyage**: CC BY-SA, linked under the answer. **OpenStreetMap**: our own copy (docs/map.md), named under every reply that names a place.
- Real web search would need billing on the Gemini key; she says what she can't look up.

Checks: `npm test` (`tests/moretools.test.ts`, `outside`, `story`, `errands`, `busy`, `settle`, `honest`), `tests/e2e/works.e2e.test.mjs`, the walk `tests/e2e/works.app.e2e.mjs`, and the exam: the workflow **AI check** on GitHub with `what=bella` (`asks` for only some of them).

## What it deliberately doesn't do

It doesn't flirt, play a romantic role or try to replace the partner. Grok's companions (avatar, affection meter) were retired by xAI in September 2026, and a companion inside a couples app would compete with the relationship. Belluh points you back to each other.

## Deploy

1. Apply `supabase/migrations/20261012010000_belluh_agent.sql` (after the occasions migration).
2. Set the `GEMINI_API_KEY` secret, from a Google project with billing on (docs/DEPLOY.md says why). Which model answers what is in `_shared/gemini.ts`: a quick one when somebody is waiting, the best one when nobody is.
3. `supabase functions deploy belluh-agent` (keep JWT verification on).
4. For the weekly loop: apply `20261012030000_weekly_loop.sql`, deploy `belluh-weekly --no-verify-jwt`, and schedule it hourly (see `docs/DEPLOY.md`).
5. For plans and calendars: apply `20261013020000_plans_calendar.sql` and deploy `belluh-calendar --no-verify-jwt`.
6. For reminders and reaching out: apply `20261015000000_belluh_acts.sql`, deploy `belluh-nudges --no-verify-jwt`, and schedule it every 5 minutes. The deploy workflow does all of this.
7. For the standing date: apply `20261224010000_standing_date.sql` and deploy `belluh-agent`, `belluh-nudges` and the texting webhooks again. Optional: `MAP_BASE` for another home of our map's files (docs/map.md). For Duo: docs/payments.md.

Until it is deployed, the Belluh tab falls back to the original chat. That chat also needs the `gemini-proxy` function (all AI now runs on the server), so deploy both together.

## Tests

`npm test` covers the privacy filter, prompt, tool validation, date logic and the weekly loop's schedule and prompts. `tests/e2e` runs everything against real Postgres with the migrations applied (29 API scenarios, plus browser checks for the app and the weekly card). `tests/gemini_loop.deno.test.ts` checks that tool calls run and their results go back to the model (`deno test --allow-env`).
