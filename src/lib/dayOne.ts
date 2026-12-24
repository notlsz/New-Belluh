// The day someone counted from on the landing page, carried to their first cards after signing up (src/pages/Onboarding.tsx).
import { useSyncExternalStore } from 'react';

const KEY = 'belluh_day_one';
const ears = new Set<() => void>();
export const keepDayOne = (v: string): void => { try { localStorage.setItem(KEY, v); } catch { /* storage off: they're asked again */ } ears.forEach(f => f()); };
const day = (v: string | null): string => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v! : '');
/** Still waiting to be handed over: the sign-up page shows it */
export const peekDayOne = (): string => { try { return day(localStorage.getItem(KEY)); } catch { return ''; } };
/** The same, for the page they said it on: day 10,957 has a date from then on (src/components/front/Parts.tsx) */
export const useDayOne = (): string => useSyncExternalStore(f => { ears.add(f); return () => { ears.delete(f); }; }, peekDayOne, () => '');
/** Handed over once */
export const takeDayOne = (): string => { try { const v = day(localStorage.getItem(KEY)); localStorage.removeItem(KEY); return v; } catch { return ''; } };
