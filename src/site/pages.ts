// The public pages' code and words, each downloaded only when its page is opened.
import type React from 'react';
import { legalAt, resourceAt, tidy } from './routes';

export type View = React.ComponentType<any>;
export type Route = {
  /** The page's own module, by its path from the project's root (the build preloads it from the page's HTML) */
  file: string;
  load: () => Promise<{ default: View }>;
  /** The parts of the words it needs besides the site's own (scripts/words.mjs, GROUPS) */
  words: string[];
  props?: Record<string, unknown>;
};

const COMPANY = { words: ['company'] };
const PAGES: Record<string, Route> = {
  '/': { file: 'src/pages/LandingPage.tsx', load: () => import('../pages/LandingPage'), words: ['kiss'] },
  '/inside': { file: 'src/pages/Inside.tsx', load: () => import('../pages/Inside'), words: [] },
  '/day': { file: 'src/pages/Day.tsx', load: () => import('../pages/Day'), words: ['day'] },
  '/wedding': { file: 'src/pages/Wedding.tsx', load: () => import('../pages/Wedding'), words: ['day', 'wedding'] },
  '/kiss': { file: 'src/pages/Kiss.tsx', load: () => import('../pages/Kiss'), words: ['kiss'] },
  '/word': { file: 'src/pages/Word.tsx', load: () => import('../pages/Word'), words: ['word', 'kiss'] },
  '/dare': { file: 'src/pages/Dare.tsx', load: () => import('../pages/Dare'), words: ['word', 'kiss'] },
  '/draw': { file: 'src/pages/Draw.tsx', load: () => import('../pages/Draw'), words: ['draw'] },
  '/drawn': { file: 'src/pages/Drawn.tsx', load: () => import('../pages/Drawn'), words: ['draw'] },
  '/wall': { file: 'src/pages/Wall.tsx', load: () => import('../pages/Wall'), words: ['draw'] },
  '/half': { file: 'src/pages/Half.tsx', load: () => import('../pages/Half'), words: ['half'] },
  '/vote': { file: 'src/pages/Vote.tsx', load: () => import('../pages/Vote'), words: ['half'] },
  '/crush': { file: 'src/pages/Crush.tsx', load: () => import('../pages/Crush'), words: ['ask'] },
  '/quiz': { file: 'src/pages/Quiz.tsx', load: () => import('../pages/Quiz'), words: ['ask'] },
  '/invite': { file: 'src/pages/Invite.tsx', load: () => import('../pages/Invite'), words: ['invite'] },
  '/gift': { file: 'src/pages/Gift.tsx', load: () => import('../pages/Gift'), words: ['gift'] },
  '/give': { file: 'src/pages/Give.tsx', load: () => import('../pages/Give'), words: [] },
  '/about': { file: 'src/pages/About.tsx', load: () => import('../pages/About'), words: ['about'] },
  '/careers': { file: 'src/pages/Careers.tsx', load: () => import('../pages/Careers'), words: ['careers'] },
  '/careers/fellows': { file: 'src/pages/Careers.tsx', load: () => import('../pages/Careers'), words: ['careers'] },
  '/mission': { file: 'src/pages/company/Mission.tsx', load: () => import('../pages/company/Mission'), ...COMPANY },
  '/impact': { file: 'src/pages/company/Impact.tsx', load: () => import('../pages/company/Impact'), ...COMPANY },
  '/research': { file: 'src/pages/company/Research.tsx', load: () => import('../pages/company/Research'), ...COMPANY },
  // Its articles name the app's own buttons and tabs, so it reads the app's words too
  '/faq': { file: 'src/pages/company/HelpCenter.tsx', load: () => import('../pages/company/HelpCenter'), words: ['help', 'app'] },
  '/press': { file: 'src/pages/company/Press.tsx', load: () => import('../pages/company/Press'), words: ['more'] },
};

export function routeFor(address: string): Route {
  const page = tidy(address), slug = resourceAt(page), doc = legalAt(page);
  if (PAGES[page]) return PAGES[page];
  if (slug) return { file: 'src/pages/company/Resources.tsx', load: () => import('../pages/company/Resources'), words: ['more'], props: { slug } };
  if (doc) return { file: 'src/pages/company/LegalPage.tsx', load: () => import('../pages/company/LegalPage'), words: ['legal'], props: { doc } };
  return { file: 'src/pages/NotFound.tsx', load: () => import('../pages/NotFound'), words: ['more'] };
}
