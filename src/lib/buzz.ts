// A small tap in the hand when a card goes, a ticket prints or two halves meet. Android phones feel it in the browser and in the app;
// iPhones only give it to installed apps with a plugin, so there it's simply quiet.
export function buzz(pattern: number | number[] = 10): void {
  // Before the first touch a browser refuses, and says so in its console
  try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(pattern); } catch { /* not on this phone */ }
}
