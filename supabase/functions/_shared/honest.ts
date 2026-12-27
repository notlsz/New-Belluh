// What keeps Bella from saying what she can't know. On December 26, 2026 she was put forty things couples ask (scripts/bella-exam.mjs)
// and made up a dry Saturday, a beach day in September that never was, and a reminder "every Friday" that would have come once. A small,
// quick model does that when nothing stops it, so this does: before an answer goes out it's held against what was asked and which tools
// ran. When it can't be true yet she's told why, privately, and given the tool that would make it so. Too eager costs a second; too shy
// tells two people a memory that isn't theirs. Pure, tested in all nine languages (tests/honest.test.ts).

import { onlyThanks, saysDone, toHerself } from './agent.ts';
import { linksIn } from './outside.ts';
import { fold } from './ownmap.ts';
import { wanted } from './places.ts';

/** Only finding out: none of these saves, sets, sends or gets anything ready */
export const LOOKS = new Set(['look_back', 'look_outside', 'look_up', 'read_link', 'when_free', 'find_spots', 'find_research', 'look_in_photos', 'take_time']);

// ---------- What was asked ----------

const WEATHER = /\bweather\b|\bforecast\b|\b(?:will|gonna|going to|does|is) (?:it|there) (?:be )?(?:gonna |going to )?(?:rain|snow|sunny|warm|cold|hot|windy|freez|storm)|\brain(?:ing|y)? (?:on|this|today|tonight|tomorrow|later)|\b(?:sunset|sunrise|sun (?:set|rise|go(?:es)? down|come(?:s)? up))\b|\bumbrella\b|\bhow (?:cold|hot|warm) (?:is|will)|天気|雨(?:が)?(?:降|ふ)|雪(?:が)?(?:降|ふ)|晴れ(?:る|ますか|そう)|日の入り|日没|日の出|傘|날씨|비 ?(?:가 )?(?:와|올|오나|오니|내리)|눈 ?(?:이 )?(?:와|올)|일몰|일출|우산|天气|下雨|下雪|会不会.{0,4}(?:雨|雪|冷|热)|日落|日出|带伞|\b(?:météo|il va (?:pleuvoir|neiger)|(?:va|fera)[- ]t[- ]il (?:beau|froid|chaud|pleuvoir)|coucher du soleil|lever du soleil|parapluie)(?!\p{L})|\b(?:che tempo|pioverà|piove|nevicherà|previsioni|tramonto|alba|ombrello)(?!\p{L})|\b(?:wetter|regnet es|regnen|schneit|schneien|sonnenuntergang|sonnenaufgang|regenschirm)\b|\b(?:qué tiempo|va a llover|lloverá|llueve|nevará|pronóstico|atardecer|puesta de sol|amanecer|paraguas)(?!\p{L})|\b(?:vai chover|chove|vai nevar|previsão do tempo|como (?:vai estar|está) o tempo|pôr do sol|nascer do sol|guarda-chuva)\b/iu;
const PAST = /\bwhen (?:did|was|were) (?:we|he|she|they|i|it|our|my|the)\b|\bhow (?:many times|often) (?:did|have|has) (?:we|i|he|she|they)\b|\b(?:did|have|has) (?:we|i|he|she|they) ever\b|\b(?:last time|first time) (?:we|i|he|she|they|that)\b|\bwhat (?:was|were|did) (?:that|the|we|it called|i say|he say|she say|they say|we doing)\b|\bwhere (?:did|was|were) (?:we|that|the|i|he|she)\b|\b(?:a|one|two|three|\d+) (?:year|month|week)s? ago\b|\bthis (?:day|time|week) last (?:year|month)\b|\blast (?:summer|winter|spring|fall|autumn|year|christmas)\b|\bremember (?:when|that|the)\b|いつ(?:だった|だっけ|行った|言った|会った|始)|何回.{0,12}(?:た|った)|(?:一|1|２|2|三|3)年前|去年|(?:何|どこ)だった(?:っけ|け)|って(?:何|どこ|いつ)だっけ|行ったこと(?:ある|あった)|언제 ?(?:였|했|갔|만났|처음)|몇 번.{0,10}(?:했|갔|봤)|작년|(?:일|1|2|3|이|삼) ?년 전|뭐였(?:지|더라)|어디였(?:지|더라)|간 적|什么时候.{0,12}(?:过|了|的)|几次|去年|前年|(?:一|两|三|\d) ?年前|叫什么来着|去过|哪(?:里|儿|家).{0,6}来着|\bquand (?:est-ce qu(?:e |['’])(?:on|nous|il|elle|tu|je) (?:a|as|ai|est|es|avons|s['’]est|nous sommes)(?!\p{L})(?! (?:libres?|dispo))|avons|as-tu|a-t-|on (?:a|est)|nous|il a|elle a)|\bcombien de fois\b|\bon a déjà(?!\p{L})|\bl['’](?:an|année|été|hiver) dernier|\bil y a (?:un|deux|trois|\d+) (?:an|mois)|\bc['’]était (?:quoi|où|quand)|\bs['’]appelait\b|\bquando (?:abbiamo(?! (?:tempo|entramb|tutti|liber))|siamo(?! (?:liber|entramb|tutti))|ha|è stat|ci siamo|fomos|dissemos|foi|a gente(?! (?:pode|est|vai|tem|consegue)))|\bquante volte\b|\bsiamo mai\b|\b(?:l['’]anno|l['’]estate|il mese) scors|\b(?:un|due|tre|\d+) (?:anno|anni|mesi) fa\b|\bcome si chiamava\b|\bwann (?:haben|waren|hat|war|sind)\b(?! (?:wir )?(?:beide|diese|nächste|heute|morgen|wieder|frei|zeit))|\bwie oft (?:haben|waren|sind)\b|\b(?:haben|waren|sind) wir (?:je|jemals|schon mal)\b|\bletzte[ns]? (?:jahr|sommer|winter|monat)\b|\bvor (?:einem|zwei|drei|\d+) (?:jahr|monat)|\bwie hieß(?!\p{L})|\bcuándo (?:fue|fuimos|dij|nos (?!v[ae]|podemos|vendría)|empez)|\bcuántas veces\b|\bhemos (?:ido|estado) alguna\b|\bel (?:año|verano|mes) pasado\b|\bhace (?:un|dos|tres|\d+) (?:año|mes)|\bcómo se llamaba\b|\bquantas vezes\b|\bjá (?:fomos|estivemos)\b|\b(?:ano|verão|mês) passado\b|\b(?:um|dois|três|\d+) (?:anos?|mês|meses) atrás|\bhá (?:um|dois|três|\d+) (?:ano|mês|mes)|\bcomo (?:se|é que se) chamava\b|\ba day of ours\b|一日を.{0,8}思い出|하루를.{0,6}꺼내|快忘了的日子|un de nos jours|un nostro giorno|einen tag von uns|un día nuestro|um dia nosso/iu;
const AGAIN = /\bevery (?:single |other )?(?:day|night|morning|evening|week|weekday|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday|first)|\b(?:each|once a) (?:day|week|month|year)\b|\b(?:daily|weekly|monthly)\b|\bon (?:sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays)\b|毎(?:日|朝|晩|週|月|年)|매(?:일|주|달|월|년|주말)|(?:월|화|수|목|금|토|일)요일마다|每(?:天|晚|个?周|个?週|个?月|年|个?星期)|\b(?:chaque|tous les|toutes les) (?:jour|soir|matin|semaine|mois|an|dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)|\b(?:ogni|tutti i|tutte le) (?:giorno|giorni|sera|mattina|settimana|mese|anno|domenica|lunedì|martedì|mercoledì|giovedì|venerdì|sabato)|\bjede[nrs]? (?:tag|abend|morgen|woche|monat|jahr|sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)|\b(?:cada|todos los|todas las|todos os|todas as|todo|toda) (?:día|días|dia|dias|noche|noches|noite|noites|mañana|manhã|semana|semanas|mes|mês|meses|año|ano|domingo|domingos|lunes|segunda|martes|terça|miércoles|quarta|jueves|quinta|viernes|sexta|sábado|sábados)/iu;
// Something with many parts, to be taken care of from one end to the other
const BIG = /\b(?:handle|take care of|sort out|organi[sz]e|do) (?:it |this |that )?(?:all|everything|the whole thing)\b|\bplan (?:us |me |out )?(?:our|my|a|an|the|this|his|her|their|\w+['’]s) (?:(?:whole|entire|full|perfect|romantic|first|next|surprise) )*(?:day|weekend|saturday|sunday|friday|monday|tuesday|wednesday|thursday|trip|honeymoon|anniversary|birthday|holiday|vacation|getaway|week|proposal)\b|\bday by day\b|\bstart to finish\b|\bitinerary\b|(?:全部|ぜんぶ)(?:おまかせ|任せ|お願い|やって)|一日(?:を)?(?:まるごと|丸ごと)(?:プラン|計画)|(?:一日|週末|旅行|記念日|誕生日|デート)(?:の)?(?:プラン|計画)(?:を)?(?:立て|考え|作っ|組ん)|(?:전부|다) ?(?:맡길|알아서|해 ?줘)|(?:하루|주말|여행|기념일|생일)(?:을|를)? ?(?:통째로 |전부 |다 )?(?:계획|짜 ?줘|준비)|整天(?:都)?(?:安排|计划)|安排(?:好)?(?:我们)?(?:一)?整天|(?:全部|都)(?:交给你|帮我(?:搞定|安排))|(?:安排|计划|规划)(?:一下)?(?:我们的?)?(?:一整天|整个?周末|周末|旅行|纪念日|生日|蜜月)|\b(?:occupe-toi|charge-toi) de tout\b|\b(?:organise|planifie|prépare)(?:-nous|-moi)? (?:notre|mon|son|un|une|tout)(?: \w+)? ?(?:journée|week-end|weekend|samedi|dimanche|voyage|anniversaire|lune de miel)?|\b(?:pensa|pensaci) (?:tu )?a tutto\b|\b(?:organizza|pianifica)(?:ci|mi)? (?:il|la|un|una|tutto|tutta)|\bkümmere? dich um alles\b|\bplan(?:e|t)? (?:uns |mir )?(?:unseren?|den|das|einen?|ein) (?:ganzen? |perfekten? )*(?:tag|wochenende|samstag|sonntag|reise|jahrestag|geburtstag)|\b(?:encárgate|ocúpate) de todo\b|\b(?:organiza|planea|planéa|prepara)(?:nos|me)? (?:nuestro|nuestra|un|una|el|la|todo|su)|\b(?:cuida|toma conta|trata) de tudo\b|\b(?:organiza|planeja|planeia)(?: pra gente| para nós)? (?:nosso|nossa|um|uma|o|a|todo)/iu;
// "Show me", "play", "open": it's in the app, so it opens
const SHOW = /^(?:please |hey |bella,? |can you |could you )*(?:show (?:me|us)|open|take (?:me|us) to|let (?:me|us) (?:see|hear)|play|go to) (?:the |our |my |today['’]s )?(?:\w+ )?(?:kiss|kisses|museum|song|map|word|drawings?|picks|colou?rs?|journal|settings|calendar|notifications|goals|dates?|afterglow|memories|memory)\b|\bwhat(?:['’]s| is) (?:today['’]s|the) word\b|(?:キス|美術館|ミュージアム|曲|歌|地図|今日の(?:ことば|言葉)|日記|設定)(?:を)?(?:見せて|開いて|流して|かけて|聴かせて)|(?:키스|미술관|노래|지도|오늘의 단어|일기|설정)(?:를|을|좀)? ?(?:보여|열어|틀어|들려)|(?:打开|给我看|看看|放一?下?|播放)(?:我们的?)?(?:.{0,4})?(?:吻|博物馆|歌|地图|日记|设置|今天的词)|\b(?:montre(?:-moi|-nous)?|ouvre|mets|joue) (?:notre|nos|la|le|les|mon|ma) (?:plus long )?(?:baiser|musée|chanson|carte|mot|journal|réglages)|\b(?:mostrami|mostraci|fammi vedere|apri|metti|suona) (?:il |la |le |i |l['’])?(?:nostr[oa] )?(?:bacio|museo|canzone|mappa|parola|diario|impostazioni)|\b(?:zeig(?:e)? (?:mir|uns)|öffne|spiel(?:e)?) (?:unser(?:en|e|em)?|den|die|das|mein(?:e|en)?) (?:längsten )?(?:kuss|museum|lied|song|karte|wort|tagebuch|einstellungen)|\b(?:enséñame|muéstrame|abre|pon|reproduce) (?:nuestr[oa]s?|el|la|los|las|mi) (?:\w+ )?(?:beso|museo|canción|mapa|palabra|diario|ajustes|configuración)|\b(?:mostra|abre|toca|põe)(?:-me| pra mim)? (?:(?:o|a|os|as) )?(?:noss[oa] )?(?:\w+ )?(?:beijo|museu|música|mapa|palavra|diário|configurações|definições)/iu;
// "We can't settle on a name", "he never decides": what the cards are for
const STUCK = /\b(?:can['’]?t|cannot|never|don['’]?t|won['’]?t) (?:ever )?(?:agrees?|decides?|settles?|choos(?:e|es)|picks?|make up (?:our|my|his|her|their) minds?)\b|\byou (?:pick|choose|decide)\b|\bcan(?:not|['’]t) make up\b|決められない|決まらない|決めて|選べない|못 (?:정하|고르)|정하지 못|결정을 못|골라 ?줘|(?:定|选|决定)不(?:了|下来)|(?:你|妳)(?:来)?(?:选|定)吧|n['’]arriv\w+ pas à (?:se |nous )?(?:décider|choisir|mettre d['’]accord)|(?:sait|savons|sais) pas (?:quoi )?choisir|choisis pour nous|non (?:riusciamo|sappiamo|riesco) (?:a )?(?:decider|sceglier|metterci d['’]accordo)|non sappiamo cosa|(?:decidi|scegli) tu|können uns nicht (?:einigen|entscheiden)|wissen nicht,? (?:was|wohin|welche[nrs]?) wir|entscheid(?:e|est)? du|no (?:nos ponemos de acuerdo|podemos decidir|sabemos (?:qué|adónde|cuál) \p{L}+|sabemos (?:elegir|escoger))|(?:elige|decide|escoge) tú|não decid(?:e|imos|iu)(?!\p{L})|não sabemos o que|não (?:conseguimos|sabemos) (?:decidir|escolher|(?:nos )?(?:pôr|entrar) (?:em|de) acordo)|(?:escolhe|decide) (?:tu|você)/iu;
// Something the two of them can swipe about: what to eat, what to watch, where to go, what to call it. Never children, money or whether to stay: she talks about those.
const LIGHT = /\b(?:eat|dinner|lunch|breakfast|brunch|food|cook|takeout|takeaway|restaurant|watch|film|movie|series|name|where to go|colou?r)\b|食べ|ごはん|ご飯|ランチ|夕飯|映画|観る|見るか|名前|どこ(?:に|へ)?行|먹|저녁|점심|메뉴|영화|볼지|이름|어디 갈|吃|电影|看什么|名字|去哪|\b(?:manger|dîner|resto|film|série|prénom|nom|mangiare|cena|cenare|serie|nome|essen|kochen|namen?|cenar|comer|peli|película|nombre|jantar|filme)\b|où aller|dove andare|wohin|adónde|onde ir/iu;
const HEAVY = /\b(?:have|having|want|another) (?:a )?(?:kids?|child(?:ren)?|bab(?:y|ies))\b|\b(?:marry|married|wedding|divorce|break up|breaking up|mortgage|money|debt|religion|move in|moving)\b|子ども(?:を|が)|結婚|離婚|別れ|お金|아이를|결혼|이혼|헤어|돈|要孩子|结婚|离婚|分手|钱|\b(?:enfants?|mariage|divorce|argent|figli|matrimonio|divorzio|soldi|kinder|heirat\p{L}*|scheidung|geld|hijos|boda|divorcio|dinero|filhos|casamento|divórcio|dinheiro)\b/iu;
const CARDS = /\bswip(?:e|es|ing)\b|\bcards\b|スワイプ|カード|스와이프|카드|넘겨|滑(?:动|一|卡)|卡片|发牌|\bcartes\b|gliss(?:e|ez|er)\b|\bcarte\b|scorr(?:i|ete|ere)\b|\bKarten\b|wisch|\bcartas\b|desli[zc]|\bcartões\b/iu;
// What she can't have done, ever: she has no card of theirs. And what she hasn't done when all she did was look: hold a table, or tickets.
const CARD = /\b(?:your|the|his|her) (?:\w+ )?card (?:is |was |has been |all )*(?:saved|on file|ready|charged|used|stored|attached)\b|\bwith your card (?:saved|on file|ready)\b|\b(?:charged?|put) (?:it |that |them )?(?:to|on) your card\b|\b(?:tu|ta) (?:tarjeta|carte) (?:está |est )?(?:guardad|enregistr)|\bdeine karte (?:ist )?(?:gespeichert|hinterlegt)|\bla tua carta (?:è )?salvata|\bseu cartão (?:está |foi )?salvo|カードは(?:保存|登録)済み|카드(?:가|는) 저장|(?:你的)?卡已(?:经)?(?:保存|绑定)/iu;
const HELD = /(?:^|[.!?]\s+)(?:got|booked|reserved|grabbed|secured) (?:you |us |the |your |a |an |that |two )*(?:table|tickets?|seats?|spot|reservation|booking)\b|\bi(?:['’]ve| have)? (?:got|have|put|set aside|reserved|held|secured|grabbed) (?:the |your |you |a |an |two |both |some )*(?:tickets?|tables?|seats?|spots?|reservations?|bookings?|rooms?)\b|\bi have (?:the |your |you |a |two )*(?:tickets?|table|seats?|reservation|booking)\b|\b(?:tickets?|table|seats?|reservation|booking) (?:is|are) (?:all )?(?:ready|held|waiting|set aside|reserved|yours)\b/i;
// "You message me too much": her answer on December 27 was "I'll dial it back", and nothing was
const LESS = /\b(?:message|text|write|ping|contact|bother|notify|remind)(?:ing|s)? (?:me|us) (?:too much|too often|so much|so often|less|less often)\b|\btoo many (?:messages|notifications|texts|reminders)\b|\b(?:fewer|less) (?:messages|notifications|texts)\b|\b(?:leave me alone|be quieter|stop (?:messaging|texting) me)\b|(?:メッセージ|通知|連絡)(?:が|は)?(?:多すぎ|多い|減らし)|(?:메시지|알림|연락)(?:가|이|를|을)? ?(?:너무 (?:많|자주)|줄여)|(?:消息|通知)太多|少(?:发|發)(?:点|點)?(?:消息|信息|通知)|别(?:老|总|一直)发|trop de (?:messages|notifications)|\bm['’]écris? (?:trop|moins)|troppi (?:messaggi|notifiche)|scrivi(?:mi)? (?:troppo|di meno)|zu viele (?:nachrichten|mitteilungen)|schreib(?:st)? mir (?:zu (?:viel|oft)|weniger)|demasiados mensajes|me escribes (?:demasiado|mucho)|escríbeme menos|(?:mensagens|notificações) demais|me (?:manda|escreve) (?:muito|menos|demais)/iu;
export const asksLess = (t: string): boolean => t.length < 120 && LESS.test(t);
// "Oh no, undo that": what she did last, taken back. "Cancel our Friday" is something else.
const UNDO = /\bundo\b(?: (?:that|it|this|the last (?:one|thing)))?|^(?:oh |no,? |oh no,? |wait,? )*take (?:that|it) back\b|元に戻して|^(?:やっぱり?)?取り消して|되돌려|撤销|撤銷|撤回|\bannule (?:ça|cela)\b|\bdéfais\b|\bannullal[oa]\b|\brückgängig\b|\bdeshaz|\bdeshacer\b|\bdesfa(?:z|ça|zer)\b/iu;
// "I can't find that in your journal": after one look with one set of words, in whatever language came to mind
const NOT_FOUND = /\b(?:can(?:['’]|no)?t|cannot|could(?:n['’]t| not)|do(?:n['’]t| not)|did(?:n['’]t| not)) (?:\w+ )?(?:find|see|have)\b|\bno (?:mention|trace|record|sign)\b|\bnothing (?:about|in|on)\b|見つ(?:から|かり|けら)|見当たら|ありませんでした|찾을 수 없|못 찾|찾지 못|안 보여|找不到|(?:没|沒|没有|沒有)找到|\bne (?:trouve|vois|retrouve)|\bn['’]ai rien|\brien trouvé|\bnon (?:trovo|ho trovato|vedo|c['’]è)|\bnichts? (?:gefunden|finden)|\bfinde (?:ich )?(?:nichts|das nicht|keine)|\bno (?:encuentro|he encontrado|veo|encontré|hay nada)|\bnão (?:encontro|encontrei|achei|vejo|há nada)/iu;
export const asksUndo = (t: string): boolean => t.length < 60 && UNDO.test(t);
// "명동에서 고기집 찾아줘", asked on the live site on December 27: she answered with two places she remembered, and hadn't looked at all
const SEEK = /\b(?:where|find|looking for|recommend|suggest|any good|know (?:a|any)|somewhere|spots?|places?)\b|찾아|추천|어디|있을까|있나|있어\?|없을까|どこ|探し|さがし|おすすめ|オススメ|教えて|ない(?:\?|？|かな)|ある(?:\?|？|かな)|找|推荐|推薦|哪(?:里|儿|家|裡|裏)|有没有|有沒有|(?<!\p{L})où(?!\p{L})|\btrouve|\bcherch|\bconseill|\brecommand|\bdove\b|\btrova|\bcerc(?:a|hiamo|o)\b|\bconsigli|\bwo\b|\bsuch(?:e|en|t)\b|\bempfiehl|\bempfehl|\bkennst du|(?<!\p{L})d[oó]nde\b|\bbusc|\bencuentr|\brecomi[eé]nd|\brecomend|\bonde\b|\bprocur|\bindica|أين|اقترح|ở đâu|\btìm\b|\bdi mana\b|\bcari|\bnerede|\böner|\bgdzie\b|\bpolec|\bwaar\b|\bzoek|ที่ไหน|หา/iu;
const COOKS = /\b(?:recipes?|cook|bake|make (?:it )?(?:at home|ourselves)|deliver(?:y|ed)?|order in|takeout|takeaway)\b|レシピ|作り方|出前|레시피|만드는 법|배달|시켜|食谱|菜谱|怎么做|外卖|\brecette|\blivr(?:er|aison)|\bricett|\brezept|\bkochen\b|\bliefer|\breceta|\bdomicilio\b|\breceita|\bentrega/iu;
const GO = new Set(['restaurant', 'cafe', 'bar', 'pub', 'biergarten', 'nightclub', 'ice_cream', 'food_court', 'karaoke_box', 'music_venue', 'museum', 'gallery', 'park', 'garden', 'viewpoint', 'beach', 'spa', 'public_bath', 'aquarium', 'zoo', 'bowling_alley', 'escape_game', 'ice_rink']);
/** Somewhere to eat, drink or go, wanted now: not what they ate last week, not how to cook it, and not a film to watch */
export function asksPlace(t: string): boolean {
  if (t.length > 400 || !SEEK.test(t) || PAST.test(t) || COOKS.test(t)) return false;
  const w = wanted(t.slice(0, 200)); return w.cuisines.length > 0 || w.wine || w.kinds.some(k => GO.has(k));
}
const WENT = ['find_spots', 'find_table', 'settle', 'date_night', 'plan_trip', 'find_experience', 'order_food', 'look_up', 'look_back', 'read_link', 'do_later'];
export const asksBig = (t: string) => BIG.test(t);
export const asksShow = (t: string) => SHOW.test(t);
export const asksWeather = (t: string) => WEATHER.test(t);
export const asksPast = (t: string) => PAST.test(t);
export const asksAgain = (t: string) => AGAIN.test(t);
export const isStuck = (t: string) => STUCK.test(t);
/** Both of them, and about something cards are good for. "I can't decide what to wear" is a question for her. */
export const wantsCards = (t: string) => STUCK.test(t) && LIGHT.test(t) && !HEAVY.test(t) && !/\bI (?:can['’]?t|cannot|don['’]?t)\b/i.test(t);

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

// ---------- Places in what she says ----------

// Asked for ramen on December 27 and handed a list without any, she recommended two counters she remembered, "just up on Geary". One of them
// may be there. So once she has looked, every place she names is one she was shown, and what she says of it is what the map says.

/** Written large and naming no place: days, months, feasts, kitchens, drinks, what's in the app */
const LARGE = new Set(`i im ill ive id ok okay pm am tv dj diy byob faq bella belluh duo reserve map maps google openstreetmap wikipedia wikivoyage uber lyft opentable resy tock whatsapp instagram bart caltrain muni mta tube metro
  mr mrs ms dr new year years eve day christmas thanksgiving easter halloween valentine valentines hanukkah ramadan diwali lunar boxing
  american mexican italian french spanish japanese korean chinese thai vietnamese indian greek turkish lebanese ethiopian eritrean peruvian mediterranean british english irish german austrian swiss persian iranian moroccan cuban brazilian argentinian argentine colombian
  venezuelan filipino indonesian malaysian singaporean taiwanese hawaiian californian asian european african latin cantonese sichuan szechuan shanghainese neapolitan sicilian roman tuscan basque nordic scandinavian danish swedish norwegian finnish icelandic dutch belgian
  portuguese polish russian ukrainian georgian israeli jewish middle eastern tex mex cajun creole southern nepalese nepali tibetan pakistani bangladeshi afghan burmese cambodian lao laotian hungarian czech romanian caribbean jamaican
  negroni aperol spritz martini margarita champagne prosecco guinness manhattan sunday monday tuesday wednesday thursday friday saturday senin selasa rabu kamis jumat sabtu minggu januari februari maret juni juli agustus oktober desember natal pazartesi sali carsamba persembe cuma cumartesi pazar ocak subat mart nisan mayis haziran temmuz agustos eylul ekim kasim aralik yilbasi thu bay chu nhat hai tu nam sau thang tet sundays mondays tuesdays wednesdays thursdays fridays saturdays`.split(/\s+/).filter(Boolean));
const RUN = /(?<![\p{Script=Latin}\p{N}'’])(?=\p{Script=Latin})\p{Lu}[\p{Script=Latin}\p{N}'’.&-]*(?:[ \u00a0](?:(?:de|del|della|di|da|do|dos|das|du|des|la|le|les|el|los|las|of|the|and|&|y|e|et|van|von)[ \u00a0])*(?=[\p{Script=Latin}\p{N}])[\p{Lu}\p{N}][\p{Script=Latin}\p{N}'’.&-]*)*/gu;
const QUOTED = /「([^「」。！？!?]{2,18})」|『([^『』。！？!?]{2,18})』|《([^《》。！？!?]{2,18})》/gu;
// A language that writes every noun large, and one word alone in it says nothing
const NOUNS_LARGE = /\b(?:ihr|euch|euer|eure|und|nicht|ist|sind|oder|für|mit|gibt|könnt|liegt|direkt|am|im|der|die|das|dem|den|ein|eine|einen|bei|habt|hat|offen|geöffnet|auf|zum|zur|noch|auch|wäre)\b/gu;

/** The names of places in what she says that are nowhere in what she was shown. A name in Latin letters is found in any language's sentence, another only in its quotes. */
export function strangers(text: string, given: string): string[] {
  // A sentence ends at "Street.", and not at "St."
  const said = text.replace(/([\p{L}\p{N}]{4,})([.!?]) /gu, '$1$2\n');
  const seen = ` ${fold(given)} `, joined = seen.replace(/ /g, ''), out = new Set<string>(), german = (said.match(NOUNS_LARGE) ?? []).length, nouns = german > 1 || /[äöüß]/iu.test(said) || (german === 1 && !/\b(?:the|is|are|and|or|of|to|for|with|you|has|have|on|at|it|up|from)\b/i.test(said));
  for (const m of said.matchAll(QUOTED)) { const q = m[1] ?? m[2] ?? m[3]; if (!joined.includes(fold(q).replace(/ /g, ''))) out.add(q); }
  for (const m of said.matchAll(RUN)) {
    const name = m[0].replace(/['’]s$|[.&'’-]+$/u, ''), parts = name.split(/[ \u00a0]+/).map(w => fold(w)).filter(Boolean), first = !m.index || /(?:^|[.!?¿¡:;…\n"“”‘(\p{Extended_Pictographic}\ufe0f–-]\s*)$/u.test(said.slice(0, m.index));
    if (joined.includes(parts.join('').replace(/ /g, ''))) continue;
    // The first word of a sentence is large whatever it is, and in German so is every noun: it's what comes with it that tells
    const tells = parts.slice((first ? 1 : 0) + (nouns ? 1 : 0)).flatMap(w => w.split(' ')).filter(w => w.length > 2 && !/^\d+$/.test(w) && !LARGE.has(w) && !MONTHS[w] && !seen.includes(` ${w} `));
    if (tells.length) out.add(name);
  }
  return [...out].slice(0, 6);
}
// How close to a station, how long on the train: the map has distances between the place and where they asked about, and nothing else
const CLOSE = /(?<!\p{L})à (?:cinq|dix|quinze|vingt|trente|\d{1,3}) min(?:utes?)?\b|\ba (?:cinque|dieci|quindici|venti|trenta|\d{1,3}) minuti\b|\ba (?:cinco|diez|dez|quince|quinze|veinte|vinte|treinta|trinta|\d{1,3}) min(?:utos)?\b|\b(?:fünf|zehn|fünfzehn|zwanzig|dreißig|\d{1,3}) Min(?:uten)?\b|\b(?:five|ten|fifteen|twenty(?:[- ]five)?|thirty|forty(?:[- ]five)?|sixty|\d{1,3})[- ](?:minutes?|mins?)\b|\bhalf an hour\b|\b(?:near|by|beside|next to|close to|steps from|right (?:by|at|off)|across from|off|from) the (?:[\w-]+ )?(?:station|subway|metro|tube|train|bart|bus stop)\b|\b(?:an? |\d+[- ]?)(?:hour|min(?:ute)?s?)(?:['’]s?)? (?:by )?(?:walk|drive|ride|train|car|bus|subway|metro|away|from (?:each|both|you))\b|駅(?:から|に|まで|も)(?:も|すぐ|近|徒歩|歩|\d)|駅の(?:近|そば|すぐ|目の前)|駅(?:前|近|チカ)|(?:電車|車|徒歩|バス)で?(?:約)?\d+分|(?:^|[^지구])역(?:에서|이랑| ?근처| ?앞)|(?:지하철|차|버스|걸어서)(?:로)? ?\d+분|(?:地铁|地鐵|车|捷運|捷运|火车)站(?:旁|附近|口|出来|出來|很近|走)|(?:地铁|开车|步行|走路|坐车)(?:大概|约)?\d+ ?分|(?:près|proche|à côté|à deux pas|en face) (?:du|de la|des) (?:métro|gare|station|rer)\b|\b(?:vicino|accanto|a due passi|di fronte) (?:alla|dalla) (?:stazione|metro|fermata)\b|\b(?:nahe|neben|direkt am|gleich am|nicht weit vom) (?:dem |der )?(?:\w+-)?(?:Bahnhof|U-Bahn|S-Bahn|Haltestelle)|\b(?:cerca|al lado|a dos pasos|enfrente) (?:de la|del) (?:metro|estaci[oó]n|parada)\b|\b(?:perto|ao lado|pertinho|em frente) (?:do|da|à|ao) (?:metr[oô]|esta[cç][aã]o)(?!\p{L})/iu;

// How good it is, how it feels in there: nobody has told her, and she hasn't been. In the languages she's asked in.
const PRAISE = /\b(?:incredible|amazing|delicious|excellent|fantastic|legendary|outstanding|superb|perfect|rich|great|best|killer|top-notch) (?:[\w-]+ ){0,2}(?:broth|bowls?|food|noodles?|ramen|pizzas?|pasta|dumplings?|tacos?|sushi|coffee|cocktails?|drinks|wines?|desserts?|pastries|atmosphere|ambian[cs]e|vibes?|service|views?|music|patio|courtyard)\b|\b(?:cozy|cosy|lively|buzzy|buzzing|intimate|charming|laid-back|candlelit|quiet|romantic|relaxed|vibrant) (?:[\w-]+ ){0,2}(?:spot|table|place|room|atmosphere|ambian[cs]e|vibe|feel|setting|corner|space|bar|restaurant)\b|\bhas (?:a |an )?(?:great|lovely|nice|good|warm|cozy|cosy|lively) (?:feel|vibe|atmosphere|energy)\b|super ambiance|\bmerveill|\bchaleureu|\bconvivial|\b(?:ambiance|cadre|atmosphère) (?:(?:un peu )?(?:plus|très|assez|bien|vraiment) )?(?:chaleureu|cosy|intim|romantiq|anim|convivial|décontract|feutr)|\bdélicieu(?:x|se)|valeur sûre|\batmosfera \p{L}+|\bdelizios[oaie]|\bbuonissim|\bsquisit|\baccoglient|(?:gemütlich|lebhaft|romantisch|toll|entspannt|lebendig|besonder)\p{L}* (?:\p{L}+ )?(?:atmosphäre|stimmung|küche|ambiente)|\blecker|großartig|köstlich|hervorragend|\bgemütlich|\bambiente (?:acogedor|íntimo|tranquilo|romántico|animado|relajado|aconchegante|romântico|gostoso|descontraído)|\bdelicios[oa]s?\b|riqu[ií]sim|buen[ií]sim|\bacogedor|\bacolhedor|\baconchegante|\bmaravil(?:l|h)os|美味し|おいし|絶品|雰囲気(?:が|の|も)(?:良|い|よ|落|素敵)|落ち着いた|隠れ家|活気|賑やか|にぎやか|評判|맛있|분위기(?:가|도|이)? ?(?:좋|아늑|조용|있)|아늑한|好吃|美味|氛围(?:很|也)?(?:好|浪漫|安静|不错)|环境(?:很|也)?(?:好|安静|不错)|氣氛|(?:評價|评价|口碑)|正宗|道地|地道|必吃|人[氣气]|很有.{0,8}(?:感覺|感觉)|شهي|لذيذ|رائع|مميز|أصيل|الشهير|أجواء|\b(?:nyaman|enak|lezat|suasana(?:nya)?)\b|\b(?:lezzetli|samimi|şirin)\b|yên tĩnh|ấm cúng|\bngon\b|\bgezellig|\bheerlijk|przytuln|pyszn|\bmysig/iu;

// How known or loved it is, she can't know either ("une institution locale très appréciée")
const FAME = /\b(?:local|neighbou?rhood|city|true|real) (?:institution|classic|favou?rite|staple|gem|legend|icon)\b|\bhidden gems?\b|\bmust[- ](?:try|visit)\b|\b(?:much|well)[- ]loved\b|\bbeloved (?:spot|place|local|neighbou?rhood|restaurant|bar|caf[eé]|institution)|\b(?:highly|top)[- ]rated\b|\b(?:famous|renowned|well[- ]known|known) for\b|\bpopular (?:spot|place|choice|pick|with)\b|\binstitution (?:locale|du |de )|\bclassique du |\bincontournable|\b(?:très|bien) (?:apprécié|réputé)|\bréputée?s? pour|\bclásico del? |\bimprescindible|\bmuy (?:popular|querid[oa]|conocid[oa])|\bclássico d[oa] |\bimperdíve|\bmuito (?:popular|querid[oa]|conhecid[oa]|amad[oa])|\bclassico del|\bimperdibil|\bmolto (?:amat|apprezzat|conosciut)[oaie]|\bbeliebt|\bKlassiker\b|\bGeheimtipp|\bbekannt für|人気(?:の|店|が|で)|有名|名店|유명|인기|소문난|著名|知名|网红|網紅|招牌/iu;

// ---------- The language they wrote in ----------

const LETTERS_OF: [string, RegExp][] = [['Japanese', /[\u3040-\u30ff]/gu], ['Korean', /[\uac00-\ud7af]/gu], ['Chinese', /[\u4e00-\u9fff]/gu], ['Arabic', /[\u0600-\u06ff]/gu], ['Hebrew', /[\u0590-\u05ff]/gu], ['Hindi', /[\u0900-\u097f]/gu], ['Bengali', /[\u0980-\u09ff]/gu], ['Thai', /[\u0e00-\u0e7f]/gu], ['Russian', /[\u0400-\u04ff]/gu], ['Greek', /[\u0370-\u03ff]/gu]];
const SMALL: Record<string, Set<string>> = Object.fromEntries(Object.entries({
  English: 'the and is are was we you your it its to for in on of at with that this can could what where how do does would i my our if or be have has want will not so but from they there here when',
  French: 'le les un une des du est et on nous vous dans pour avec où ce ça qui que je tu sur pas plus au aux serait bien moi toi mon ma notre votre quoi quand comment peut avez es suis sont chez cette elle il',
  Spanish: 'el los las una es y nos con para por qué que dónde donde cómo cuando cuándo yo tú mi tu muy está están somos hay algo quiero queremos podemos puedo cerca nuestro nuestra sábado mañana pero como lo se del al',
  Italian: 'il lo gli una è e ci con per che dove come quando io tu mio mia noi voi sono siamo abbiamo vorrei possiamo qualcosa vicino questa questo sera nostro nostra del della di da al alla non più anche',
  German: 'der die das ein eine einen ist und wir ihr ich du mit für wo wie was wann können kann essen gehen am im uns euch nicht auch oder es zu den dem von bei haben hat möchte wollen heute',
  Portuguese: 'o os as um uma é e nos com para por que onde como quando eu você vocês meu minha nosso nossa são somos temos queria podemos algo perto não sim do da no na em ao à mais também',
  Dutch: 'de het een is en wij we jullie ik jij met voor waar hoe wat wanneer kunnen kan niet ook of te van bij hebben heeft vanavond onze mijn iets',
  Turkish: 've bir bu için nerede ne nasıl biz siz ben sen ile çok var mı mi bize bizim akşam bugün yarın gibi de da',
  Vietnamese: 'và là của ở đâu chúng mình tôi em anh có không cho với một này tối nay ngày đi ăn gì thế nào được',
  Indonesian: 'dan yang di ke dari untuk dengan ini itu kita kami aku kamu saya mau bisa apa mana malam nanti ada tidak yuk makan',
  Polish: 'i w na z do się jest nie to że gdzie jak co kiedy my wy ja ty dla czy mamy możemy dziś wieczorem chcemy',
  Swedish: 'och är att vi ni jag du med för var hur vad när kan inte också en ett det som på till av ikväll oss i ska kväll äta',
  Danish: 'og er vi jeg du med hvor hvad hvornår kan ikke også en et det som på til af i aften os noget gerne skal spise',
  Norwegian: 'og er vi jeg du med hvor hva når kan ikke også en et det som på til av i kveld oss noe gjerne skal spise',
  Romanian: 'și este pentru unde ce cum când noi voi eu în pe nu mai sau că să vrem putem ceva diseară aproape mâncăm mergem',
}).map(([k, v]) => [k, new Set(v.split(' '))]));
const small = (t: string): [string, number][] => { const w = t.toLowerCase().normalize('NFC').match(/[\p{Script=Latin}'’]+/gu) ?? []; return Object.entries(SMALL).map(([k, set]): [string, number] => [k, w.filter(x => set.has(x)).length]).sort((a, b) => b[1] - a[1]); };
/** The language a message is in, by its letters or its small words. Null when there's too little to tell. */
export function tongue(t: string): string | null {
  const all = (t.match(/\p{L}/gu) ?? []).length; if (!all) return null;
  const kana = LETTERS_OF[0][1], own = LETTERS_OF.map(([k, re]): [string, number] => [k, t.match(re)?.length ?? 0]).sort((a, b) => b[1] - a[1])[0];
  if (own[1] / all > .3) return own[0] === 'Chinese' && (t.match(kana)?.length ?? 0) > 1 ? 'Japanese' : own[0];
  const [a, b] = small(t); if (a[1] < 2 || a[1] <= b[1]) return null;
  // Malay and Indonesian share nearly every small word: these are only said in Malaysia
  return a[0] === 'Indonesian' && /\b(?:awak|nak|jom|kat|sekejap|macam mana)\b/i.test(t) ? 'Malay' : a[0];
}
/** A whole sentence of English in an answer to somebody who wrote in something else, and not one she's reading out to them */
const inEnglishThough = (ask: string, said: string, given: string): string | null => {
  const theirs = tongue(ask); if (!theirs || theirs === 'English') return null;
  return said.split(/(?<=[.!?。！？])\s+|\n+/u).find(x => (x.match(/[A-Za-z’']+/g) ?? []).length >= 8 && tongue(x) === 'English' && !fold(given).includes(fold(x))) ?? null;
};
/** Asked in one language and answered in English, which a small model slips into when the couple's own pages are in it */
const slipped = (ask: string, said: string): string | null => {
  const theirs = tongue(ask); if (!theirs || theirs === 'English') return null;
  // A line of their own English pages, read out in an answer in Korean, is still an answer in Korean
  const letters = LETTERS_OF.find(([k]) => k === theirs)?.[1]; if (letters && (said.match(letters)?.length ?? 0) >= 5) return null;
  const now = tongue(said); return now === 'English' ? theirs : null;
};

// ---------- Where they live ----------

const LIVES = /\b(?:live|lives|living|moved|moving|relocat\w*|based in|resid\w*|our (?:new )?(?:home|place|apartment|city))\b|住(?:んで|み|む|ん)|引っ?越|暮らし|在住|移住|살(?:아|고|게|아요|았)|이사|거주|住在|搬(?:到|去|家|来)|定居|\bhabit|\bvi(?:s|vons|t) (?:à|en|au|aux)\b|déménag|\bviv(?:o|iamo|e|imos) (?:a|in|en)\b|\babit|trasferi|\bwohn|\bleb(?:e|en|t) (?:in|auf)\b|gezogen|umzieh|\bmudad|\bmudamos|\bmudei|\bmor(?:o|amos|a|ando) (?:em|no|na)\b|\bvivemos\b|نعيش|أعيش|نسكن|أسكن|انتقل|sống ở|chuyển (?:đến|tới)|tinggal di|pindah ke|yaşıyo|taşın|oturuyo|อยู่ที่|ย้าย|жив(?:ем|ём|у)|переехал|mieszka|przeprowadz|\bwoon|verhuisd|\bbor i\b|flyttat/iu;
/** Asking for a table in Reykjavik isn't moving to Iceland. `asked`: what she'd just written, so that "Tokyo" can answer "where do you live?" */
export const saysHome = (t: string, asked = ''): boolean => LIVES.test(t) || (t.trim().split(/\s+/).length <= 5 && LIVES.test(asked) && /[?？]/.test(asked));

/** The places she was handed, by name: "…: Ramen Shu (Noodle, 34308 Alvarado-Niles Road; open until 21:00); Delfina (…" */
export const listed = (given: string): string[] => { const at = given.search(/real places are shown|Real places, for you/); return at < 0 ? [] : [...given.slice(at).split(/ All around /)[0].matchAll(/(?::|\);) ([^;(]{2,70}) \(/g)].map(m => m[1].replace(/^.*: /, '').trim()); };
const mentions = (said: string, name: string): boolean => { const s = ` ${fold(said)} `, n = fold(name); return s.replace(/ /g, '').includes(n.replace(/ /g, '')) || n.split(' ').some(w => (/[\u2e80-\uffdc]/.test(w) ? w.length > 1 && s.replace(/ /g, '').includes(w) : w.length > 3 && !LARGE.has(w) && !/^(?:cafe|restaurant|ristorante|trattoria|bistro|kitchen|house|taqueria|gelateria|bar)$/.test(w) && s.includes(` ${w} `))); };

// ---------- The answer, held against it ----------

/** `bad`: how much it matters when she says it three times over. 3 never goes out, whatever happens: a place that may not be there, her own notes. */
export interface Amiss { why: string; only: string[]; now?: boolean; bad?: 2 | 3 }      // now: she's given nothing but the tool, straight away
/** What can be insisted on: it's for them alone, reaches nobody else and costs nothing */
const OWN = ['remind_me', 'do_later', 'write_entry', 'save_date', 'remember_fact'];

/** What's wrong with an answer that's about to go out. `ran`: the tools that worked this turn; `given`: everything she was shown; `parts`: what she set
 *  out to do when she took time for it. */
export function amiss(ask: string, said: string, ran: readonly string[], given = '', parts: readonly string[] = []): Amiss | null {
  // Tried counts, also when it couldn't: "I can't look just now" is true then
  const tried = (t: string) => given.includes(`"name":"${t}"`);
  const has = (t: string) => ran.includes(t), did = ran.some(t => !LOOKS.has(t)), worked = ran.filter(t => t !== 'take_time').length;
  const note = toHerself(said);
  if (note) return { why: `"${note.slice(0, 120)}" is something you were told, not something to tell them. Write only what you would say to them.`, only: [], bad: 3 };
  if (parts.length && worked < parts.length) return { why: `You set out to do ${parts.length} things: ${parts.map((p, i) => `${i + 1}) ${p}`).join(' ')}. So far there ${worked === 1 ? 'is' : 'are'} only ${worked} (${ran.filter(t => t !== 'take_time').join(', ') || 'none'}). Do what's missing now, with your tools, then answer. If something can't be done from here, say so.`, only: [], bad: 2 };
  if (linksIn(ask).length && !has('read_link') && !tried('read_link') && !did) return { why: 'They sent a link and you have not opened it. You know nothing about that page yet: open it now with read_link.', only: ['read_link'], now: true, bad: 3 };
  if (asksAgain(ask) && !has('do_later') && !has('stop_doing') && !has('date_night') && !has('set_goal') && (has('remind_me') || (!did && saysDone(said)))) return { why: 'They asked for something that comes again and again. remind_me comes only once. Set it with do_later and its every, and do not say it is set before it is.', only: ['do_later'], now: true };
  if (!has('undo') && !tried('undo') && !did && asksUndo(ask)) return { why: 'They want what you did last taken back, and nothing has been yet. Call undo now, and say what is gone in a few words.', only: ['undo'], now: true, bad: 3 };
  if (!has('set_proactivity') && !tried('set_proactivity') && !has('set_reminders') && !did && asksLess(ask)) return { why: 'They hear from you too often, and saying that you will write less changes nothing. Set it now with set_proactivity: quiet, unless they asked for a little less.', only: ['set_proactivity'], now: true, bad: 2 };
  if (!has('in_app') && !tried('in_app') && !did && asksShow(ask)) return { why: 'They want to see or hear it, and it is in the app: open it with in_app, and answer in the same breath.', only: ['in_app'], now: true };
  if (!ran.length && !tried('look_outside') && asksWeather(ask)) return { why: 'You cannot see the weather or the sun from here, and you wrote as if you could. Look now with look_outside.', only: ['look_outside'], now: true, bad: 3 };
  if (!ran.length && !tried('look_back') && asksPast(ask)) return { why: 'You are only shown their last pages, and this is about earlier. You have not looked, so you do not know. Look now with look_back.', only: ['look_back'], now: true, bad: 3 };
  if (ran.filter(t => t === 'look_back').length === 1 && !did && NOT_FOUND.test(said)) return { why: 'You looked once and gave up. Look again, with other words: short ones, the thing itself rather than the feeling, in the language their pages are written in, and without from and to unless they named a day. If it still is not there, say so.', only: ['look_back'], now: true };
  if (!has('settle') && !did && wantsCards(ask)) return { why: 'The two of them cannot decide, and you picked for them or gave a list. That does not settle it. Deal cards with settle now, three to ten of them, the real places you just found among them if you looked; each of them swipes alone, and what both want is it.', only: ['settle'], now: true };
  if (!has('settle') && !did && isStuck(ask) && CARDS.test(said)) return { why: 'You wrote about cards, and there are none yet: nothing has been dealt. Deal them now with settle, three to ten of them, each something they could really pick.', only: ['settle'], now: true };
  if (!did && !onlyThanks(ask) && saysDone(said)) return { why: 'It says something is done, but no tool did it this time, so nothing has been saved, set or sent. If their last message asks for it, call the tool now, and if it cannot be done, say so plainly. If you did it earlier in this conversation, it still stands: do not do it again, just answer them. If they asked for nothing, answer them again without saying it is done.', only: OWN, bad: 2 };
  if (CARD.test(said)) return { why: "You wrote about a card of theirs. You have none, and you can't pay: they pay on the shop's own page, after their tap. Say it again without that.", only: [], bad: 3 };
  if (!did && HELD.test(said)) return { why: 'You wrote that something is ready or held for them, and all you did was look. Nothing is. Say what it is and that the link is how they get it, or get it ready with a tool that can.', only: [], bad: 3 };
  if (has('find_table') && HELD.test(said) && !/\b(?:tap|finish|confirm|link|below|book it|reserve it)\b/i.test(said)) return { why: 'You wrote as if a table were theirs. What is ready is the page to book it, with the day and the people filled in; whether it is free shows there. Say that, and that one tap opens it.', only: [], bad: 3 };
  if (!did && !ran.some(t => WENT.includes(t)) && !tried('find_spots') && !tried('find_table') && !/[?？]\s*$/.test(said.trim()) && asksPlace(ask)) return { why: "They would like somewhere real to go, and you have not looked. Whatever you wrote is from memory: it may have closed, or never have been there. Look now with find_spots, in the place they named or where they live, and answer from what it finds.", only: ['find_spots'], now: true, bad: 3 };
  if (has('find_spots') && given) {
    const who = strangers(said, given);
    if (who.length) return { why: `You named ${who.join(' and ')}, and that is not among the places you found, nor in anything you were shown. It may have closed, or never have been there. Name only places that are in the list you got. If none of them is what they asked for, say that in a few words and offer the closest one, or look again with other words.`, only: [], bad: 3 };
    // "駅前町" in an address she was given is an address
    const told = given.slice(Math.max(0, given.search(/real places are shown|Real places, for you/))), far = [...said.matchAll(new RegExp(CLOSE.source, 'giu'))].some(m => !told.includes(m[0]));
    if (far && !CLOSE.test(ask)) return { why: 'You wrote how close it is to a station, or how long it takes to get there. You were not told that, and the map does not know it. Say it again without it: what it is, which street, how late it is open, and how far it is when the list says so.', only: [] };
  }
  if (has('find_spots') && !did && !has('look_up') && !has('read_link') && !/[?？]/.test(said)) { const l = listed(given); if (l.length && !l.some(n => mentions(said, n))) return { why: `You found places and named none of them. Name the two or three that fit these two best, from the list you got (${l.slice(0, 6).join(', ')}).`, only: [] }; }
  const good = PRAISE.exec(said)?.[0] ?? FAME.exec(said)?.[0];
  if (good && has('find_spots') && !has('look_up') && !has('read_link') && !FAME.test(ask) && !given.toLowerCase().includes(good.toLowerCase())) return { why: `You wrote how good or how well known it is, or how it feels there ("${good}"). You haven't been, and nobody told you. Say it again without that: what it is, which street, how late, how far, and why it is for these two from what they have said themselves.`, only: [] };
  const theirs = slipped(ask, said);
  if (theirs) return { why: `They wrote in ${theirs} and you answered in English. Say it again in ${theirs}, all of it. A text they asked for in another language stays in that one.`, only: [], bad: 2 };
  const part = inEnglishThough(ask, said, given);
  if (part) return { why: `They wrote in ${tongue(ask)}, and some of it is in English ("${part.slice(0, 80)}"). Say all of it in ${tongue(ask)}. What you read out to them from their own pages stays as they wrote it.`, only: [], bad: 2 };
  if (asksPast(ask) && given) {
    const known = daysIn(given), made = [...daysIn(said)].filter(d => !known.has(d));
    if (made.length) return { why: `You wrote a date (${made.join(', ')}) that is nowhere in what you were shown. Never make one up. Use only the dates you found, or say you can't find it.`, only: [], bad: 3 };
  }
  return null;
}
