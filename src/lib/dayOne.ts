// The day someone counted from on the landing page, carried to their first cards after signing up (src/pages/Onboarding.tsx).
const KEY = 'belluh_day_one';
export const keepDayOne = (v: string): void => { try { localStorage.setItem(KEY, v); } catch { /* storage off: they're asked again */ } };
const day = (v: string | null): string => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v! : '');
/** Still waiting to be handed over: the sign-up page shows it */
export const peekDayOne = (): string => { try { return day(localStorage.getItem(KEY)); } catch { return ''; } };
/** Handed over once */
export const takeDayOne = (): string => { try { const v = day(localStorage.getItem(KEY)); localStorage.removeItem(KEY); return v; } catch { return ''; } };
