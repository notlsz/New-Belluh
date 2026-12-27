// What Bella says when no model writes it for her. Two kinds:
//  - the four lines for when there's nothing else: it's all below, it's done, she can't think just now (Google's allowance for the day is used up, or she said
//    three times over what can't be so, honest.ts), and the hour's limit. In every language she can tell apart, since somebody who wrote in Korean isn't
//    answered in English because a server is full.
//  - what a plan, a time that doesn't work and Sunday's check-in say, in the languages the app is in.
// Written by hand, for one person, never "he" or "she", and nothing that depends on how formal somebody is. Pure, unit-tested in Node (tests/plainwords.test.ts).

import { naturalFallback } from './agent.ts';
import { tongue } from './honest.ts';
import { formatOption } from './plans.ts';
import { fillIn, whenText, wordsIdOf, type WordsId } from './datewords.ts';

type Four = [below: string, done: string, sorry: string, limit: string];
export const FOUR: Record<string, Four> = {
  en: ['It’s all right below.', 'Done.', "I'm having trouble thinking right now. Try me again in a moment.", "Let's pause for a bit. You've reached this hour's limit for Belluh. Try again soon."],
  fr: ['Voilà, tout est juste en dessous.', 'C’est fait.', 'J’ai du mal à réfléchir, là. On réessaie dans un instant ?', 'Petite pause : la limite de cette heure est atteinte. On reprend un peu plus tard.'],
  es: ['Aquí lo tienes, justo abajo.', 'Hecho.', 'Ahora mismo me cuesta pensar. ¿Probamos otra vez en un momento?', 'Hagamos una pausa: hemos llegado al límite de esta hora. Seguimos en un rato.'],
  'es-MX': ['Aquí está todo, justo abajo.', 'Listo.', 'Ahorita me cuesta pensar. ¿Probamos otra vez en un momento?', 'Hagamos una pausa: ya llegamos al límite de esta hora. Seguimos en un rato.'],
  it: ['Ecco, è tutto qui sotto.', 'Fatto.', 'Adesso faccio fatica a pensare. Riproviamo tra un attimo?', 'Facciamo una pausa: per quest’ora abbiamo raggiunto il limite. Riprendiamo tra poco.'],
  de: ['Alles dazu steht gleich hier drunter.', 'Erledigt.', 'Ich kann gerade nicht klar denken. Versuch es gleich noch mal.', 'Kurze Pause: Für diese Stunde ist das Limit erreicht. Nachher geht es weiter.'],
  pt: ['Pronto, está tudo logo aqui embaixo.', 'Feito.', 'Agora está difícil pensar. Tenta de novo daqui a pouco?', 'Uma pausa: chegamos ao limite desta hora. Daqui a pouco a gente continua.'],
  'pt-PT': ['Pronto, está tudo já aqui em baixo.', 'Feito.', 'Agora está difícil pensar. Tentas outra vez daqui a pouco?', 'Uma pausa: chegámos ao limite desta hora. Daqui a pouco continuamos.'],
  ja: ['この下に用意しました。', 'できました。', 'いま、うまく考えられません。少ししてから、もう一度送ってください。', '少しひと休みしましょう。この1時間の上限になりました。またあとで話しましょう。'],
  ko: ['바로 아래에 준비해 뒀어요.', '다 됐어요.', '지금은 생각이 잘 안 나요. 조금 뒤에 다시 보내 줄래요?', '잠깐 쉬어요. 이번 한 시간에 쓸 수 있는 만큼을 다 썼어요. 조금 뒤에 다시 얘기해요.'],
  zh: ['都在下面了。', '好了。', '我这会儿脑子转不过来，过一会儿再发给我吧。', '先歇一会儿，这个小时的次数用完了，晚点再聊。'],
  'zh-TW': ['都在下面了。', '好了。', '我現在腦袋有點轉不過來，等一下再傳給我吧。', '先休息一下，這個小時的次數用完了，晚點再聊。'],
  'zh-HK': ['全部喺下面。', '搞掂。', '我而家個腦轉唔到，等陣再試過啦。', '抖一抖先，呢個鐘嘅次數用晒，遲啲再傾。'],
  ar: ['كل شيء جاهز في الأسفل مباشرة.', 'تم.', 'لا أستطيع التفكير جيدًا الآن. لنحاول مرة أخرى بعد قليل.', 'لنسترح قليلًا، فقد وصلنا إلى حد هذه الساعة. نكمل بعد قليل.'],
  he: ['הכול מחכה ממש כאן למטה.', 'סידרתי.', 'קשה לי לחשוב כרגע. ננסה שוב עוד רגע.', 'הפסקה קטנה: הגענו למכסה של השעה הזאת. נמשיך עוד מעט.'],
  hi: ['सब कुछ ठीक नीचे है।', 'हो गया।', 'अभी सोचना मुश्किल हो रहा है। थोड़ी देर में फिर कोशिश करते हैं।', 'थोड़ा रुकते हैं, इस घंटे की सीमा पूरी हो गई। थोड़ी देर में फिर बात करते हैं।'],
  bn: ['সবকিছু ঠিক নিচেই আছে।', 'হয়ে গেছে।', 'এখন ঠিকমতো ভাবতে পারছি না। একটু পরে আবার চেষ্টা করি।', 'একটু থামি, এই ঘণ্টার সীমা শেষ। একটু পরে আবার কথা হবে।'],
  th: ['อยู่ข้างล่างนี้หมดแล้ว', 'เรียบร้อยแล้ว', 'ตอนนี้ยังคิดไม่ออกเลย อีกสักพักลองใหม่นะ', 'พักแป๊บนะ ชั่วโมงนี้ครบจำนวนแล้ว เดี๋ยวค่อยคุยกันต่อ'],
  vi: ['Tất cả ở ngay bên dưới.', 'Xong rồi.', 'Lúc này mình chưa nghĩ ra được. Lát nữa thử lại nhé.', 'Nghỉ một chút nhé, giờ này đã hết lượt rồi. Lát nữa mình nói tiếp.'],
  id: ['Semuanya ada tepat di bawah ini.', 'Beres.', 'Aku lagi susah mikir sekarang. Coba lagi sebentar lagi, ya.', 'Istirahat sebentar, ya. Batas untuk jam ini sudah habis. Nanti kita lanjut.'],
  ms: ['Semuanya ada di bawah ini.', 'Siap.', 'Saya susah nak berfikir sekarang. Cuba lagi sekejap lagi, ya.', 'Rehat sekejap, ya. Had untuk jam ini dah habis. Nanti kita sambung.'],
  tr: ['Hepsi hemen aşağıda.', 'Tamamdır.', 'Şu an kafamı toplayamıyorum. Birazdan tekrar deneyelim mi?', 'Biraz ara verelim, bu saatlik sınıra ulaştık. Az sonra devam ederiz.'],
  nl: ['Het staat allemaal hieronder.', 'Geregeld.', 'Nadenken lukt me nu even niet. Probeer het zo nog eens.', 'Even pauze: de limiet voor dit uur is bereikt. Straks gaan we verder.'],
  pl: ['Wszystko jest tuż poniżej.', 'Gotowe.', 'Trudno mi teraz zebrać myśli. Spróbujmy za chwilę.', 'Mała przerwa: limit na tę godzinę się skończył. Wrócimy do tego za jakiś czas.'],
  sv: ['Allt ligger här nedanför.', 'Klart.', 'Jag har svårt att tänka just nu. Försök igen om en stund.', 'Vi tar en liten paus: gränsen för den här timmen är nådd. Vi fortsätter om en stund.'],
  da: ['Det hele ligger lige herunder.', 'Klaret.', 'Jeg har svært ved at tænke lige nu. Prøv igen om lidt.', 'Vi holder en lille pause: grænsen for denne time er nået. Vi fortsætter om lidt.'],
  nb: ['Alt ligger rett under her.', 'Fikset.', 'Jeg klarer ikke helt å tenke akkurat nå. Prøv igjen om litt.', 'Vi tar en liten pause: grensen for denne timen er nådd. Vi fortsetter om litt.'],
  ro: ['Totul e chiar mai jos.', 'Gata.', 'Acum îmi e greu să gândesc. Mai încercăm peste puțin timp?', 'O mică pauză: am ajuns la limita pentru ora asta. Continuăm puțin mai târziu.'],
  ru: ['Всё прямо внизу.', 'Готово.', 'Сейчас мне трудно собраться с мыслями. Попробуем чуть позже?', 'Небольшая пауза: на этот час лимит исчерпан. Продолжим чуть позже.'],
  el: ['Όλα είναι ακριβώς από κάτω.', 'Έγινε.', 'Δυσκολεύομαι να σκεφτώ αυτή τη στιγμή. Δοκιμάζουμε ξανά σε λίγο;', 'Μικρό διάλειμμα: φτάσαμε στο όριο γι’ αυτή την ώρα. Συνεχίζουμε σε λίγο.'],
};

