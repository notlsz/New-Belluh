// One language's words, fetched when somebody plays in it (src/lib/word/lists).
import { useEffect, useState } from 'react';
import type { List } from './day';

const listing = import.meta.glob('./lists/*.ts') as Record<string, () => Promise<{ default: List }>>, lists = new Map<string, List>();
export const loadList = async (id: string): Promise<List> => { const had = lists.get(id); if (had) return had; const l = (await (listing[`./lists/${id}.ts`] ?? listing['./lists/en.ts'])()).default; lists.set(id, l); return l; };
/** As soon as they're here */
export function useList(id: string | undefined): List | null { const [l, set] = useState<List | null>(() => (id ? lists.get(id) ?? null : null)); useEffect(() => { if (!id) return; let off = false; void loadList(id).then(x => { if (!off) set(x); }).catch(() => {}); return () => { off = true; }; }, [id]); return l; }
