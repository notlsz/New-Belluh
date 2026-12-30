// Opens the app: a signed-in couple's home, signing in, and the links only the app understands.
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { I18nProvider, reader } from '../i18n';
import { loadWords } from '../i18n/words';
import { Boundary } from './Boundary';
import Extras from './Extras';
import { tidy } from '../site/routes';

const Try = React.lazy(() => import('../pages/Try')), Numbers = React.lazy(() => import('../pages/Numbers')), TryBar = React.lazy(() => import('../components/TryBar'));
/** Two made-up people live on this phone for now (docs/try.md) */
const trying = (() => { try { return !!localStorage.getItem('belluh_trying'); } catch { return false; } })();

/** Takes the splash away once the app has drawn over it */
const Ready: React.FC = () => { React.useEffect(() => { delete document.documentElement.dataset.boot; }, []); return null; };

/** What Home reads: the app's own words, and those of the drawing and the word of the day, which belong to their public pages */
const WORDS = ['front', 'app', 'draw', 'word'];
/** Its words, fetched ahead with it (site.tsx) */
export const warm = (lang: Parameters<typeof loadWords>[0], country: Parameters<typeof loadWords>[1]) => loadWords(lang, country, WORDS);

export async function startApp(el: HTMLElement): Promise<void> {
  const { lang, country } = reader(), at = tidy(window.location.pathname);
  await loadWords(lang, country, WORDS);
  createRoot(el).render(
    <React.StrictMode>
      <Boundary>
        <I18nProvider>
          <React.Suspense fallback={null}>{at === '/try' ? <Try /> : at === '/numbers' ? <Numbers /> : <App />}<Ready /></React.Suspense>
          {trying && <React.Suspense fallback={null}><TryBar /></React.Suspense>}
          <Extras />
        </I18nProvider>
      </Boundary>
    </React.StrictMode>
  );
}
