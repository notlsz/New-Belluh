// Don't say it in the languages the rest of Belluh isn't written in yet (src/i18n/own/<language>.ts, docs/dont-say-it.md): everything the game says, whole, so nothing in it
// ever falls back to English in the middle of a sentence. Fetched when somebody plays in one.
import word from './ui/word';
import front from './ui/wordFront';
import kiss from './ui/kiss';
import far from './ui/far';
import day from './ui/day';
import dayThings from './ui/dayThings';
import dayMore from './ui/dayMore';
import dayBook from './ui/dayBook';
import wedding from './ui/wedding';
import type { UiTable } from './ui';
import type { Own } from './locale';
import type { OwnWords } from './ownWords';

const files = import.meta.glob('./own/*.ts') as Record<string, () => Promise<{ default: OwnWords }>>, have = new Map<Own, OwnWords>();
export const loadOwn = async (id: Own): Promise<OwnWords> => { const had = have.get(id); if (had) return had; const w = (await files[`./own/${id}.ts`]()).default; have.set(id, w); return w; };
export const ownWords = (id: Own): OwnWords | null => have.get(id) ?? null;
/** One of the game's tables in it, or null for a table that isn't the game's. (In the browser's build a table is only its name: scripts/words.mjs.) */
export const ownTable = <T,>(table: UiTable<T>, id: Own): T | null => { const w = have.get(id), t = table as unknown; return !w ? null : t === word ? w.word as unknown as T : t === front ? w.front as unknown as T : t === kiss ? { post: w.word.post, posting: w.word.posting, saved: w.word.saved, done: w.word.done, close: w.word.close, keep: w.word.keepGo, ...w.kiss } as unknown as T : t === far ? { page: w.far } as unknown as T
  : t === day ? { docTitle: w.day.ask, post: w.word.post, posting: w.word.posting, saved: w.word.saved, keep: w.word.keepGo, copied: w.word.copied, copiedAll: w.word.copiedAll, you: w.word.yourName, them: w.word.them, trouble: w.word.failed, ...w.day } as unknown as T : t === dayThings ? w.things as unknown as T : t === dayMore ? (w.more ?? null) as unknown as T : t === dayBook ? (w.book ?? null) as unknown as T : t === wedding ? (w.wedding ?? null) as unknown as T : null; };
