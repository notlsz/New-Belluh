// How the pages are cut into files (vite.config.ts). Left alone, the builder makes a file of every module two pages share, and a first visit to one page asked for forty of them. What's
// always needed together is one file here. A group is only worth having if whoever needs one of its modules needs nearly all of them: tests/front-door.test.ts looks at what a page loads.
const GROUPS = {
  // Every public page and the app. Nothing in it needs any other group, or two files would wait for each other.
  shell: 'lib/firstDraw lib/guardPhotos lib/emoji3d lib/emojiIcons lib/ems lib/phrases lib/supabaseUrl lib/address lib/invite lib/passOn lib/quote lib/two lib/buzz lib/useSeen lib/ask/quiz lib/deck lib/kiss/where lib/consent lib/trackers site/routes services/analytics i18n/locale i18n/place components/Phrased components/DragonflyMark components/front/Title components/Burst',
  // With the tables of words (scripts/words.mjs): what looks them up
  words: 'i18n/index i18n/own i18n/daily i18n/questions lib/go',
  // The bar at the top; the footer, with Bella's drop in it
  nav: 'components/PageLink components/SiteNav',
  foot: 'components/SiteFooter components/FooterBubble components/LangPicker components/OwnFoot',
  orb: 'components/BelluhOrb lib/belluhWater lib/belluhPresence lib/pond',
  // What day are you two on: what it's worked out with, which Home needs too, and how it looks
  day: 'lib/day/count lib/day/link lib/day/keep lib/day/api lib/day/letter lib/day/book lib/dayOne lib/urgent',
  count: 'components/day/Count components/day/Start components/day/Ask components/day/Dinner components/day/Book components/day/Came components/day/useBook components/day/Lock components/day/Letter components/day/More components/day/DateField components/day/useSay components/day/usePost lib/day/ics lib/day/things',
  // Drawing somebody and printing it; a kiss, what it sounds like and how it's said; the stage it's on
  ink: 'lib/colors lib/kiss/print lib/draw/ink lib/draw/work lib/draw/day',
  song: 'lib/kiss/kiss lib/kiss/ear lib/kiss/song lib/kiss/light components/kiss/said components/kiss/Heart',
  stage: 'lib/kiss/keep lib/kiss/hold lib/kiss/beat lib/kiss/link lib/kiss/bank lib/kiss/sound lib/far/room lib/far/wire lib/far/stand lib/far/link components/kiss/Stage components/kiss/usePost components/kiss/useKept components/kiss/useFar components/kiss/SongLine',
  word: 'lib/word/day lib/word/say lib/word/where lib/word/table lib/word/api lib/word/print lib/word/greetings lib/word/heap lib/word/hello components/word/HeapView',
  game: 'components/word/Curtain components/word/useHome components/word/Said components/word/usePost components/word/Slips components/word/Lay lib/word/keep lib/word/list lib/word/ours',
};
const of = new Map(Object.entries(GROUPS).flatMap(([g, l]) => l.split(' ').map(m => [m, g])));
/** The name of the file a module goes into, or nothing when the builder may decide */
export const chunkOf = id => { const m = /\/src\/(.+)\.tsx?$/.exec(id.split('?')[0].replace(/\\/g, '/')); return m ? of.get(m[1]) : undefined; };
/** For the test: every module that's named here has to be there */
export const grouped = [...of.keys()];