const ID: Record<string, string> = {
  English: 'en', French: 'fr', Spanish: 'es', Italian: 'it', German: 'de', Portuguese: 'pt', Japanese: 'ja', Korean: 'ko', Chinese: 'zh', Arabic: 'ar', Hebrew: 'he', Hindi: 'hi', Bengali: 'bn', Thai: 'th',
  Vietnamese: 'vi', Indonesian: 'id', Malay: 'ms', Turkish: 'tr', Dutch: 'nl', Polish: 'pl', Swedish: 'sv', Danish: 'da', Norwegian: 'nb', Romanian: 'ro', Russian: 'ru', Greek: 'el',
};
// Letters only Traditional Chinese has, among the ones people use most
const TRADITIONAL = /[這們個說會時來對還過點嗎買開關讓後見週樣麼為從電話飯廳館與氣樂歡場號車問間東裡]/;
const HONG_KONG = /[嘅喺咗唔啲冇咁哋佢嗰]/;
/** Which of them somebody reads: by what they wrote, newest first ("ok" says nothing, the line before it does), else by the language of their app */
export function plainId(wrote: readonly string[], tag?: string | null, country?: string | null): string {
  const at = wrote.find(t => tongue(t)), lang = at ? ID[tongue(at)!] ?? 'en' : (tag ?? 'en').toLowerCase().split('-')[0], c = country?.toUpperCase() ?? '';
  const region = c || (tag ?? '').split('-')[1]?.toUpperCase() || '';
  if (lang === 'zh') return region === 'HK' || region === 'MO' || HONG_KONG.test(at ?? '') ? 'zh-HK' : region === 'TW' || TRADITIONAL.test(at ?? '') || /hant/i.test(tag ?? '') ? 'zh-TW' : 'zh';
  if (lang === 'es') return wordsIdOf(region ? `es-${region}` : tag?.startsWith('es') ? tag : 'es');
  if (lang === 'pt') return ['PT', 'AO', 'MZ', 'CV'].includes(region) ? 'pt-PT' : 'pt';
  return lang === 'no' || lang === 'nn' ? 'nb' : FOUR[lang] ? lang : 'en';
}

