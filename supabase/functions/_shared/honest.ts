// What keeps Bella from saying what she can't know. On December 26, 2026 she was put forty things couples ask (scripts/bella-exam.mjs)
// and made up a dry Saturday, a beach day in September that never was, and a reminder "every Friday" that would have come once. A small,
// quick model does that when nothing stops it, so this does: before an answer goes out it's held against what was asked and which tools
// ran. When it can't be true yet she's told why, privately, and given the tool that would make it so. Too eager costs a second; too shy
// tells two people a memory that isn't theirs. Pure, tested in all nine languages (tests/honest.test.ts).

import { onlyThanks, saysDone } from './agent.ts';
import { linksIn } from './outside.ts';

/** Only finding out: none of these saves, sets, sends or gets anything ready */
export const LOOKS = new Set(['look_back', 'look_outside', 'look_up', 'read_link', 'when_free', 'find_spots', 'find_research', 'look_in_photos', 'take_time']);

// ---------- What was asked ----------

const WEATHER = /\bweather\b|\bforecast\b|\b(?:will|gonna|going to|does|is) (?:it|there) (?:be )?(?:gonna |going to )?(?:rain|snow|sunny|warm|cold|hot|windy|freez|storm)|\brain(?:ing|y)? (?:on|this|today|tonight|tomorrow|later)|\b(?:sunset|sunrise|sun (?:set|rise|go(?:es)? down|come(?:s)? up))\b|\bumbrella\b|\bhow (?:cold|hot|warm) (?:is|will)|天気|雨(?:が)?(?:降|ふ)|雪(?:が)?(?:降|ふ)|晴れ(?:る|ますか|そう)|日の入り|日没|日の出|傘|날씨|비 ?(?:가 )?(?:와|올|오나|오니|내리)|눈 ?(?:이 )?(?:와|올)|일몰|일출|우산|天气|下雨|下雪|会不会.{0,4}(?:雨|雪|冷|热)|日落|日出|带伞|\b(?:météo|il va (?:pleuvoir|neiger)|(?:va|fera)[- ]t[- ]il (?:beau|froid|chaud|pleuvoir)|coucher du soleil|lever du soleil|parapluie)(?!\p{L})|\b(?:che tempo|pioverà|piove|nevicherà|previsioni|tramonto|alba|ombrello)(?!\p{L})|\b(?:wetter|regnet es|regnen|schneit|schneien|sonnenuntergang|sonnenaufgang|regenschirm)\b|\b(?:qué tiempo|va a llover|lloverá|llueve|nevará|pronóstico|atardecer|puesta de sol|amanecer|paraguas)(?!\p{L})|\b(?:vai chover|chove|vai nevar|previsão do tempo|como (?:vai estar|está) o tempo|pôr do sol|nascer do sol|guarda-chuva)\b/iu;
const PAST = /\bwhen (?:did|was|were) (?:we|he|she|they|i|it|our|my|the)\b|\bhow (?:many times|often) (?:did|have|has) (?:we|i|he|she|they)\b|\b(?:did|have|has) (?:we|i|he|she|they) ever\b|\b(?:last time|first time) (?:we|i|he|she|they|that)\b|\bwhat (?:was|were|did) (?:that|the|we|it called|i say|he say|she say|they say|we doing)\b|\bwhere (?:did|was|were) (?:we|that|the|i|he|she)\b|\b(?:a|one|two|three|\d+) (?:year|month|week)s? ago\b|\bthis (?:day|time|week) last (?:year|month)\b|\blast (?:summer|winter|spring|fall|autumn|year|christmas)\b|\bremember (?:when|that|the)\b|いつ(?:だった|だっけ|行った|言った|会った|始)|何回.{0,12}(?:た|った)|(?:一|1|２|2|三|3)年前|去年|(?:何|どこ)だった(?:っけ|け)|って(?:何|どこ|いつ)だっけ|行ったこと(?:ある|あった)|언제 ?(?:였|했|갔|만났|처음)|몇 번.{0,10}(?:했|갔|봤)|작년|(?:일|1|2|3|이|삼) ?년 전|뭐였(?:지|더라)|어디였(?:지|더라)|간 적|什么时候.{0,12}(?:过|了|的)|几次|去年|前年|(?:一|两|三|\d) ?年前|叫什么来着|去过|哪(?:里|儿|家).{0,6}来着|\bquand (?:est-ce qu|avons|as-tu|a-t-|on (?:a|est)|nous|il a|elle a)|\bcombien de fois\b|\bon a déjà(?!\p{L})|\bl['’](?:an|année|été|hiver) dernier|\bil y a (?:un|deux|trois|\d+) (?:an|mois)|\bc['’]était (?:quoi|où|quand)|\bs['’]appelait\b|\bquando (?:abbiamo|siamo|ha|è stat|ci siamo|fomos|dissemos|foi|a gente)|\bquante volte\b|\bsiamo mai\b|\b(?:l['’]anno|l['’]estate|il mese) scors|\b(?:un|due|tre|\d+) (?:anno|anni|mesi) fa\b|\bcome si chiamava\b|\bwann (?:haben|waren|hat|war|sind)\b|\bwie oft (?:haben|waren|sind)\b|\b(?:haben|waren|sind) wir (?:je|jemals|schon mal)\b|\bletzte[ns]? (?:jahr|sommer|winter|monat)\b|\bvor (?:einem|zwei|drei|\d+) (?:jahr|monat)|\bwie hieß(?!\p{L})|\bcuándo (?:fue|fuimos|dij|nos|empez)|\bcuántas veces\b|\bhemos (?:ido|estado) alguna\b|\bel (?:año|verano|mes) pasado\b|\bhace (?:un|dos|tres|\d+) (?:año|mes)|\bcómo se llamaba\b|\bquantas vezes\b|\bjá (?:fomos|estivemos)\b|\b(?:ano|verão|mês) passado\b|\bhá (?:um|dois|três|\d+) (?:ano|mes)|\bcomo (?:se|é que se) chamava\b/iu;
const AGAIN = /\bevery (?:single |other )?(?:day|night|morning|evening|week|weekday|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday|first)|\b(?:each|once a) (?:day|week|month|year)\b|\b(?:daily|weekly|monthly)\b|\bon (?:sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays)\b|毎(?:日|朝|晩|週|月|年)|매(?:일|주|달|월|년|주말)|(?:월|화|수|목|금|토|일)요일마다|每(?:天|晚|周|週|个?月|年|个?星期)|\b(?:chaque|tous les|toutes les) (?:jour|soir|matin|semaine|mois|an|dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)|\b(?:ogni|tutti i|tutte le) (?:giorno|giorni|sera|mattina|settimana|mese|anno|domenica|lunedì|martedì|mercoledì|giovedì|venerdì|sabato)|\bjede[nrs]? (?:tag|abend|morgen|woche|monat|jahr|sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)|\b(?:cada|todos los|todas las|todos os|todas as|todo|toda) (?:día|días|dia|dias|noche|noches|noite|noites|mañana|manhã|semana|semanas|mes|mês|meses|año|ano|domingo|domingos|lunes|segunda|martes|terça|miércoles|quarta|jueves|quinta|viernes|sexta|sábado|sábados)/iu;
// Something with many parts, to be taken care of from one end to the other
const BIG = /\b(?:handle|take care of|sort out|organi[sz]e|do) (?:it |this |that )?(?:all|everything|the whole thing)\b|\bplan (?:us |me |out )?(?:our|my|a|an|the|this|his|her|their|\w+['’]s) (?:(?:whole|entire|full|perfect|romantic|first|next|surprise) )*(?:day|weekend|saturday|sunday|friday|monday|tuesday|wednesday|thursday|trip|honeymoon|anniversary|birthday|holiday|vacation|getaway|week|proposal)\b|\bday by day\b|\bstart to finish\b|\bitinerary\b|(?:全部|ぜんぶ)(?:おまかせ|任せ|お願い|やって)|(?:一日|週末|旅行|記念日|誕生日|デート)(?:の)?(?:プラン|計画)(?:を)?(?:立て|考え|作っ|組ん)|(?:전부|다) ?(?:맡길|알아서|해 ?줘)|(?:하루|주말|여행|기념일|생일)(?:을|를)? ?(?:통째로 |전부 |다 )?(?:계획|짜 ?줘|준비)|(?:全部|都)(?:交给你|帮我(?:搞定|安排))|(?:安排|计划|规划)(?:一下)?(?:我们的?)?(?:一整天|整个?周末|周末|旅行|纪念日|生日|蜜月)|\b(?:occupe-toi|charge-toi) de tout\b|\b(?:organise|planifie|prépare)(?:-nous|-moi)? (?:notre|mon|son|un|une|tout)(?: \w+)? ?(?:journée|week-end|weekend|samedi|dimanche|voyage|anniversaire|lune de miel)?|\b(?:pensa|pensaci) (?:tu )?a tutto\b|\b(?:organizza|pianifica)(?:ci|mi)? (?:il|la|un|una|tutto|tutta)|\bkümmere? dich um alles\b|\bplan(?:e|t)? (?:uns |mir )?(?:unseren?|den|das|einen?|ein) (?:ganzen? |perfekten? )*(?:tag|wochenende|samstag|sonntag|reise|jahrestag|geburtstag)|\b(?:encárgate|ocúpate) de todo\b|\b(?:organiza|planea|planéa|prepara)(?:nos|me)? (?:nuestro|nuestra|un|una|el|la|todo|su)|\b(?:cuida|toma conta|trata) de tudo\b|\b(?:organiza|planeja|planeia)(?: pra gente| para nós)? (?:nosso|nossa|um|uma|o|a|todo)/iu;
// "Show me", "play", "open": it's in the app, so it opens
const SHOW = /^(?:please |hey |bella,? |can you |could you )*(?:show (?:me|us)|open|take (?:me|us) to|let (?:me|us) (?:see|hear)|play|go to) (?:the |our |my |today['’]s )?(?:\w+ )?(?:kiss|kisses|museum|song|map|word|drawings?|picks|colou?rs?|journal|settings|calendar|notifications|goals|dates?|afterglow|memories|memory)\b|\bwhat(?:['’]s| is) (?:today['’]s|the) word\b|(?:キス|美術館|ミュージアム|曲|歌|地図|今日の(?:ことば|言葉)|日記|設定)(?:を)?(?:見せて|開いて|流して|かけて|聴かせて)|(?:키스|미술관|노래|지도|오늘의 단어|일기|설정)(?:를|을|좀)? ?(?:보여|열어|틀어|들려)|(?:打开|给我看|看看|放一?下?|播放)(?:我们的?)?(?:.{0,4})?(?:吻|博物馆|歌|地图|日记|设置|今天的词)|\b(?:montre(?:-moi|-nous)?|ouvre|mets|joue) (?:notre|nos|la|le|les|mon|ma) (?:plus long )?(?:baiser|musée|chanson|carte|mot|journal|réglages)|\b(?:mostrami|mostraci|fammi vedere|apri|metti|suona) (?:il |la |le |i |l['’])?(?:nostr[oa] )?(?:bacio|museo|canzone|mappa|parola|diario|impostazioni)|\b(?:zeig(?:e)? (?:mir|uns)|öffne|spiel(?:e)?) (?:unser(?:en|e|em)?|den|die|das|mein(?:e|en)?) (?:längsten )?(?:kuss|museum|lied|song|karte|wort|tagebuch|einstellungen)|\b(?:enséñame|muéstrame|abre|pon|reproduce) (?:nuestr[oa]s?|el|la|los|las|mi) (?:\w+ )?(?:beso|museo|canción|mapa|palabra|diario|ajustes|configuración)|\b(?:mostra|abre|toca|põe)(?:-me| pra mim)? (?:(?:o|a|os|as) )?(?:noss[oa] )?(?:\w+ )?(?:beijo|museu|música|mapa|palavra|diário|configurações|definições)/iu;
export const asksBig = (t: string) => BIG.test(t);
export const asksShow = (t: string) => SHOW.test(t);
export const asksWeather = (t: string) => WEATHER.test(t);
export const asksPast = (t: string) => PAST.test(t);
export const asksAgain = (t: string) => AGAIN.test(t);

// ---------- Dates in what she says ----------

const MONTHS: Record<string, number> = {};
[['january', 'jan', 'janvier', 'gennaio', 'januar', 'jänner', 'enero', 'janeiro'], ['february', 'feb', 'février', 'febbraio', 'februar', 'febrero', 'fevereiro'], ['march', 'mar', 'mars', 'marzo', 'märz', 'março'], ['april', 'apr', 'avril', 'aprile', 'abril'], ['may', 'mai', 'maggio', 'mayo', 'maio'], ['june', 'jun', 'juin', 'giugno', 'juni', 'junio', 'junho'], ['july', 'jul', 'juillet', 'luglio', 'juli', 'julio', 'julho'], ['august', 'aug', 'août', 'agosto'], ['september', 'sep', 'sept', 'septembre', 'settembre', 'septiembre', 'setembro'], ['october', 'oct', 'octobre', 'ottobre', 'oktober', 'octubre', 'outubro'], ['november', 'nov', 'novembre', 'noviembre', 'novembro'], ['december', 'dec', 'décembre', 'dicembre', 'dezember', 'diciembre', 'dezembro']].forEach((names, i) => names.forEach(n => { MONTHS[n] = i + 1; }));
const NAME = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');
const D1 = new RegExp(`\\b(${NAME})\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)`, 'giu'), D2 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th|er|º|\\.)? (?:of |de |do )?(${NAME})(?![\\p{L}])`, 'giu');
/** Every day and month named in a text, as "10-12" */
export function daysIn(text: string): Set<string> {
  const out = new Set<string>(), add = (m: number, d: number) => { if (m >= 1 && m <= 12 && d >= 1 && d <= 31) out.add(`${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`); };
  for (const m of text.matchAll(/\b\d{4}-(\d{2})-(\d{2})/g)) add(+m[1], +m[2]);
  for (const m of text.matchAll(D1)) add(MONTHS[m[1].toLowerCase()], +m[2]);
  for (const m of text.matchAll(D2)) add(MONTHS[m[2].toLowerCase()], +m[1]);
  for (const m of text.matchAll(/(\d{1,2}) ?(?:月|월) ?(\d{1,2}) ?(?:日|일|号|號)/g)) add(+m[1], +m[2]);
  return out;
}

// ---------- The answer, held against it ----------

export interface Amiss { why: string; only: string[]; now?: boolean }      // now: she's given nothing but the tool, straight away
/** What can be insisted on: it's for them alone, reaches nobody else and costs nothing */
const OWN = ['remind_me', 'do_later', 'write_entry', 'save_date', 'remember_fact'];

/** What's wrong with an answer that's about to go out. `ran`: the tools that worked this turn; `given`: everything she was shown. */
export function amiss(ask: string, said: string, ran: readonly string[], given = ''): Amiss | null {
  const has = (t: string) => ran.includes(t), did = ran.some(t => !LOOKS.has(t));
  if (linksIn(ask).length && !has('read_link') && !did) return { why: 'They sent a link and you have not opened it. You know nothing about that page yet: open it now with read_link.', only: ['read_link'], now: true };
  if (asksAgain(ask) && !has('do_later') && !has('stop_doing') && !has('date_night') && !has('set_goal') && (has('remind_me') || (!did && saysDone(said)))) return { why: 'They asked for something that comes again and again. remind_me comes only once. Set it with do_later and its every, and do not say it is set before it is.', only: ['do_later'], now: true };
  if (!has('in_app') && !did && asksShow(ask)) return { why: 'They want to see or hear it, and it is in the app: open it with in_app, and answer in the same breath.', only: ['in_app'], now: true };
  if (!ran.length && asksWeather(ask)) return { why: 'You cannot see the weather or the sun from here, and you wrote as if you could. Look now with look_outside.', only: ['look_outside'], now: true };
  if (!ran.length && asksPast(ask)) return { why: 'You are only shown their last pages, and this is about earlier. You have not looked, so you do not know. Look now with look_back.', only: ['look_back'], now: true };
  if (!did && !onlyThanks(ask) && saysDone(said)) return { why: 'It says something is done, but no tool did it this time, so nothing has been saved, set or sent. If their last message asks for it, call the tool now, and if it cannot be done, say so plainly. If you did it earlier in this conversation, it still stands: do not do it again, just answer them. If they asked for nothing, answer them again without saying it is done.', only: OWN };
  if (asksPast(ask) && given) {
    const known = daysIn(given), made = [...daysIn(said)].filter(d => !known.has(d));
    if (made.length) return { why: `You wrote a date (${made.join(', ')}) that is nowhere in what you were shown. Never make one up. Use only the dates you found, or say you can't find it.`, only: [] };
  }
  return null;
}
