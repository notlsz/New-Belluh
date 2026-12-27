# The kiss plays a song

Two thumbs on one phone, and for as long as the two of them kiss it plays music. At six seconds everybody comes in and the screen changes color with it. Whoever lets go ends it.
Tomorrow's kiss goes on where today's stopped, and after about a month of them there's a whole song, three minutes and twenty-four seconds long, that they wrote by kissing.

Asked for on 2026-12-26: "Make sure we have that mind-boggling, addicting, exciting, high dopamine, instantly viral feature like BeReal, Snapchat, Instagram when it first came out."

It isn't a new thing to do a day. It's what the one thing (docs/kiss.md) sounds like: a kiss had seconds and a picture, which is what's left of it afterwards. Now something happens during it.

## Why this

- **There's a reason to stay.** Two seconds is a few notes on a piano. Six is a band. Nobody has to be told that longer is better.
- **There's a reason for tomorrow.** It stops in the middle, and what's next is known: "5 more seconds and it gets its first verse." It's never lost by not coming back.
- **It's heard across a table.** Somebody asks what that was.
- **It can be posted.** A film with sound that ends in a question, and the person who opens the link hears it with one tap and then has a thumb free.

**Prior art.** Playtronica's TouchMe is a small device that turns touching somebody, kissing included, into sound. Pair's ThumbKiss (2012) and Thumbkiss (2025) are two phones far apart. We found nobody who does this
with a phone alone, two people and a song that goes on the next day. Don't claim that nobody has ever made a kiss sound like something.

## How it goes

`src/lib/kiss/song.ts` is all of it, and nothing in it needs a browser. 80 beats a minute; a chord is two beats, 1.5 seconds; a line is four chords, six seconds.

**While they kiss** the arrangement is about the seconds: a note or two (touch), chords (warm), more of them (rise), a roll of the timpani (build), and at six seconds everybody (full): drums, strings, bass, voices. At twelve it goes up a
whole tone, at eighteen it's quiet, and then round again. The left thumb is the piano's left hand, the right one has the tune, and the more a thumb moved in the second before, the more notes it plays. Nothing it plays clashes with the
tune: a note a half tone away from it stays out.

**All of them together** go the way songs go, which is what "Play our song" in the museum plays: two lines to come in, a verse (4), a build (2), the chorus (4), a second verse, a build, the chorus, a quiet part (4), the last chorus a
whole tone up (6), and an end (2). 34 lines, 3:24. Each kiss is as many chords as it had 1.5 seconds, one at least. When it's finished the next kiss begins song no. 2.

**Whose it is.** Key, tune and chords come out of the first kiss of a song: where the two thumbs lay, whose was first and how long it waited. So it's theirs, it's the same on both phones, and it's worked out every time from the same short
line that was kept already (docs/kiss.md, "The picture"). The only new thing that's kept is the country (`kisses.place`), because of this:

**Where it is.** The round of chords and the beat are what songs there are often made of. † All of these are from general knowledge and none has been checked with somebody who makes music there, so nothing in Belluh says a word about it:

| place | round (`ROUNDS`) | drums |
|---|---|---|
| Japan, Malaysia, Thailand, Vietnam | IV V iii vi, the royal road | pop, soft in Vietnam |
| Korea, Indonesia | the canon | pop |
| Taiwan, Hong Kong, China, Singapore | the long one, 4 5 3 6 2 5 1 | pop |
| Italy, the Philippines | I vi IV V, the round of the sixties | soft |
| France, Belgium | round the fifths into the minor | soft |
| Brazil | bossa | bossa |
| Mexico, Colombia, Argentina, Chile, Peru, Portugal | bolero | soft |
| The Emirates, Saudi Arabia, Egypt, Qatar, Kuwait | bolero | pop |
| Spain, Greece, Turkey, Israel | the falling cadence, minor | soft, pop in Turkey and Israel |
| India, Bangladesh, Pakistan, Sri Lanka | vi IV I V, minor and wide | soft |
| The Nordics, Germany, Austria, Poland, Czechia | vi IV I V, minor and wide | pop |
| Nigeria, Kenya, Ghana, South Africa | highlife | afrobeats |
| everywhere else | I V vi IV | pop |