// What leaves something to look at under her answer. The rest is simply done.
const BELOW = new Set(['find_table', 'plan_trip', 'send_flowers', 'gift_ideas', 'shop_style', 'find_spots', 'buy_item', 'order_food', 'order_groceries', 'book_ride', 'find_experience', 'mood_playlist', 'find_research', 'draft_note_to_partner', 'look_back', 'lay_out', 'settle']);
/** What to say when she has no words of her own: about the last thing she did, or that she can't think just now. `quiet`: nobody's waiting, so nothing rather than that. */
export function plainly(ran: string[], who: { wrote: readonly string[]; tag?: string | null; country?: string | null; quiet?: boolean }): string {
  const did = naturalFallback(ran), id = plainId(who.wrote, who.tag, who.country), [below, done, sorry] = FOUR[id];
  if (!did) return who.quiet ? '' : sorry;
  // In English there's a line for each thing she does
  if (id === 'en') return did;
  const last = [...ran].reverse().find(t => naturalFallback([t]))!; return BELOW.has(last) ? below : done;
}
export const hourIsUp = (who: { wrote: readonly string[]; tag?: string | null; country?: string | null }): string => FOUR[plainId(who.wrote, who.tag, who.country)][3];

// ---------- A plan the two of them settle on, and the week's idea ----------

