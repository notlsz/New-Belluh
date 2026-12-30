// The shape of a language the game is played in (src/i18n/own). Types only, so the tests can read those files without a browser.
import type word from './ui/word';
import type front from './ui/wordFront';
import type kiss from './ui/kiss';
import type far from './ui/far';
import type day from './ui/day';
import type { Things } from './ui/dayThings';
import type { DayMoreWords } from './ui/dayMore';
import type { DayBookWords } from './ui/dayBook';
import type { WeddingWords } from './ui/wedding';

/** What only the app says, which isn't in these languages, and what the game's words say already */
type Not = 'now' | 'nowB' | 'today' | 'todayB' | 'cta' | 'ctaOne' | 'hung' | 'see' | 'down' | 'sure' | 'hush' | 'here' | 'hereOne' | 'later' | 'too' | 'scan' | 'scanB' | 'sendIt' | 'six' | 'study' | 'found' | 'ring' | 'ringB' | 'rings' | 'ringsB' | 'post' | 'posting' | 'saved' | 'done' | 'close' | 'keep' | 'pic' | 'playOurs' | 'ourSong' | 'stops' | 'wrote';
/** The kiss (docs/kiss.md) on a page of its own, and where a game is paid */
export type KissWords = Omit<typeof kiss.en, Not>;

/** What day are you two on? (docs/day.md). What it says that the game says already is taken from there (own.ts). */
export type DayWords = Omit<typeof day.en, 'docTitle' | 'post' | 'posting' | 'saved' | 'keep' | 'copied' | 'copiedAll' | 'you' | 'them' | 'trouble'>;

export interface OwnWords { /** The page's two lines underneath: privacy and terms, which are written in English */ foot: [privacy: string, terms: string]; /** The question about cookies, where the law wants it asked before anything else (src/components/ConsentBanner.tsx) */ consent?: { title: string; bannerText: string; manageChoices: string; rejectAll: string; acceptAll: string }; word: typeof word.en; front: typeof front.en; kiss: KissWords; /** From afar (docs/afar.md) */ far: typeof far.en['page']; day: DayWords; /** What two people have outlasted, by name */ things: Things; /** Everybody's list, the lock screen, a letter for later */ more: DayMoreWords; /** The book everybody writes a line in, and its page for weddings (docs/day.md) */ book: DayBookWords; wedding: WeddingWords }
