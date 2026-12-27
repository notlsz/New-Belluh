// When they'd go, read from their own words, for when Bella looks for a place and forgets to say when: "金曜の夜" and nothing passed on means
// a list of what's open at this very minute, on a Sunday morning. One day and one hour, in the languages the app speaks; two different days in one
// message, or "now", and it says nothing. Pure, tested in tests/said.test.ts.

// "amanhã" ends in a letter that \b takes for the end of a word already
const L = '[\\p{Script=Latin}\\p{N}]', edge = `(?:(?<=${L})(?!${L})|(?<!${L})(?=${L}))`, w = (re: RegExp) => new RegExp(re.source.replace(/\\b/g, edge), re.flags);
const DAYS: [RegExp, number][] = ([
  [/\bsundays?\b|日曜|일요일|周日|週日|星期[日天]|礼拜[日天]|禮拜[日天]|\bdimanche\b|\bdomenica\b|\bsonntag|\bdomingo\b/iu, 0], [/\bmondays?\b|月曜|월요일|周一|週一|星期一|礼拜一|禮拜一|\blundi\b|\blunedì|\bmontag|\blunes\b|\bsegunda-feira\b|\b(?:na|nesta|essa|esta|próxima) segunda\b/iu, 1],
  [/\b(?:tuesdays?|tues)\b|火曜|화요일|周二|週二|星期二|礼拜二|禮拜二|\bmardi\b|\bmartedì|\bdienstag|\bmartes\b|\bterça(?:-feira)?\b/iu, 2], [/\bwednesdays?\b|水曜|수요일|周三|週三|星期三|礼拜三|禮拜三|\bmercredi\b|\bmercoledì|\bmittwoch|\bmiércoles\b|\bmiercoles\b|\bquarta-feira\b|\b(?:na|nesta|essa|esta|próxima) quarta\b/iu, 3],
  [/\b(?:thursdays?|thurs)\b|木曜|목요일|周四|週四|星期四|礼拜四|禮拜四|\bjeudi\b|\bgiovedì|\bdonnerstag|\bjueves\b|\bquinta-feira\b|\b(?:na|nesta|essa|esta|próxima) quinta\b/iu, 4], [/\b(?:fridays?|fri)\b|金曜|금요일|周五|週五|星期五|礼拜五|禮拜五|\bvendredi\b|\bvenerdì|\bfreitag|\bviernes\b|\bsexta(?:-feira)?\b/iu, 5],
  [/\bsaturdays?\b|土曜|토요일|周六|週六|星期六|礼拜六|禮拜六|\bsamedi\b|\bsabato\b|\bsamstag|\bsonnabend|\bsábado\b|\bsabado\b/iu, 6],
] as [RegExp, number][]).map(([re, d]) => [w(re), d]);
const TODAY = w(/\b(?:today|tonight|this (?:evening|afternoon|morning))\b|今日|今夜|今晩|きょう|오늘|今天|今晚|\baujourd['’]hui\b|\bce (?:soir|midi|matin)\b|\bcet après-midi\b|\b(?:oggi|stasera|stanotte|stamattina)\b|\bheute\b|\bhoy\b|\besta (?:noche|tarde)\b|\bhoje\b/iu);
const TOMORROW = w(/\btomorrow\b|明日|あした|あす|내일|明天|明晚|\bdemain\b|\bdomani\b|\bmorgen (?:abend|nachmittag|mittag|früh|vormittag)\b|(?<!(?:guten|heute|am|jeden) )\bmorgen\b(?! (?:essen|kaffee))|(?<!(?:por|de|en) la )(?<!esta )\bmañana\b|\bamanhã\b/iu);
const AFTER = w(/\bday after tomorrow\b|明後日|あさって|모레|后天|後天|\baprès-demain\b|\bdopodomani\b|\bübermorgen\b|\bpasado mañana\b|\bdepois de amanhã\b/iu);
const WEEKEND = w(/\bweekends?\b|\bweek-ends?\b|週末|주말|周末|\bwochenende|\bfin de semana\b|\bfinde\b|\bfim de semana\b/iu);
const NOW = w(/\b(?:right now|now|at the moment|currently)\b|今から|今すぐ|いま|지금|现在|現在|马上|\bmaintenant\b|\btout de suite\b|\b(?:adesso|ora|subito)\b|\b(?:jetzt|gerade|sofort)\b|\b(?:ahora|ahorita|ya mismo)\b|\bagora\b/iu);
// The part of the day, and the hour somebody means by it
const PARTS: [RegExp, number, 'am' | 'pm'][] = ([
  [/\bbreakfast\b|朝ごはん|朝ご飯|朝食|아침|早餐|早饭|\bpetit[- ]déj|\bcolazione\b|\bfrühstück|\bdesayun|\bcafé da manhã\b|\bpequeno-almoço\b/iu, 9 * 60, 'am'], [/\bbrunch|ブランチ|브런치|早午餐/iu, 11 * 60, 'am'], [/\bmorning\b|朝|午前|오전|早上|上午|\bmatin\b|\b(?:mattina|stamattina|mattino)\b|\b(?:morgens|vormittag|früh)\b|\bla mañana\b|\bmanhã\b/iu, 10 * 60, 'am'],
  [/\b(?:lunch|noon|midday)\b|ランチ|昼|お昼|점심|낮|午饭|午餐|中午|\b(?:déjeuner|midi)\b|\b(?:pranzo|mezzogiorno)\b|\bmittag|\b(?:almuerzo|almorzar|mediodía|comer)\b|\b(?:almoço|almoçar|meio-dia)\b/iu, 12 * 60 + 30, 'pm'], [/\bafternoon\b|午後|昼過ぎ|오후|下午|\baprès-midi\b|\bpomeriggio\b|\bnachmittag|\bla tarde\b|\bà tarde\b/iu, 15 * 60, 'pm'],
  [/\b(?:late|nightcap|after midnight|midnight)\b|深夜|夜遅く|밤늦게|늦은 밤|심야|宵夜|夜宵|\btard\b|\btardi\b|\bspät|\btarde da noite\b/iu, 22 * 60, 'pm'], [/\b(?:evening|night|tonight|dinner|supper|sunset)\b|夜|晩|夕方|夕食|ディナー|저녁|밤|晚|夜|傍晚|\b(?:soir|soirée|dîner|dîne|nuit)\b|\b(?:sera|stasera|cena|cenare|notte)\b|abend|nacht|\b(?:noche|cena|cenar)\b|\b(?:noite|jantar)\b/iu, 19 * 60, 'pm'],
] as [RegExp, number, 'am' | 'pm'][]).map(([re, m, half]) => [w(re), m, half]);
const HAN: Record<string, number> = { 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
const FRENCH = w(/\b(?:à|vers|pour) (\d{1,2}) ?h(?:eures?)?([0-5]\d)?\b|\b(\d{1,2})h([0-5]\d)?\b/iu), PLAIN = w(/\b(?:at|around|by|um|gegen|ab|alle|verso le|per le|to|until|a las|sobre las|às|as|umas|para as|zu|auf) (halb )?(\d{1,2})(?::([0-5]\d))?(?: uhr)?\b(?! ?(?:%|€|\$|people|of|personas|persone|personen|pessoas|km|min))/iu);
/** Minutes after midnight, and whether that's as good as it was said: "7" is not yet seven in the evening */
function hourIn(t: string): { m: number; sure: boolean } | null {
  let x = /\b(\d{1,2})(?::|\.|h)?([0-5]\d)? ?(a|p)\.?m\b\.?/iu.exec(t); if (x) { const h = (+x[1] % 12) + (x[3].toLowerCase() === 'p' ? 12 : 0); return +x[1] <= 12 ? { m: h * 60 + +(x[2] ?? 0), sure: true } : null; }
  x = /(?<![\d$€£¥:/.-])([01]?\d|2[0-3])[:：]([0-5]\d)(?![\d:])/u.exec(t); if (x) return { m: +x[1] * 60 + +x[2], sure: +x[1] > 12 || x[1].length === 2 };
  x = /(?<![\d$€£¥])([01]?\d|2[0-3]) ?(?:時|时|點|点|시)(?!間|间|간)(半|반| ?([0-5]\d) ?(?:分|분))?/u.exec(t); if (x) return { m: +x[1] * 60 + (x[2] ? +(x[3] ?? 30) : 0), sure: +x[1] > 12 };
  x = /(十[一二]|[一二两兩三四五六七八九十])[点點時](半)?/u.exec(t); if (x) return { m: HAN[x[1]] * 60 + (x[2] ? 30 : 0), sure: false };
  x = FRENCH.exec(t); if (x) { const h = +(x[1] ?? x[3]); return h < 24 ? { m: h * 60 + +(x[2] ?? x[4] ?? 0), sure: h > 12 } : null; }
  x = PLAIN.exec(t); if (x && +x[2] < 24 && +x[2] > 0) return { m: +x[2] * 60 + +(x[3] ?? 0) - (x[1] ? 30 : 0), sure: +x[2] > 12 };
  return null;
}

/** "Friday evening", "明日の夜7時", "samedi midi": YYYY-MM-DDTHH:MM on their clock, or null when they didn't say, or said more than one */
export function whenToGo(text: string, tz: string, now = new Date(), daytime = false): string | null {
  const t = text.normalize('NFC').slice(0, 600), p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
  const today = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), minute = +p.hour * 60 + +p.minute;
  const named = DAYS.filter(([re]) => re.test(t)).map(([, d]) => (d - today + 7) % 7), after = AFTER.test(t), days = new Set<number>(named);
  if (after) days.add(2); else if (TOMORROW.test(t)) days.add(1);
  if (TODAY.test(t)) days.add(0);
  if (!days.size && WEEKEND.test(t)) days.add(today === 0 ? 0 : 6 - today);
  const part = PARTS.find(([re]) => re.test(t.replace(TOMORROW, ' '))), said = hourIn(t);
  if (days.size > 1 || (!days.size && (NOW.test(t) || (!part && !said)))) return null;
  let m = said ? said.m : part ? part[1] : daytime ? 14 * 60 : 19 * 60;
  // "Seven" is in the evening, unless it's for breakfast; "ten" with nobody saying which stays in the morning only for breakfast too
  if (said && !said.sure && m < 12 * 60 && part?.[2] !== 'am' && m >= 60) m += 12 * 60;
  let plus = [...days][0] ?? 0;
  // Today at an hour that's gone: a weekday means the next one, "tonight" means now
  if (plus === 0 && m < minute - 30) { if (named.length) plus = 7; else if (TODAY.test(t)) return null; else plus = 1; }
  const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + plus)).toISOString().slice(0, 10);
  return `${d}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** An instant on their own clock, as YYYY-MM-DDTHH:MM */
export const onTheirClock = (iso: string, tz: string): string => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(iso)).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; };
/** "Push it to 8": eight in the evening when it was at six in the evening. The half of the day nobody said is the one it was in. Times as YYYY-MM-DDTHH:MM on their clock. */
export function sameHalf(at: string, was: string, text: string): string {
  const said = hourIn(text.normalize('NFC')), on = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(at), old = /T(\d{2}):(\d{2})/.exec(was);
  if (!on || !old || !said || said.sure || PARTS.some(([re]) => re.test(text.replace(TOMORROW, ' ')))) return at;
  const h = +on[2], other = (h + 12) % 24, m = +old[1] * 60 + +old[2], far = (x: number) => Math.abs(x * 60 + +on[3] - m);
  return far(other) < far(h) ? `${on[1]}T${String(other).padStart(2, '0')}:${on[3]}` : at;
}
