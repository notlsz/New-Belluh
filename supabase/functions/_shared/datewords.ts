// How the standing date is said, in every language Belluh speaks: the time the way people there say it ("jeudi soir, vers
// 20 h", "木曜の夜、19時ごろ"), and the few lines Bella sends. They're written by hand rather than rewritten by a model,
// so a date still goes out, right, when no model answers. The plan's own words come from the model in the reader's
// language (dates.ts). An hour is always "around": an evening booked to the minute feels like work (Tonietto and Malkoc,
// Journal of Marketing Research, 2016). Pure, used by the server and the app, unit-tested in Node (tests/dates.test.ts).

import { onClock, localDay, addDays, type Every } from './dates.ts';

export type WordsId = 'en' | 'ja' | 'ko' | 'zh' | 'fr' | 'it' | 'de' | 'es' | 'es-MX' | 'pt' | 'pt-PT';
const SPAIN = ['ES', 'GB', 'FR', 'IT', 'PT', 'CH'];
/** "de-CH" reads German, "pt-PT" its own Portuguese, anything else English */
export function wordsIdOf(tag: string | null | undefined): WordsId {
  const [lang, region] = (tag ?? 'en').split('-');
  // Spain and the countries around it say "vosotros"; nobody in the Americas does (src/i18n/locale.ts has the same rule)
  if (lang === 'es' && region && !SPAIN.includes(region)) return 'es-MX';
  if (lang === 'pt' && region === 'PT') return 'pt-PT';
  return (['ja', 'ko', 'zh', 'fr', 'it', 'de', 'es', 'pt'] as const).find(l => l === lang) ?? 'en';
}
const TAG: Record<WordsId, string> = { en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', fr: 'fr-FR', it: 'it-IT', de: 'de-DE', es: 'es-ES', 'es-MX': 'es-MX', pt: 'pt-BR', 'pt-PT': 'pt-PT' };
export const tagFor = (tag: string | null | undefined): string => { try { return tag && Intl.DateTimeFormat.supportedLocalesOf([tag]).length ? tag : TAG[wordsIdOf(tag)]; } catch { return TAG[wordsIdOf(tag)]; } };

/** The language the model writes a plan in, or null for English */
export const LANGUAGE: Record<WordsId, string | null> = {
  en: null, ja: 'Japanese (natural, warm, soft polite-casual, never stiff keigo)', ko: 'Korean (warm, friendly 해요체)', zh: 'Simplified Chinese (mainland, natural and warm)',
  fr: 'French (France; you are talking to both of them, so vous)', it: 'Italian (talking to both of them, so voi)', de: 'German (talking to both of them, so ihr)',
  es: 'Spanish from Spain (talking to both of them, so vosotros)', 'es-MX': 'Mexican Spanish (talking to both of them, so ustedes, never vosotros)',
  pt: 'Brazilian Portuguese (vocês, warm and informal)', 'pt-PT': 'European Portuguese from Portugal (talking to both of them, never Brazilian forms)',
};

// ---------- When ----------

type Part = 0 | 1 | 2 | 3;                                  // morning, midday, afternoon, evening
const partOf = (m: number): Part => (m < 11.5 * 60 ? 0 : m < 14 * 60 ? 1 : m < 17 * 60 ? 2 : 3);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Thursday evening, around 7", "Ce soir, vers 20 h": the day and hour on the reader's own clock */
export function whenText(iso: string, tz: string, tag: string | null | undefined, now = new Date()): string {
  const id = wordsIdOf(tag), t = tagFor(tag), at = onClock(iso, tz), today = localDay(now, tz);
  const h = Math.floor(at.minutes / 60), m = at.minutes % 60, p = partOf(at.minutes), h12 = h % 12 || 12, two = String(m).padStart(2, '0');
  const rel = at.date === today ? 0 : at.date === addDays(today, 1) ? 1 : null, far = at.date > addDays(today, 6);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(t, { timeZone: tz, ...o }).format(new Date(iso));
  const day = fmt({ weekday: 'long' }), date = far ? fmt({ month: 'long', day: 'numeric' }) : '';
  switch (id) {
    case 'ja': {
      const time = `${h}時${m === 30 ? '半' : m ? `${m}分` : ''}ごろ`, part = [h < 10 ? 'の朝' : 'の午前', 'の昼', 'の午後', 'の夜'][p], wd = day.replace('曜日', '曜');
      if (rel === 0) return `${[h < 10 ? '今朝' : '今日の午前', '今日の昼', '今日の午後', '今夜'][p]}、${time}`;
      if (rel === 1) return `明日${part}、${time}`;
      return `${far ? `${date}（${wd.replace('曜', '')}）` : wd}${part}、${time}`;
    }
    case 'ko': {
      const time = `${h12}시${m === 30 ? ' 반' : m ? ` ${m}분` : ''}쯤`, part = ['오전', '낮', '오후', '저녁'][p];
      return `${rel === 0 ? '오늘' : rel === 1 ? '내일' : far ? `${date} ${day}` : day} ${part}, ${time}`;
    }
    case 'zh': {
      const time = `${h12}点${m === 30 ? '半' : m ? `${two}分` : ''}左右`, part = ['上午', '中午', '下午', '晚上'][p], wd = day.replace('星期', '周');
      if (rel === 0) return `${p === 3 ? '今晚' : `今天${part}`}${time}`;
      return `${rel === 1 ? '明天' : far ? `${date}${wd}` : wd}${part}${time}`;
    }
    case 'fr': {
      const time = `vers ${h} h${m ? ` ${two}` : ''}`, part = ['matin', 'midi', 'après-midi', 'soir'][p];
      if (rel === 0) return `${['Ce matin', 'Ce midi', 'Cet après-midi', 'Ce soir'][p]}, ${time}`;
      if (far) return `${cap(day)} ${date} ${['au matin', 'à midi', 'après-midi', 'au soir'][p]}, ${time}`;
      return `${rel === 1 ? 'Demain' : cap(day)} ${part}, ${time}`;
    }
    case 'it': {
      const time = `verso ${h === 1 ? 'l’' : 'le '}${h}${m ? `:${two}` : ''}`, part = ['mattina', 'a pranzo', 'pomeriggio', 'sera'][p];
      if (rel === 0) return `${['Stamattina', 'Oggi a pranzo', 'Oggi pomeriggio', 'Stasera'][p]}, ${time}`;
      return `${rel === 1 ? 'Domani' : cap(day)}${far ? ` ${date}` : ''} ${part}, ${time}`;
    }
    case 'de': {
      const time = `gegen ${h}${m ? `${t === 'de-CH' ? '.' : ':'}${two}` : ''} Uhr`, part = ['morgen', 'mittag', 'nachmittag', 'abend'][p];
      if (rel === 0) return `Heute ${cap(part)}, ${time}`;
      return `${rel === 1 ? (p === 0 ? 'Morgen früh' : `Morgen ${cap(part)}`) : `${day}${part}`}${far ? `, ${date}` : ''}, ${time}`;
    }
    case 'es': case 'es-MX': {
      const mx = id === 'es-MX', night = mx ? h >= 19 : h >= 20, part = h < 12 ? 'por la mañana' : h < 14 && !mx ? 'al mediodía' : night ? 'por la noche' : 'por la tarde';
      const time = mx ? `como a la${h12 === 1 ? '' : 's'} ${h12}${m ? `:${two}` : ''}` : `sobre la${h === 1 ? '' : 's'} ${h}:${two}`;
      if (rel === 0) return `${h < 12 ? 'Esta mañana' : night ? 'Esta noche' : 'Esta tarde'}, ${time}`;
      return `${rel === 1 ? 'Mañana' : `El ${day}${far ? ` ${date}` : ''}`} ${part}, ${time}`;
    }
    case 'pt': case 'pt-PT': {
      const time = `por volta da${h === 1 ? '' : 's'} ${h}h${m ? two : ''}`, part = ['de manhã', 'na hora do almoço', 'à tarde', 'à noite'][p], ptPart = p === 1 ? (id === 'pt' ? 'na hora do almoço' : 'à hora de almoço') : part;
      const short = cap(day.replace('-feira', ''));
      if (rel === 0) return `${p === 3 ? 'Hoje à noite' : `Hoje ${ptPart}`}, ${time}`;
      return `${rel === 1 ? 'Amanhã' : short} ${ptPart}${far ? `, ${date}` : ''}, ${time}`;
    }
    default: {
      const time = `around ${h12}${m ? `:${two}` : ''}`, part = ['morning', 'at midday', 'afternoon', 'evening'][p];
      if (rel === 0) return `${['This morning', 'Today at midday', 'This afternoon', 'Tonight'][p]}, ${time}`;
      return `${rel === 1 ? 'Tomorrow' : day} ${part}${far ? `, ${date}` : ''}, ${time}`;
    }
  }
}

// ---------- What Bella sends ----------

export interface DateWords {
  every: Record<Every, string>;
  first: string; firstMine: string; fresh: string;
  then: string; apart: string; home: string; title2: string;
  cost: string; free: string;
  reply: string; replyAfter: string;
  youIn: string; partnerIn: string; on: string; book: string; off: string; offTheirs: string; ask: string;
  after: string; loved: string; fine: string; notUs: string;
  keep: string; looking: string; noMore: string; paused: string;
  changed: string; pausedBy: string; tableStill: string; renews: string;
}
const W: Record<WordsId, DateWords> = {
  en: {
    every: { week: 'every week', two_weeks: 'every two weeks', month: 'once a month' },
    first: '{name} asked me to plan you two a date {every}, so neither of you has to. Here’s the first.', firstMine: 'Here’s your first.', fresh: 'Another idea, then.',
    then: '{first}, then {second}, {n} min on foot.', apart: 'You: {mine}. {name}: {theirs}.', home: 'At home.', title2: '{first}, then {second}',
    cost: 'About {cost} for both of you.', free: 'It costs nothing.',
    reply: 'Reply IN, ANOTHER or NOT THIS WEEK.', replyAfter: 'Reply LOVED IT, FINE or NOT US.',
    youIn: 'You’re in. I’ll tell you as soon as {name} is.', partnerIn: '{name}’s in. Are you?', on: 'It’s on. {when}: {title}. I’ll remind you both that day.', book: 'Book your table: {url}',
    off: 'Not this time, then. I’ll have another evening for you two.', offTheirs: '{name} can’t this time. I’ll have another evening for you two.', ask: 'Something to ask each other: {ask}',
    after: 'How was it? {title}.', loved: 'I’ll remember that one.', fine: 'Good. I’ll aim a little higher next time.', notUs: 'Noted. Nothing like that again.',
    keep: 'That was your second date on us. Want me to keep them coming? {price} a month for both of you, and you can stop whenever you like.', looking: 'I’m still looking for a good one. I’ll write as soon as I have it.', noMore: 'That’s all my ideas for this evening. Shall we leave it to another one? Reply NOT THIS WEEK.', paused: 'Okay, no more dates from me until you say so.',
    changed: '{name} changed the plan.', pausedBy: '{name} paused your dates for now.', tableStill: '{place}: your table is still booked. Let them know you’re not coming.', renews: 'A reminder: Duo renews on {date} for {price}. If you’d rather stop, it’s two taps on your own page.',
  },
  ja: {
    every: { week: '毎週', two_weeks: '2週間に1回', month: '月に1回' },
    first: '{name}さんに頼まれて、{every}、ふたりのデートを考えることになりました。どちらも考えなくていいように。最初のひとつです。', firstMine: '最初のひとつです。', fresh: 'では、別の案を。',
    then: '{first}、そのあと{second}（徒歩{n}分）。', apart: 'あなたは{mine}。{name}さんは{theirs}。', home: 'おうちで。', title2: '{first}、それから{second}',
    cost: 'ふたりで{cost}くらい。', free: 'お金はかかりません。',
    reply: '返信は IN（行く）、ANOTHER（別の案）、NOT THIS WEEK（今回はなし）で。', replyAfter: '返信は LOVED IT（最高）、FINE（まあまあ）、NOT US（合わなかった）で。',
    youIn: '了解です。{name}さんの返事が来たら、すぐに知らせますね。', partnerIn: '{name}さんは行くそうです。あなたは？', on: '決まりです。{when}、{title}。当日、ふたりに知らせますね。', book: '予約はこちらから：{url}',
    off: 'では、今回はなしで。また別の日を考えておきます。', offTheirs: '{name}さん、今回は都合がつかないそうです。また別の日を考えておきます。', ask: 'その日、聞いてみてほしいこと：{ask}',
    after: 'どうでしたか？「{title}」', loved: '覚えておきますね。', fine: 'よかった。次はもう少しいいものを。', notUs: 'わかりました。こういうのはもうやめておきます。',
    keep: '無料のデートは、これで2回目でした。これからも続けますか？ふたりで月{price}、いつでもやめられます。', looking: 'いいものを探しています。見つかったらすぐ知らせますね。', noMore: 'この日の案は、これで全部です。また別の日にしましょうか？ NOT THIS WEEK と返信してください。', paused: 'わかりました。声をかけてもらうまで、お休みしますね。',
    changed: '{name}さんが予定を変えました。', pausedBy: '{name}さんが、ふたりのデートをいったんお休みにしました。', tableStill: '{place}の予約はまだ残っています。お店に取り消しの連絡をお願いします。', renews: 'お知らせです。Duoは{date}に{price}で更新されます。やめるときは、自分のページから2タップで解約できます。',
  },
  ko: {
    every: { week: '매주', two_weeks: '2주에 한 번', month: '한 달에 한 번' },
    first: '{name}님이 {every} 두 사람의 데이트를 짜 달라고 했어요. 둘 중 누구도 계획하지 않아도 되게요. 첫 번째예요.', firstMine: '첫 번째 데이트예요.', fresh: '그럼 다른 아이디어예요.',
    then: '{first}, 그다음 {second}. 걸어서 {n}분이에요.', apart: '여기는 {mine}, {name}님은 {theirs}.', home: '집에서요.', title2: '{first}, 그리고 {second}',
    cost: '둘이서 {cost} 정도예요.', free: '돈은 안 들어요.',
    reply: 'IN(갈래요), ANOTHER(다른 거), NOT THIS WEEK(이번엔 패스) 중에 답장해 주세요.', replyAfter: 'LOVED IT(최고), FINE(괜찮았어요), NOT US(우리랑 안 맞아요) 중에 답장해 주세요.',
    youIn: '좋아요. {name}님이 답하면 바로 알려 줄게요.', partnerIn: '{name}님은 간대요. 어때요?', on: '정해졌어요. {when}, {title}. 그날 두 사람에게 알려 줄게요.', book: '자리 예약하기: {url}',
    off: '이번엔 쉬어요. 다른 날로 또 찾아볼게요.', offTheirs: '{name}님이 이번엔 어렵대요. 다른 날로 또 찾아볼게요.', ask: '그날 서로에게 물어볼 것: {ask}',
    after: '어땠어요? {title}.', loved: '기억해 둘게요.', fine: '다행이에요. 다음엔 조금 더 좋은 걸로 찾아볼게요.', notUs: '알겠어요. 이런 건 다시 안 할게요.',
    keep: '무료 데이트는 이번이 두 번째였어요. 계속할까요? 두 사람 합쳐 한 달에 {price}이고, 언제든 그만둘 수 있어요.', looking: '좋은 걸 아직 찾고 있어요. 찾으면 바로 알려 줄게요.', noMore: '이날을 위한 아이디어는 여기까지예요. 다른 날로 할까요? NOT THIS WEEK라고 답장해 주세요.', paused: '알겠어요. 다시 말해 줄 때까지 쉴게요.',
    changed: '{name}님이 계획을 바꿨어요.', pausedBy: '{name}님이 두 사람의 데이트를 잠시 쉬기로 했어요.', tableStill: '{place} 예약은 아직 남아 있어요. 못 간다고 가게에 알려 주세요.', renews: '알려 드려요. Duo는 {date}에 {price}로 갱신돼요. 그만두고 싶으면 내 페이지에서 두 번만 누르면 돼요.',
  },
  zh: {
    every: { week: '每周', two_weeks: '每两周', month: '每个月' },
    first: '{name}请我{every}为你们俩安排一次约会，这样谁都不用操心。这是第一次。', firstMine: '这是你们的第一次。', fresh: '那换一个。',
    then: '{first}，然后去{second}，走路 {n} 分钟。', apart: '你：{mine}。{name}：{theirs}。', home: '在家。', title2: '{first}，然后{second}',
    cost: '两个人大约 {cost}。', free: '不用花钱。',
    reply: '回复 IN（去）、ANOTHER（换一个）或 NOT THIS WEEK（这次算了）。', replyAfter: '回复 LOVED IT（很喜欢）、FINE（还行）或 NOT US（不适合我们）。',
    youIn: '好，算你一个。{name}一答应我就告诉你。', partnerIn: '{name}说去。你呢？', on: '定了。{when}，{title}。当天我会提醒你们俩。', book: '订位：{url}',
    off: '那这次先不约。我再给你们俩找一天。', offTheirs: '{name}这次不方便。我再给你们俩找一天。', ask: '那天可以问问对方：{ask}',
    after: '怎么样？{title}。', loved: '我记住这次了。', fine: '不错。下次我再用心一点。', notUs: '记下了，以后不安排这种。',
    keep: '免费的约会，这是第二次。要我继续安排吗？两个人一共每月 {price}，随时可以停。', looking: '我还在找合适的，找到就告诉你们。', noMore: '这一晚的点子都给你们了。换一天好吗？回复 NOT THIS WEEK。', paused: '好，等你们开口我再安排。',
    changed: '{name}改了安排。', pausedBy: '{name}先把你们的约会暂停了。', tableStill: '{place}的位子还留着，记得跟店里说一声不去了。', renews: '提醒一下：双人版会在{date}续费，{price}。不想继续的话，在你自己的页面点两下就能停。',
  },
  fr: {
    every: { week: 'chaque semaine', two_weeks: 'toutes les deux semaines', month: 'une fois par mois' },
    first: '{name} m’a demandé de vous prévoir une sortie à deux {every}, pour qu’aucun de vous n’ait à le faire. Voici la première.', firstMine: 'Voici votre première.', fresh: 'Une autre idée, alors.',
    then: '{first}, puis {second}, à {n} min à pied.', apart: 'Toi : {mine}. {name} : {theirs}.', home: 'À la maison.', title2: '{first}, puis {second}',
    cost: 'Environ {cost} pour vous deux.', free: 'Ça ne coûte rien.',
    reply: 'Réponds IN (j’en suis), ANOTHER (autre chose) ou NOT THIS WEEK (pas cette fois).', replyAfter: 'Réponds LOVED IT (adoré), FINE (bien) ou NOT US (pas pour nous).',
    youIn: 'C’est noté. Je te dis dès que {name} répond.', partnerIn: '{name} en est. Et toi ?', on: 'C’est dit. {when} : {title}. Je vous le rappelle à tous les deux le jour même.', book: 'Réserver votre table : {url}',
    off: 'Pas cette fois, alors. Je vous trouve un autre soir.', offTheirs: '{name} ne peut pas cette fois. Je vous trouve un autre soir.', ask: 'Une question à vous poser : {ask}',
    after: 'C’était comment ? {title}.', loved: 'Celle-là, je m’en souviendrai.', fine: 'Bien. La prochaine fois, je vise un peu plus haut.', notUs: 'C’est noté. Plus rien de ce genre.',
    keep: 'C’était votre deuxième sortie offerte. Je continue ? {price} par mois pour vous deux, et vous arrêtez quand vous voulez.', looking: 'Je cherche encore la bonne idée. Je t’écris dès que je l’ai.', noMore: 'Je n’ai plus d’idées pour ce soir-là. On garde ça pour un autre ? Réponds NOT THIS WEEK.', paused: 'D’accord, plus de sorties de ma part jusqu’à ce que tu me le dises.',
    changed: '{name} a changé le programme.', pausedBy: '{name} a mis vos sorties en pause pour l’instant.', tableStill: '{place} : votre table est toujours réservée. Pense à l’annuler.', renews: 'Petit rappel : Duo se renouvelle le {date}, pour {price}. Pour arrêter, deux gestes suffisent sur ta page.',
  },
  it: {
    every: { week: 'ogni settimana', two_weeks: 'ogni due settimane', month: 'una volta al mese' },
    first: '{name} mi ha chiesto di organizzarvi un’uscita {every}, così nessuno dei due deve pensarci. Ecco la prima.', firstMine: 'Ecco la vostra prima.', fresh: 'Allora un’altra idea.',
    then: '{first}, poi {second}, a {n} min a piedi.', apart: 'Tu: {mine}. {name}: {theirs}.', home: 'A casa.', title2: '{first}, poi {second}',
    cost: 'Circa {cost} in due.', free: 'Non costa niente.',
    reply: 'Rispondi IN (ci sto), ANOTHER (un’altra) o NOT THIS WEEK (stavolta no).', replyAfter: 'Rispondi LOVED IT (bellissima), FINE (carina) o NOT US (non fa per noi).',
    youIn: 'Ci sei. Ti dico appena risponde {name}.', partnerIn: '{name} ci sta. E tu?', on: 'È deciso. {when}: {title}. Ve lo ricordo quel giorno.', book: 'Prenota il tavolo: {url}',
    off: 'Allora stavolta no. Vi trovo un’altra sera.', offTheirs: '{name} stavolta non può. Vi trovo un’altra sera.', ask: 'Una cosa da chiedervi: {ask}',
    after: 'Com’è andata? {title}.', loved: 'Questa me la ricordo.', fine: 'Bene. La prossima volta punto un po’ più in alto.', notUs: 'Segnato. Niente del genere, mai più.',
    keep: 'Era la vostra seconda uscita offerta. Continuo? {price} al mese in due, e smettete quando volete.', looking: 'Sto ancora cercando quella giusta. Ti scrivo appena ce l’ho.', noMore: 'Per questa sera ho finito le idee. Facciamo un’altra volta? Rispondi NOT THIS WEEK.', paused: 'Va bene, niente più uscite da parte mia finché non me lo dici.',
    changed: '{name} ha cambiato il programma.', pausedBy: '{name} ha messo in pausa le vostre uscite, per ora.', tableStill: '{place}: il tavolo è ancora prenotato. Ricordati di disdirlo.', renews: 'Un promemoria: Duo si rinnova il {date}, per {price}. Se preferisci smettere, bastano due tocchi sulla tua pagina.',
  },
  de: {
    every: { week: 'jede Woche', two_weeks: 'alle zwei Wochen', month: 'einmal im Monat' },
    first: '{name} hat mich gebeten, euch {every} ein Date zu planen, damit es keiner von euch tun muss. Hier ist das erste.', firstMine: 'Hier ist euer erstes.', fresh: 'Dann eine andere Idee.',
    then: '{first}, danach {second}, {n} Min. zu Fuß.', apart: 'Du: {mine}. {name}: {theirs}.', home: 'Zu Hause.', title2: '{first}, danach {second}',
    cost: 'Etwa {cost} für euch beide.', free: 'Es kostet nichts.',
    reply: 'Antworte IN (bin dabei), ANOTHER (was anderes) oder NOT THIS WEEK (diesmal nicht).', replyAfter: 'Antworte LOVED IT (toll), FINE (ganz gut) oder NOT US (nichts für uns).',
    youIn: 'Du bist dabei. Ich sag dir, sobald {name} es auch ist.', partnerIn: '{name} ist dabei. Du auch?', on: 'Abgemacht. {when}: {title}. Ich erinnere euch beide an dem Tag.', book: 'Tisch reservieren: {url}',
    off: 'Dann diesmal nicht. Ich finde euch einen anderen Abend.', offTheirs: '{name} kann diesmal nicht. Ich finde euch einen anderen Abend.', ask: 'Etwas, das ihr euch fragen könnt: {ask}',
    after: 'Wie war’s? {title}.', loved: 'Das merke ich mir.', fine: 'Gut. Nächstes Mal ziele ich etwas höher.', notUs: 'Notiert. So etwas nicht noch mal.',
    keep: 'Das war euer zweites Date auf uns. Soll ich weitermachen? {price} im Monat für euch beide, und ihr hört auf, wann ihr wollt.', looking: 'Ich suche noch nach etwas Gutem. Ich schreibe, sobald ich es habe.', noMore: 'Mehr Ideen habe ich für diesen Abend nicht. Ein andermal? Antworte NOT THIS WEEK.', paused: 'Okay, keine Dates mehr von mir, bis du etwas sagst.',
    changed: '{name} hat den Plan geändert.', pausedBy: '{name} hat eure Dates erst mal pausiert.', tableStill: '{place}: Euer Tisch ist noch reserviert. Sag dort kurz ab.', renews: 'Zur Erinnerung: Duo verlängert sich am {date}, für {price}. Wenn du lieber aufhörst, reichen zwei Tipps auf deiner Seite.',
  },
  es: {
    every: { week: 'cada semana', two_weeks: 'cada dos semanas', month: 'una vez al mes' },
    first: '{name} me ha pedido que os prepare una cita {every}, para que ninguno tenga que pensarla. Aquí va la primera.', firstMine: 'Aquí va vuestra primera.', fresh: 'Pues otra idea.',
    then: '{first} y luego {second}, a {n} min a pie.', apart: 'Tú: {mine}. {name}: {theirs}.', home: 'En casa.', title2: '{first} y luego {second}',
    cost: 'Unos {cost} entre los dos.', free: 'No cuesta nada.',
    reply: 'Responde IN (me apunto), ANOTHER (otra idea) o NOT THIS WEEK (esta vez no).', replyAfter: 'Responde LOVED IT (me encantó), FINE (bien) o NOT US (no es lo nuestro).',
    youIn: 'Apuntado. Te digo en cuanto {name} responda.', partnerIn: '{name} se apunta. ¿Y tú?', on: 'Hecho. {when}: {title}. Os lo recuerdo a los dos ese día.', book: 'Reservad mesa: {url}',
    off: 'Pues esta vez no. Os busco otra noche.', offTheirs: '{name} no puede esta vez. Os busco otra noche.', ask: 'Algo para preguntaros: {ask}',
    after: '¿Qué tal? {title}.', loved: 'Esa me la guardo.', fine: 'Bien. La próxima apunto un poco más alto.', notUs: 'Anotado. Nada parecido otra vez.',
    keep: 'Esa era vuestra segunda cita gratis. ¿Sigo? {price} al mes para los dos, y lo dejáis cuando queráis.', looking: 'Sigo buscando una buena. Te escribo en cuanto la tenga.', noMore: 'No me quedan ideas para esa noche. ¿La dejamos para otra? Responde NOT THIS WEEK.', paused: 'Vale, no os preparo más citas hasta que me lo digas.',
    changed: '{name} ha cambiado el plan.', pausedBy: '{name} ha puesto vuestras citas en pausa por ahora.', tableStill: '{place}: vuestra mesa sigue reservada. Avisa de que no vais.', renews: 'Un recordatorio: Duo se renueva el {date} por {price}. Si prefieres dejarlo, son dos toques en tu página.',
  },
  'es-MX': {
    every: { week: 'cada semana', two_weeks: 'cada dos semanas', month: 'una vez al mes' },
    first: '{name} me pidió que les prepare una cita {every}, para que ninguno de los dos tenga que planearla. Aquí va la primera.', firstMine: 'Aquí va su primera.', fresh: 'Va otra idea.',
    then: '{first} y luego {second}, a {n} min caminando.', apart: 'Tú: {mine}. {name}: {theirs}.', home: 'En casa.', title2: '{first} y luego {second}',
    cost: 'Como {cost} entre los dos.', free: 'No cuesta nada.',
    reply: 'Responde IN (sí voy), ANOTHER (otra idea) o NOT THIS WEEK (esta vez no).', replyAfter: 'Responde LOVED IT (me encantó), FINE (bien) o NOT US (no es lo nuestro).',
    youIn: 'Listo, ya te apunté. Te aviso en cuanto {name} conteste.', partnerIn: '{name} sí va. ¿Y tú?', on: 'Ya quedó. {when}: {title}. Les recuerdo a los dos ese día.', book: 'Reserven su mesa: {url}',
    off: 'Entonces esta vez no. Les busco otra noche.', offTheirs: '{name} no puede esta vez. Les busco otra noche.', ask: 'Algo para preguntarse: {ask}',
    after: '¿Cómo les fue? {title}.', loved: 'Esa la voy a recordar.', fine: 'Bien. A la próxima le apunto un poco más alto.', notUs: 'Anotado. Nada parecido otra vez.',
    keep: 'Esa fue su segunda cita gratis. ¿Le sigo? {price} al mes para los dos, y paran cuando quieran.', looking: 'Sigo buscando una buena. Te escribo en cuanto la tenga.', noMore: 'Ya no tengo más ideas para esa noche. ¿La dejamos para otra? Responde NOT THIS WEEK.', paused: 'Va, no les preparo más citas hasta que me digas.',
    changed: '{name} cambió el plan.', pausedBy: '{name} puso sus citas en pausa por ahora.', tableStill: '{place}: su mesa sigue reservada. Avisa que no van a ir.', renews: 'Un recordatorio: Duo se renueva el {date} por {price}. Si prefieres dejarlo, son dos toques en tu página.',
  },
  pt: {
    every: { week: 'toda semana', two_weeks: 'a cada duas semanas', month: 'uma vez por mês' },
    first: '{name} me pediu para planejar um encontro de vocês dois {every}, pra ninguém precisar pensar nisso. Aqui vai o primeiro.', firstMine: 'Aqui vai o primeiro de vocês.', fresh: 'Outra ideia, então.',
    then: '{first}, depois {second}, a {n} min a pé.', apart: 'Você: {mine}. {name}: {theirs}.', home: 'Em casa.', title2: '{first}, depois {second}',
    cost: 'Uns {cost} para os dois.', free: 'Não custa nada.',
    reply: 'Responde IN (tô dentro), ANOTHER (outra ideia) ou NOT THIS WEEK (dessa vez não).', replyAfter: 'Responde LOVED IT (amei), FINE (foi bom) ou NOT US (não é a nossa).',
    youIn: 'Você tá dentro. Te aviso assim que {name} responder.', partnerIn: '{name} topou. E você?', on: 'Fechado. {when}: {title}. Lembro vocês dois no dia.', book: 'Reservem a mesa: {url}',
    off: 'Dessa vez não, então. Acho outra noite pra vocês.', offTheirs: '{name} não pode dessa vez. Acho outra noite pra vocês.', ask: 'Uma pergunta para vocês: {ask}',
    after: 'Como foi? {title}.', loved: 'Essa eu vou guardar.', fine: 'Bom. Na próxima eu capricho mais.', notUs: 'Anotado. Nada parecido de novo.',
    keep: 'Esse foi o segundo encontro por nossa conta. Quer que eu continue? {price} por mês para os dois, e vocês param quando quiserem.', looking: 'Ainda tô procurando um bom. Te escrevo assim que achar.', noMore: 'Acabaram minhas ideias para essa noite. Deixamos pra outra? Responde NOT THIS WEEK.', paused: 'Tá bom, sem mais encontros da minha parte até você falar.',
    changed: '{name} mudou o plano.', pausedBy: '{name} deu uma pausa nos encontros de vocês por enquanto.', tableStill: '{place}: a mesa de vocês continua reservada. Avisa lá que vocês não vão.', renews: 'Um lembrete: o Duo renova em {date}, por {price}. Se preferir parar, são dois toques na sua página.',
  },
  'pt-PT': {
    every: { week: 'todas as semanas', two_weeks: 'de duas em duas semanas', month: 'uma vez por mês' },
    first: '{name} pediu-me para vos planear um encontro {every}, para nenhum dos dois ter de o fazer. Aqui vai o primeiro.', firstMine: 'Aqui vai o vosso primeiro.', fresh: 'Outra ideia, então.',
    then: '{first}, depois {second}, a {n} min a pé.', apart: 'Tu: {mine}. {name}: {theirs}.', home: 'Em casa.', title2: '{first}, depois {second}',
    cost: 'Cerca de {cost} para os dois.', free: 'Não custa nada.',
    reply: 'Responde IN (alinho), ANOTHER (outra ideia) ou NOT THIS WEEK (desta vez não).', replyAfter: 'Responde LOVED IT (adorei), FINE (foi bom) ou NOT US (não é para nós).',
    youIn: 'Contigo já conto. Digo-te assim que {name} responder.', partnerIn: '{name} alinha. E tu?', on: 'Está combinado. {when}: {title}. Lembro-vos aos dois nesse dia.', book: 'Reservem a mesa: {url}',
    off: 'Desta vez não, então. Arranjo-vos outra noite.', offTheirs: '{name} não pode desta vez. Arranjo-vos outra noite.', ask: 'Uma pergunta para os dois: {ask}',
    after: 'Como correu? {title}.', loved: 'Desta não me esqueço.', fine: 'Ainda bem. Da próxima aponto um pouco mais alto.', notUs: 'Fica anotado. Nada do género outra vez.',
    keep: 'Este foi o vosso segundo encontro oferecido. Querem que continue? {price} por mês para os dois, e param quando quiserem.', looking: 'Ainda estou à procura de um bom. Escrevo-te assim que o tiver.', noMore: 'Já não tenho ideias para essa noite. Fica para outra? Responde NOT THIS WEEK.', paused: 'Está bem, não planeio mais encontros até me dizeres.',
    changed: '{name} mudou o plano.', pausedBy: '{name} pôs os vossos encontros em pausa por agora.', tableStill: '{place}: a vossa mesa continua reservada. Avisa que não vão.', renews: 'Um lembrete: o Duo renova em {date}, por {price}. Se preferires parar, são dois toques na tua página.',
  },
};
export const dateWords = (tag: string | null | undefined): DateWords => W[wordsIdOf(tag)];
export const ALL_DATE_WORDS = W;

export const fillIn = (s: string, vars: Record<string, string | number>): string => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

// ---------- What people text back ----------

const YES: RegExp = /^(in|i'?m in|count me in|yes|yep|yeah|yes please|sure|let'?s go|let'?s do it|sounds good|行く|行きたい|はい|いいね|いいよ|うん|갈래|갈래요|좋아|좋아요|응|네|好|好的|好呀|去|走|oui|ouais|j'en suis|d'accord|ok pour moi|partant|partante|sì|si|ci sto|va bene|ja|bin dabei|dabei|gerne|sí|me apunto|vale|va|claro|sí voy|sim|tô dentro|to dentro|bora|topo|partiu|alinho|ok|okay)[\s.!。！~]*$/iu;
export type DateReply = { do: 'in' | 'other' | 'no' | 'loved' | 'fine' | 'not_us'; hint: string | null };

/**
 * A text that answers a date Bella sent. The capital words always count; a plain "yes" counts only as an answer to an
 * idea that is waiting (`asked`: 'idea' or 'after'), because on its own it could be about anything.
 */
export function readDateReply(raw: string, asked: 'idea' | 'after' | null): DateReply | null {
  const s = raw.trim().replace(/[\u2019\u2018]/g, "'"), t = s.toLowerCase().replace(/[.!。！\s]+$/g, '');
  if (!asked || s.length > 160) return null;
  if (asked === 'after') {
    if (/^(loved it|we loved it|i loved it|loved)$/.test(t)) return { do: 'loved', hint: null };
    if (/^(fine|it was fine|okay|ok|it was ok|it was okay)$/.test(t)) return { do: 'fine', hint: null };
    if (/^(not us|not for us|not our thing)$/.test(t)) return { do: 'not_us', hint: null };
    return null;
  }
  if (/^(not this (week|time|month)|skip this (one|week))$/.test(t)) return { do: 'no', hint: null };
  const other = /^(?:another(?: idea| one)?|something else|different idea)\s*[,:;.!-]*\s*(.*)$/is.exec(s);
  if (other) return { do: 'other', hint: other[1].trim().slice(0, 120) || null };
  return YES.test(s) ? { do: 'in', hint: null } : null;
}
