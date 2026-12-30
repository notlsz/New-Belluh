// How a day, a number of days and a date very far away are said in the reader's language (docs/day.md)
import { useMemo } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/day';
import names from '../../i18n/ui/dayThings';
import { LAST, type Big } from '../../lib/day/count';
import type { Named } from '../../lib/day/things';

export function useSay() {
  const i = useI18n(), W = useUi(words), N = useUi(names) as Named, { f, num, tag, date } = i;
  return useMemo(() => {
    // "47 days", with the ending each language gives it
    const unit = (n: number, u: 'day' | 'second' | 'month' | 'year') => { try { return new Intl.NumberFormat(tag, { style: 'unit', unit: u, unitDisplay: 'long' }).format(n); } catch { return num(n); } };
    const day = (n: number) => f(W.day, { n: num(n) }), years = (n: number) => (n === 1 ? W.calYearOne : f(W.calYear, { n: num(n), years: unit(n, 'year') }));
    return {
      ...i, W, N, day, years, /** Whatever kind of day it is: a year, a month or a number */ big: (x: Big) => (x.years ? years(x.years) : x.months ? unit(x.months, 'month') : day(x.day)), days: (n: number) => unit(n, 'day'), secs: (n: number) => unit(n, 'second'), last: num(LAST), q: i.own === 'ar' ? '؟' : '?',
      long: (d: Date) => date(d, { year: 'numeric', month: 'long', day: 'numeric' }), full: (d: Date) => date(d, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), week: (d: Date) => date(d, { weekday: 'long' }),
    };
  }, [i, W, N, f, num, tag, date]);
}
export type Say = ReturnType<typeof useSay>;
