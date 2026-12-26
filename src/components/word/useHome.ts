// Whose words somebody plays with, and what a slip costs where they are (docs/dont-say-it.md, "At home")
import { useMemo } from 'react';
import { useI18n } from '../../i18n';
import type word from '../../i18n/ui/word';
import { costAt, costsOf, listFor, type Cost } from '../../lib/word/where';
import type { Table } from '../../lib/word/table';

export interface Home { list: string; costs: (two: boolean) => Cost[]; /** What a slip costs at a table somebody set, in this reader's own words where they have some for it */ costOf: (t: Pick<Table, 'two' | 'cost' | 'price'>) => Cost }
export function useHome(T: Pick<typeof word.en, 'costs2' | 'costsN'>): Home {
  const { lang, country, place, mine, own } = useI18n(), list = listFor({ lang, country, place, mine: own ?? mine });
  return useMemo(() => { const costs = (two: boolean) => costsOf(list, T, two); return { list, costs, costOf: t => costAt(costs(t.two), t.cost, t.price) }; }, [list, T]);
}
