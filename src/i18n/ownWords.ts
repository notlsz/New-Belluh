// The shape of a language the game is played in (src/i18n/own). Types only, so the tests can read those files without a browser.
import type word from './ui/word';
import type front from './ui/wordFront';

export interface OwnWords { /** The page's two lines underneath: privacy and terms, which are written in English */ foot: [privacy: string, terms: string]; /** The question about cookies, where the law wants it asked before anything else (src/components/ConsentBanner.tsx) */ consent?: { title: string; bannerText: string; manageChoices: string; rejectAll: string; acceptAll: string }; word: typeof word.en; front: typeof front.en }
