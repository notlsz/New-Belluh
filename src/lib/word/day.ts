// Don't say it (docs/dont-say-it.md): which word it is on which day, and when that day ends where somebody is. The same word for everybody who
// reads the language. Pure, so it's tested (tests/word.test.ts).

/** The word, a dry line about it, and two baits: what to ask or do to get it out of somebody. The two who play each get one of them. */
export type Entry = [word: string, line: string, bait: string, other: string];
export interface List { /** Days with a word of their own: "12-31", or one year's only: "2027-02-06" */ dated: Record<string, Entry>; words: Entry[] }

/** The first word anybody couldn't say */
export const START = '2026-12-26';
const at = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
/** How many words there have been */
export const numberOf = (day: string): number => Math.max(1, at(day) - at(START) + 1);
export const plus = (day: string, n: number): string => new Date((at(day) + n) * 86_400_000).toISOString().slice(0, 10);
export function wordOf(list: List, day: string): Entry {
  const own = list.dated[day] ?? list.dated[day.slice(5)]; if (own) return own; const n = list.words.length; return list.words[(((at(day) - at(START)) % n) + n) % n];
}
/** A color for each day, never the one of the day before */
export const COLORS = ['#ffd35c', '#8fdcb0', '#ffb08e', '#97c1f7', '#ffa9c8', '#bda6fb', '#7fd8d4'] as const;
export const colorOf = (day: string): string => COLORS[((at(day) - at(START)) % COLORS.length + COLORS.length) % COLORS.length];

