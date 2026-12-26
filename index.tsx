// The first script on every page. It decides who's here and opens one of two things: the app (src/boot/app.tsx) for a
// signed-in couple or someone signing in, or a public page (src/boot/site.tsx), which needs none of the app.
import './src/styles.css';
import { startTrackers } from './src/lib/trackers';
import { recordCrashes } from './src/boot/Boundary';
import { splitPath } from './src/i18n/locale';
import { hasSession, wantsApp } from './src/site/routes';

const el = document.getElementById('root');
if (!el) throw new Error('Could not find root element to mount to');

// Inside the iOS and Android apps, their shell sets this before any script runs
const native = !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();

recordCrashes();
startTrackers();
// A new version replaced the files this page was about to fetch: load the new one, once
window.addEventListener('vite:preloadError', e => {
  try { if (Date.now() - Number(sessionStorage.getItem('belluh_reloaded') ?? 0) < 30_000) return; sessionStorage.setItem('belluh_reloaded', String(Date.now())); } catch { return; }
  e.preventDefault(); window.location.reload();
});
// The iOS and Android apps only: links, Share to Belluh, notification taps (the web loads none of it)
if (native) void import('./src/lib/native/init').then(m => m.initNative()).catch(() => {});

const { page, prefixed } = splitPath(window.location.pathname);
if (wantsApp({ path: page, search: window.location.search, hash: window.location.hash, signedIn: hasSession(), native })) {
  // The app has one address for every language
  if (prefixed) window.history.replaceState({}, '', page + window.location.search + window.location.hash);
  document.documentElement.dataset.boot = 'app';
  void import('./src/boot/app').then(m => { if (!m) return; el.replaceChildren(); return m.startApp(el); });
} else {
  void import('./src/boot/site').then(m => m?.startSite(el)); // nothing came: vite:preloadError above is already loading the page again
}