export interface PlanWords { picked: string; added: string; set: string; cant: string; said: string; other: string; told: string; off: string; us: string; done: string; not_yet: string; skipped: string }
export const PLAN: Record<WordsId, PlanWords> = {
  en: {
    picked: '{name} picked {when} for "{title}". It\'s in your dates, and you can add it to your calendar from the plan.', added: ' {name} added: "{note}"', set: 'It\'s set: "{title}", {when}. I\'ll remind you both.',
    cant: '{name} can\'t make those times for "{title}".', said: ' They said: "{note}"', other: ' Want me to suggest other times?', told: "Got it. I've let them know those times don't work.", off: '{name} called off "{title}".',
    us: '{name} picked {when}. It\'s set: "{title}". I\'ll remind you both.', done: "Love that. I'll build on it next Sunday.", not_yet: "No rush. There's still time this week.", skipped: "Fair enough. Next Sunday I'll suggest something lighter.",
  },
  fr: {
    picked: '{name} a choisi une date pour « {title} ». {when}. C’est dans tes dates, et tu peux l’ajouter à ton agenda depuis le plan.', added: ' Son mot : « {note} »', set: 'C’est noté : « {title} ». {when}. Je vous le rappellerai.',
    cant: '{name} n’est pas libre à ces horaires pour « {title} ».', said: ' Son mot : « {note} »', other: ' Je propose d’autres horaires ?', told: 'Bien reçu. J’ai fait passer le mot : ces horaires ne vont pas.', off: '{name} a annulé « {title} ».',
    us: '{name} a choisi. {when}. C’est noté : « {title} ». Je vous le rappellerai.', done: 'J’adore. Dimanche, je pars de là pour la suite.', not_yet: 'Rien ne presse. La semaine n’est pas finie.', skipped: 'Pas de souci. Dimanche, je proposerai plus léger.',
  },
  es: {
    picked: '{name} ha elegido día para «{title}». {when}. Está en tus fechas y puedes añadirlo a tu calendario desde el plan.', added: ' Su nota: «{note}»', set: 'Hecho: «{title}». {when}. Os lo recordaré.',
    cant: 'A {name} no le van bien esas horas para «{title}».', said: ' Su nota: «{note}»', other: ' ¿Propongo otras?', told: 'Vale. Ya sabe que esas horas no te van bien.', off: '{name} ha cancelado «{title}».',
    us: '{name} ha elegido. {when}. Hecho: «{title}». Os lo recordaré.', done: 'Me encanta. El domingo sigo por ahí.', not_yet: 'Sin prisa. Aún queda semana.', skipped: 'Me parece bien. El domingo propondré algo más ligero.',
  },
  'es-MX': {
    picked: '{name} eligió día para “{title}”. {when}. Está en tus fechas y puedes agregarlo a tu calendario desde el plan.', added: ' Su nota: “{note}”', set: 'Listo: “{title}”. {when}. Yo les recuerdo.',
    cant: 'A {name} no le funcionan esas horas para “{title}”.', said: ' Su nota: “{note}”', other: ' ¿Propongo otras?', told: 'Listo. Ya sabe que esas horas no te funcionan.', off: '{name} canceló “{title}”.',
    us: '{name} ya eligió. {when}. Listo: “{title}”. Yo les recuerdo.', done: 'Me encanta. El domingo sigo por ahí.', not_yet: 'Sin prisa. Todavía queda semana.', skipped: 'Está bien. El domingo propongo algo más ligero.',
  },
  it: {
    picked: '{name} ha scelto il giorno per “{title}”. {when}. È tra le tue date, e puoi aggiungerlo al calendario dal piano.', added: ' E aggiunge: “{note}”', set: 'Fatto: “{title}”. {when}. Ve lo ricordo io.',
    cant: '{name} non riesce in quegli orari per “{title}”.', said: ' E aggiunge: “{note}”', other: ' Ne propongo altri?', told: 'Ricevuto. Ho detto che quegli orari non vanno bene.', off: '{name} ha annullato “{title}”.',
    us: '{name} ha scelto. {when}. Fatto: “{title}”. Ve lo ricordo io.', done: 'Mi piace. Domenica riparto da qui.', not_yet: 'Con calma. La settimana non è finita.', skipped: 'Va bene così. Domenica propongo qualcosa di più leggero.',
  },
  de: {
    picked: '{name} hat für „{title}“ einen Termin ausgesucht. {when}. Er steht bei deinen Daten, und vom Plan aus kommt er in deinen Kalender.', added: ' Dazu: „{note}“', set: 'Steht: „{title}“. {when}. Ich erinnere euch beide.',
    cant: '{name} kann zu den Zeiten für „{title}“ nicht.', said: ' Dazu: „{note}“', other: ' Soll ich andere vorschlagen?', told: 'Alles klar. Ich habe Bescheid gesagt, dass die Zeiten nicht passen.', off: '{name} hat „{title}“ abgesagt.',
    us: '{name} hat ausgesucht. {when}. Steht: „{title}“. Ich erinnere euch beide.', done: 'Schön. Am Sonntag mache ich da weiter.', not_yet: 'Kein Stress. Die Woche ist noch nicht vorbei.', skipped: 'Auch gut. Am Sonntag schlage ich etwas Leichteres vor.',
  },
  pt: {
    picked: '{name} escolheu o dia de “{title}”. {when}. Está nas suas datas, e dá para colocar no calendário a partir do plano.', added: ' E deixou um recado: “{note}”', set: 'Combinado: “{title}”. {when}. Eu lembro vocês.',
    cant: 'Esses horários para “{title}” não dão para {name}.', said: ' E deixou um recado: “{note}”', other: ' Sugiro outros?', told: 'Certo. Já avisei que esses horários não dão.', off: '{name} cancelou “{title}”.',
    us: '{name} escolheu. {when}. Combinado: “{title}”. Eu lembro vocês.', done: 'Adorei. No domingo eu continuo daí.', not_yet: 'Sem pressa. A semana ainda não acabou.', skipped: 'Tudo bem. No domingo eu sugiro algo mais leve.',
  },
  'pt-PT': {
    picked: '{name} escolheu o dia de “{title}”. {when}. Está nas tuas datas, e podes juntá-lo ao calendário a partir do plano.', added: ' E deixou um recado: “{note}”', set: 'Combinado: “{title}”. {when}. Eu lembro-vos.',
    cant: 'Essas horas para “{title}” não dão para {name}.', said: ' E deixou um recado: “{note}”', other: ' Sugiro outras?', told: 'Certo. Já avisei que essas horas não dão.', off: '{name} cancelou “{title}”.',
    us: '{name} escolheu. {when}. Combinado: “{title}”. Eu lembro-vos.', done: 'Adorei. No domingo continuo daí.', not_yet: 'Sem pressa. A semana ainda não acabou.', skipped: 'Tudo bem. No domingo sugiro algo mais leve.',
  },
  ja: {
    picked: '{name}さんが「{title}」の日を選びました。{when}。予定に入れてあります。カレンダーには、プランから追加できます。', added: '{name}さんからひとこと「{note}」', set: '決まりです。「{title}」、{when}。ふたりにお知らせしますね。',
    cant: '「{title}」の日時は、{name}さんの都合がつかないそうです。', said: 'ひとこと「{note}」。', other: 'ほかの日時を考えましょうか？', told: '了解です。その日時は難しいと伝えておきました。', off: '{name}さんが「{title}」を取りやめました。',
    us: '{name}さんが日を選びました。{when}。「{title}」、決まりです。ふたりにお知らせしますね。', done: 'いいですね。日曜はその続きを考えておきます。', not_yet: 'ゆっくりで大丈夫です。今週はまだあります。', skipped: 'わかりました。日曜は、もう少し気軽なものにしますね。',
  },
  ko: {
    picked: '{name}님이 “{title}” 날짜를 골랐어요. {when}. 일정에 넣어 뒀고, 플랜에서 캘린더에 추가할 수 있어요.', added: ' {name}님의 한마디: “{note}”', set: '정해졌어요. “{title}”, {when}. 두 사람에게 알려 줄게요.',
    cant: '“{title}” 시간은 {name}님이 다 어렵대요.', said: ' 한마디: “{note}”.', other: ' 다른 시간을 찾아볼까요?', told: '알겠어요. 그 시간은 어렵다고 전했어요.', off: '{name}님이 “{title}” 계획을 취소했어요.',
    us: '{name}님이 골랐어요. {when}. “{title}”, 정해졌어요. 두 사람에게 알려 줄게요.', done: '너무 좋아요. 일요일에 이어서 생각해 볼게요.', not_yet: '천천히 해도 돼요. 아직 이번 주가 남았어요.', skipped: '괜찮아요. 일요일엔 좀 더 가벼운 걸로 할게요.',
  },
  zh: {
    picked: '{name}给“{title}”选好了时间。{when}。已经记在你的日子里了，也可以从计划里加到日历。', added: '{name}还说：“{note}”', set: '定了。“{title}”，{when}。到时候我会提醒你们俩。',
    cant: '“{title}”的这几个时间，{name}都不方便。', said: '还说：“{note}”。', other: '要我再找几个时间吗？', told: '好的，我已经说了这几个时间不行。', off: '{name}取消了“{title}”。',
    us: '{name}选好了。{when}。“{title}”就这么定了，到时候我会提醒你们俩。', done: '真好。周日我接着往下想。', not_yet: '不着急，这周还没过完。', skipped: '没关系。周日我换个轻松点的。',
  },
};
/** One line about a plan, the time in it said the way it's said there */
export function planLine(tag: string | null | undefined, what: (keyof PlanWords)[], v: { name?: string; title?: string; note?: string; starts_at?: string; tz?: string }): string {
  const id = wordsIdOf(tag), w = PLAN[id], when = !v.starts_at ? '' : id === 'en' ? formatOption({ starts_at: v.starts_at }, v.tz ?? 'UTC') : whenText(v.starts_at, v.tz ?? 'UTC', tag);
  return what.map(k => fillIn(w[k], { name: v.name ?? '', title: v.title ?? '', note: v.note ?? '', when })).join('');
}
