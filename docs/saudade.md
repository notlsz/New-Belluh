# Saudade: say it, and it's done before you finish

Saudade is the Portuguese word for missing someone who is far away. It is Bella's orb, within reach on every screen:
tap it and talk, or type. The founder asked for it on 2026-12-16, after OpenAI's Skydive: instant, and for couples.

## What it does

| You say | What happens, as you say it |
|---|---|
| "I miss you so much" | A note to your partner in your own words, waiting for your Send |
| "Tell her dinner is at eight" | The same, with what you said after "tell her" |
| "Write this down, we watched the sunset from the roof" | The journal opens with your words in it |
| "We had a fight" | Bella opens as a mediator |
| "Show me our map" | The map opens; "go back" returns |
| Anything else | Asked of Bella once the sentence is finished |
| "Stop", Esc, or a tap on Bella | Everything stops |

## Why it is instant

Skydive is fast because OpenAI owns the model, the voice and the app. Belluh owns none of them, so Saudade takes them
off the path: the words heard so far are read on the device (`src/lib/saudade.ts`) with no model and no network, in
nine languages. One reading takes under 0.1 ms (`tests/saudade.test.ts` holds it there); in the browser, a note is on
screen 30 to 60 ms after the words arrive. Only what the device can't read goes to Bella.

## What never changes

- Nothing reaches your partner without your tap on Send, or your spoken "send it" and a three-second pause with
  Don't send beside it. A bare "yes" sends nothing.
- Words that signal a crisis or abuse are never made into a note or a shortcut. They go to Bella whole, where the
  safety baseline answers (`supabase/functions/_shared/safety.ts`).
- No audio is kept by Belluh. The browser's own speech engine does the listening; where there is none, typing does the same.

## Where it comes from

| From | What Saudade takes |
|---|---|
| Skydive | Acting while you talk, working where you already look, a stop that really stops, a pause before anything is sent |
| Thiel | One small group first: couples apart. The first thing it does well is "I miss you" |
| Bezos | One moment: the fight. One sentence opens the mediator |
| Musk | Delete the wait: no model, no network, no menu between a feeling and the person it is for |

## Not done yet

- Voice in the iPhone and Android apps (the web view has no speech engine; typing works). Next: the native speech
  frameworks through `native/belluh-native`.
- Voice in mainland China on browsers whose speech engine is Google's.
- Bella noticing drift before the couple does, and answering out loud.