## What it's played on

Recorded instruments, not beeps: an upright piano, a harp, cello, viola and violin sections, a glockenspiel, a timpani roll and a cymbal, all from **VSCO 2 Community Edition** by Versilian Studios
(https://github.com/sgossner/VSCO-2-CE), which is **CC0**: no permission and no credit needed. The drums and the twelve voices are made by `scripts/kiss-sounds.py`. 47 recordings in two files: `kiss-1.mp3` (247 KB, the piano and the harp, all a
short kiss needs) and `kiss-2.mp3` (703 KB, everybody else, fetched right after).

There is no song of anybody else's in it, no sample of a record, and nobody's voice. Keep it that way: what people post has to be theirs to post.

## The light

`src/lib/kiss/light.ts`. Until six seconds the halves are the two colors the two of them wear. From then on they change with the music: every chord, and in the part that goes up, every beat. Never faster than once in .75 seconds, which is
far below the three flashes a second that can hurt somebody, and not at all for whoever asks their phone for less motion.

## What a phone allows

- **Nothing may make a sound before somebody has tapped** (`ear.ts`). Putting a finger down isn't a tap to a browser, taking it up is. So the first screen asks a question and has a button, "Turn it up"; inside Belluh whatever opened the
  kiss was that tap. If it couldn't be heard live, it's played to them right after they let go.
- **An iPhone on silent** plays it all the same: the page says it's music (`navigator.audioSession`).
- **With no sound at all** it's still a kiss: the heartbeat, the rings, the seconds.
- The moment the music plays, the heartbeat is only felt, not heard.

## Posting it

`src/lib/kiss/post.ts`, on the phone it's on, nothing goes to a server. The film is 720 by 1280, 30 a second: the kiss as it was drawn, its music, the seconds, the two names if they gave them, and the question. Never longer than 20 seconds: a
long one is fast in the middle. MP4 with H.264 and AAC, which Instagram, TikTok, WhatsApp and the photo library all take (`mediabunny`; Safari before 26 and Firefox can't make AAC themselves, so a small encoder is fetched there, and
only there). The whole song can be posted too: its last half minute.

A phone that has worked for a while on a film doesn't open its share sheet by itself anymore, because the tap was too long ago. The button then says "It's ready. Post it", once.

**Sending one** is a link: `/kiss#k=<the line>&s=<the song>&p=<the country>&f=<how far into it>&a=&b=`. All of it is behind the `#`, which no server is ever sent. Whoever opens it hears that one first, with its picture, and then it's their
turn. Anything in it that isn't exactly what it should be, and it's just the page (`link.ts`).

## Where things are

- `src/lib/kiss/`: `song.ts` (every note), `sound.ts` (plays it, and records it for the film), `bank.ts` (made by the script), `ear.ts`, `light.ts`, `link.ts`, `post.ts`, `beat.ts`.
- `src/components/kiss/`: `Stage` plays while they kiss; `Heard` plays one that's been; `Song` is all of them; `useSong` is their song in Belluh, `useKept` the one of a phone without an account, which goes on tomorrow as well; `SongLine` says how long
  it is and what comes next.
- The museum: "Play our song". The front page: "Hear this one" (`src/components/front/KissIt.tsx`).
- `supabase/migrations/20261230010000_song.sql`: `kisses.place`, `kiss_keep` with `p_place`. An app that's newer than the server keeps the kiss without it.

## Checks

`npm test` (`tests/song.test.ts`), `tests/e2e/kiss.app.e2e.mjs` and `tests/e2e/try.app.e2e.mjs`. After changing a note, listen: 2, 6, 9 and 20 seconds, in two or three countries, on the speaker of a phone and not only on headphones. Look at the
loudness too: it should be quiet at first and about 8 dB louder once everybody's in.

## What isn't known yet

Nobody outside these tests has heard it. The numbers to watch: how long a kiss is before and after (`kiss_done`, `s`), how many are posted (`kiss_posted`) and opened from a link (`kiss_opened`), and how many come back the next day. Native
musicians haven't heard the rounds above.