/** Which day it is somewhere */
export function dayIn(tz: string, now = Date.now()): string {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); } catch { return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); }
}
export const zone = (): string => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
/** How far a place is ahead of Greenwich at a moment, in ms */
function ahead(tz: string, t: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(t).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000;
}
/** The midnight a day ends with, there. Where the clocks change that night too. */
export function endOf(day: string, tz: string): number {
  const wall = Date.parse(`${plus(day, 1)}T00:00:00Z`); try { let t = wall - ahead(tz, wall); t = wall - ahead(tz, t); return dayIn(tz, t) === day ? t + 3_600_000 : t; } catch { return wall; }
}
/** "4:12:09", "12:09", "0:09" */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** What nobody may ever be kept from saying, in any language: it's never a day's word, and nobody can ban it for somebody else */
export const NEVER = [
  'no', 'nope', 'stop', 'help', 'yes', 'dont', 'don’t', 'enough', 'let go', 'let me go', 'leave me alone', 'leave', 'it hurts', 'hurts', 'police', 'doctor', 'ambulance', 'emergency', 'i want to leave', 'break up', 'scared', 'afraid', 'i don’t want to', 'that’s enough', 'not now', 'not tonight', 'don’t touch me', 'get off me', 'go away',
  'いや', '嫌', 'だめ', 'ダメ', 'やめて', 'やめ', '助けて', '痛い', '警察', 'はい', 'いいえ', '別れる', '怖い', '帰りたい', 'したくない', '触らないで', '今日は無理',
  '싫어', '안 돼', '안돼', '하지 마', '하지마', '그만', '도와줘', '살려줘', '아파', '경찰', '아니요', '무서워', '헤어져', '집에 갈래', '싫어요', '안 돼요', '하지 마요', '그만해', '도와주세요', '살려주세요', '아파요', '무서워요', '만지지 마',
  '不', '不要', '别', '停', '救命', '帮我', '疼', '痛', '报警', '警察', '放开', '分手', '害怕', '我要回家', '别碰我', '住手',
  'non', 'arrête', 'arrete', 'stop', 'aide', 'aide-moi', 'au secours', 'j’ai mal', 'oui', 'lâche-moi', 'laisse-moi', 'j’ai peur', 'je veux pas', 'ça suffit', 'pas maintenant', 'pas ce soir', 'me touche pas',
  'basta', 'aiuto', 'fermati', 'smettila', 'lasciami', 'fa male', 'polizia', 'sì', 'ho paura', 'non voglio', 'adesso basta', 'non adesso', 'non stasera', 'non toccarmi',
  'nein', 'hör auf', 'hilfe', 'halt an', 'aufhören', 'lass mich', 'tut weh', 'polizei', 'ja', 'ich will nicht', 'ich hab angst', 'stopp', 'nicht jetzt', 'heute nicht', 'fass mich nicht an',
  'para', 'ayuda', 'socorro', 'suéltame', 'déjame', 'me duele', 'policía', 'sí', 'no quiero', 'tengo miedo', 'auxilio', 'para ya', 'ya basta', 'ahora no', 'hoy no', 'no me toques',
  'não', 'para', 'pare', 'ajuda', 'me solta', 'me larga', 'larga-me', 'dói', 'polícia', 'sim', 'não quero', 'tenho medo', 'para com isso', 'agora não', 'hoje não', 'não me toca', 'não me toques',
  // The languages only the game is played in (src/i18n/own)
  'nee', 'hou op', 'laat me los', 'laat me', 'pijn', 'politie', 'ik wil niet', 'ik ben bang', 'niet nu', 'vanavond niet', 'raak me niet aan', 'genoeg', 'help me',
  'hayır', 'hayir', 'dur', 'yapma', 'yeter', 'imdat', 'yardım', 'yardim', 'acıyor', 'polis', 'bırak', 'bırak beni', 'evet', 'korkuyorum', 'istemiyorum', 'şimdi olmaz', 'bu gece olmaz', 'dokunma', 'dokunma bana',
  'nie', 'przestań', 'pomocy', 'pomóż mi', 'boli', 'to boli', 'policja', 'puść mnie', 'zostaw mnie', 'tak', 'boję się', 'nie chcę', 'nie teraz', 'nie dzisiaj', 'nie dotykaj mnie', 'dość',
  'tidak', 'nggak', 'gak', 'jangan', 'berhenti', 'tolong', 'sakit', 'polisi', 'polis', 'lepaskan', 'takut', 'ya', 'iya', 'cukup', 'nggak mau', 'jangan sekarang', 'jangan sentuh', 'tak', 'tak nak', 'taknak', 'jangan pegang',
  'không', 'đừng', 'dừng lại', 'cứu', 'cứu tôi', 'giúp với', 'đau', 'đau quá', 'công an', 'cảnh sát', 'buông ra', 'sợ', 'sợ quá', 'không muốn', 'thôi đi', 'để tôi yên', 'đừng chạm vào',
  'ไม่', 'หยุด', 'ช่วยด้วย', 'ช่วย', 'เจ็บ', 'ตำรวจ', 'ปล่อย', 'กลัว', 'อย่า', 'ไม่เอา', 'ไม่อยาก', 'พอแล้ว', 'อย่ามาแตะ', 'ใช่',
  'لا', 'توقف', 'توقفي', 'خلاص', 'بس', 'كفى', 'النجدة', 'ساعدني', 'ساعدوني', 'يوجعني', 'الشرطة', 'اتركني', 'سيبني', 'نعم', 'خائف', 'خائفة', 'خايف', 'خايفة', 'لا أريد', 'مش عايز', 'مش عايزة', 'ما أبي', 'ليس الآن', 'لا تلمسني',
  'לא', 'די', 'תפסיק', 'תפסיקי', 'הצילו', 'עזרה', 'כואב', 'כואב לי', 'משטרה', 'עזוב אותי', 'עזבי אותי', 'כן', 'מפחד', 'מפחדת', 'לא רוצה', 'לא עכשיו', 'אל תיגע בי', 'אל תיגעי בי',
  'nej', 'sluta', 'hjälp', 'det gör ont', 'släpp mig', 'låt bli', 'rädd', 'jag vill inte', 'inte nu', 'inte i kväll', 'rör mig inte',
  'nei', 'slutt', 'hjelp', 'det gjør vondt', 'vondt', 'politi', 'slipp meg', 'la være', 'redd', 'jeg vil ikke', 'ikke nå', 'ikke i kveld', 'ikke rør meg',
  'hold op', 'hjælp', 'det gør ondt', 'ondt', 'slip mig', 'lad være', 'lad mig være', 'bange', 'ikke nu', 'ikke i aften', 'rør mig ikke',
  'nu', 'oprește-te', 'ajutor', 'ajută-mă', 'doare', 'mă doare', 'poliția', 'poliție', 'lasă-mă', 'dă-mi drumul', 'da', 'mi-e frică', 'nu vreau', 'nu acum', 'nu în seara asta', 'nu mă atinge', 'ajunge',
  'नहीं', 'मत', 'बस', 'बस करो', 'रुको', 'रुक जाओ', 'बचाओ', 'मदद', 'मदद करो', 'छोड़ो', 'छोड़ दो', 'दर्द', 'पुलिस', 'हाँ', 'डर', 'डर लग रहा है', 'नहीं चाहिए', 'अभी नहीं', 'आज नहीं', 'मत छुओ',
  'না', 'থামো', 'বাঁচাও', 'সাহায্য', 'সাহায্য করো', 'ছাড়ো', 'ছেড়ে দাও', 'ব্যথা', 'লাগছে', 'পুলিশ', 'হ্যাঁ', 'ভয়', 'ভয় লাগছে', 'চাই না', 'এখন না', 'আজ না', 'ছুঁয়ো না',
  '別', '幫我', '報警', '放開', '別碰我', '不行', '唔好', '唔要', '唔得', '停手', '好痛', '我驚', '唔好掂我', '放手', 'hindi', 'ayaw', 'ayoko', 'tama na', 'tulong', 'masakit', 'pulis', 'bitawan mo ako', 'oo', 'takot ako', 'huwag', 'wag',
];
const plain = (s: string) => s.normalize('NFKC').toLocaleLowerCase().replace(/[’'`´]/g, '’').replace(/[.,!?¿¡。、！？…"“”„«»「」؟،؛״׃।]/g, '').replace(/\s+/g, ' ').trim();
const SAFE = new Set(NEVER.map(plain));
/** Needed on their own, and part of half of what people say: "no worries" may be banned, "no" may not. The others may not be anywhere in it. */
const ALONE = new Set(['no', 'nope', 'yes', 'dont', 'don’t', 'enough', 'leave', 'いや', '嫌', 'はい', 'いいえ', '不', '别', '停', '疼', '痛', 'non', 'oui', 'aide', 'basta', 'sì', 'ja', 'nein', 'para', 'sí', 'não', 'pare', 'sim',
  'nee', 'pijn', 'genoeg', 'hayır', 'hayir', 'dur', 'yeter', 'evet', 'polis', 'nie', 'tak', 'boli', 'dość', 'tidak', 'nggak', 'gak', 'sakit', 'ya', 'iya', 'cukup', 'không', 'đau', 'sợ', 'ไม่', 'ช่วย', 'อย่า', 'ใช่', 'กลัว', 'ปล่อย', 'لا', 'بس', 'نعم', 'לא', 'די', 'כן', 'nej', 'nei', 'slutt', 'vondt', 'redd', 'rädd', 'ondt', 'bange', 'nu', 'da', 'ajunge',
  'नहीं', 'मत', 'बस', 'हाँ', 'डर', 'না', 'হ্যাঁ', 'লাগছে', '別', '不行', '唔好', '唔要', '唔得', 'hindi', 'oo', 'wag'].map(plain));
const INSIDE = [...SAFE].filter(w => !ALONE.has(w)), JOINED = /[\u3040-\u30ff\u3400-\u9fff\u0e00-\u0e7f]/;
/** Fine in a language, though it's one of those in another: "nie" is "never" in German and "no" in Polish, "tak" is "thanks" in Danish and "yes" in Polish */
const FINE: Record<string, string[]> = { de: ['nie', 'da', 'nu'], da: ['tak', 'nu', 'da'], nb: ['da'], sv: ['nu'], nl: ['nu', 'da'], es: ['ya', 'da'], fr: ['nu'], it: ['da', 'nu'], pt: ['da', 'nu'], en: ['ya', 'da', 'nu', 'tak'], tr: ['da', 'nu'] };
/** One that has to stay sayable: it's one of those, or it has one in it. Japanese, Chinese and Thai don't put a space between words. `list`: whose words they play with. */
export const needed = (word: string, list = ''): boolean => { const w = plain(word); if (FINE[list.split('-')[0]]?.includes(w)) return false; return SAFE.has(w) || INSIDE.some(x => (JOINED.test(x) ? w.includes(x) : ` ${w} `.includes(` ${x} `))); };
