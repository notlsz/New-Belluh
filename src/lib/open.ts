// Opens a place in Belluh from anywhere. Bella does it when she's asked to ("show me our museum", in_app in supabase/functions/_shared/moretools.ts),
// and the button under her reply does the same. App.tsx listens and goes there.
export const PLACES = ['home', 'journal', 'write', 'museum', 'map', 'kiss', 'afar', 'song', 'word', 'picks', 'draw', 'date', 'colors', 'goals', 'activity', 'memory', 'calendar', 'notifications', 'settings', 'invite', 'afterglow', 'dates'] as const;
export type OpenPlace = typeof PLACES[number];
export const isPlace = (x: unknown): x is OpenPlace => typeof x === 'string' && (PLACES as readonly string[]).includes(x);
export const openPlace = (to: OpenPlace): void => { window.dispatchEvent(new CustomEvent('belluh:open', { detail: to })); };
/** What plays something waits for a tap: a phone makes no sound that nobody asked it for just then (docs/kiss-song.md) */
export const opensByItself = (to: OpenPlace): boolean => to !== 'song' && to !== 'kiss' && to !== 'afar';
/** Her server and this list say the same places (tests/moretools.test.ts) */
