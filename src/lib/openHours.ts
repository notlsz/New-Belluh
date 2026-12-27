// When a place is open on the day they'd go, written the way it's written where they live: "Tue 5:00 – 10:00 PM", "火 17:00～22:00".
// The map keeps it as "Tu-Th 17:00-22:00; Fr-Su 11:00-15:00", which is nobody's language. No words of ours in it, so it's right in every one.

/** Minutes after midnight, past 1440 into the night; none when it's closed all day */
export interface OpenOn { day: string; spans: [number, number][] }

// Newer than the types this project is built with, and in every browser it runs in
interface Range { formatRange(a: Date, b: Date): string; formatRangeToParts(a: Date, b: Date): { source: string; value: string }[] }
const and = (tag: string, list: string[]): string => { const L = (Intl as unknown as { ListFormat?: new (t: string, o: object) => { format(l: string[]): string } }).ListFormat; return L ? new L(tag, { style: 'narrow', type: 'conjunction' }).format(list) : list.join(', '); };

/** Null when nobody knows, or when it's closed then: a card doesn't say what Bella says better */
export function openLine(on: OpenOn | null | undefined, tag: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(on?.day ?? '');
  if (!on || !m || !Array.isArray(on.spans) || !on.spans.length) return null;
  try {
    const at = (min: number) => new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 0, min)), t = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) as Intl.DateTimeFormat & Range;
    const day = new Intl.DateTimeFormat(tag, { weekday: 'short', timeZone: 'UTC' }).format(at(0));
    // What stands between two times there: a dash, a wave. Two that end on the same side of noon share it, as people write them.
    const between = t.formatRangeToParts(at(540), at(1260)).find(p => p.source === 'shared' && /\S/.test(p.value))?.value.replace(/[\p{L}\p{N}]/gu, '') || ' – ';
    const span = ([from, to]: [number, number]) => {
      if (from <= 0 && to >= 1440) return new Intl.NumberFormat(tag, { style: 'unit', unit: 'hour' }).format(24);
      // Past midnight the range would spell out both dates; and a sign in Japan says 17:00, not 17時00分
      const one = to < 1440 ? t.formatRange(at(from), at(to)) : ''; return one && !/[時分]/.test(one) ? one : `${t.format(at(from))}${between}${t.format(at(to))}`;
    };
    return `${day} ${and(tag, on.spans.slice(0, 3).map(span))}`;
  } catch { return null; }
}
