import { useEffect, useRef } from 'react';

/** Back from Stripe's page with the browser's own Back button: the page returns exactly as it was left, its button still
 *  saying it's on its way there. This puts it right. */
export function useReturned(again: () => void) {
  const f = useRef(again); f.current = again;
  useEffect(() => { const back = (e: PageTransitionEvent) => { if (e.persisted) f.current(); }; addEventListener('pageshow', back); return () => removeEventListener('pageshow', back); }, []);
}
