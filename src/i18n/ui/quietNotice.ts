// The landing page's answer to "Love drifts.": a couple who have gone quiet, and what Bella does about it. It shows the
// real thing (supabase/functions/_shared/quiet.ts): two quiet weeks against their own usual, one light line to one of
// them, and the other simply gets asked out. {partner} is the sample couple's name where the reader lives.
import type { UiTable } from '../ui';

const en = {
  label: 'When it goes quiet',
  body: 'Nobody decides to drift. The small things just stop. Bella knows the rhythm of you two, and when it goes quiet, she tells one of you.',
  weeks: 'You two, week by week',
  quiet: 'It’s been quieter in here than usual for the two of you. No reason needed. Want me to find one small thing for you and {partner} this week?',
  planned: 'Thursday at 7, the noodle place you both keep writing about. I’ll ask {partner}.',
  left: 'Okay. I’ll leave it.',
  whisper: '{partner} never hears that it went quiet. They just get asked out.',
};
const quietNotice: UiTable<typeof en> = {
  en,
  ja: {
    label: '静かになったとき',
    body: '離れようと決める人はいません。小さなことが、いつのまにか止まるだけ。Bellaはふたりのリズムを知っているから、静かになったら、どちらかひとりにそっと伝えます。',
    weeks: 'ふたりの、この10週間',
    quiet: '最近、ふたりのやりとりがいつもより静かですね。理由はなくて大丈夫。今週、{partner}とできる小さなことをひとつ、探しましょうか？',
    planned: '木曜の19時、ふたりがよく書いているあのラーメン屋さん。{partner}を誘っておきますね。',
    left: 'わかりました。そっとしておきますね。',
    whisper: '静かだったことは、{partner}には伝えません。届くのは、お誘いだけ。',
  },
  ko: {
    label: '조용해졌을 때',
    body: '멀어지기로 마음먹는 사람은 없어요. 작은 일들이 어느새 멈출 뿐이죠. 벨라는 두 사람의 리듬을 알아서, 조용해지면 한 사람에게 살짝 알려 줘요.',
    weeks: '두 사람의 지난 10주',
    quiet: '요즘 두 사람이 평소보다 조용하네요. 이유는 없어도 괜찮아요. 이번 주에 {partner}과 함께할 작은 일 하나, 찾아볼까요?',
    planned: '목요일 7시, 두 사람이 자주 쓰던 그 라멘집이요. {partner}에게 물어볼게요.',
    left: '알겠어요. 그냥 둘게요.',
    whisper: '조용했다는 말은 {partner}에게 하지 않아요. 데이트 신청만 받을 거예요.',
  },
  zh: {
    label: '安静下来的时候',
    body: '没有人决定要疏远，只是小事一件件停了下来。Bella 熟悉你们俩的节奏，安静下来时，她会悄悄告诉其中一个人。',
    weeks: '你们俩，这十周',
    quiet: '最近你们俩比平时安静了些，不需要理由。这周要不要我帮你和{partner}找一件小事？',
    planned: '周四晚上 7 点，你们俩常写到的那家面馆。我去约{partner}。',
    left: '好，那我先不打扰。',
    whisper: '{partner}不会听说你们安静过，只会收到一个邀约。',
  },
  fr: {
    label: 'Quand c’est plus calme',
    body: 'Personne ne décide de s’éloigner. Les petites choses s’arrêtent, c’est tout. Bella connaît votre rythme à deux et, quand c’est plus calme, elle le dit à l’un de vous.',
    weeks: 'Vous deux, semaine après semaine',
    quiet: 'C’est plus calme que d’habitude entre vous deux. Pas besoin de raison. Tu veux que je trouve une petite chose à faire avec {partner} cette semaine ?',
    planned: 'Jeudi à 20 h, le resto de nouilles dont vous parlez tous les deux. Je demande à {partner}.',
    left: 'D’accord. Je n’insiste pas.',
    whisper: '{partner} n’en saura rien. Juste une invitation à sortir.',
  },
  it: {
    label: 'Quando cala il silenzio',
    body: 'Nessuno decide di allontanarsi. Le piccole cose, semplicemente, si fermano. Bella conosce il vostro ritmo e, quando cala il silenzio, lo dice a uno di voi.',
    weeks: 'Voi due, settimana per settimana',
    quiet: 'Tra voi due c’è più silenzio del solito. Non serve un motivo. Vuoi che trovi una piccola cosa da fare con {partner} questa settimana?',
    planned: 'Giovedì alle 20, quel posto di ramen di cui scrivete sempre. Lo chiedo a {partner}.',
    left: 'Va bene. Lascio stare.',
    whisper: '{partner} non saprà del silenzio. Riceverà solo un invito.',
  },
  de: {
    label: 'Wenn es still wird',
    body: 'Niemand beschließt, sich zu entfernen. Die kleinen Dinge hören einfach auf. Bella kennt euren Rhythmus, und wenn es still wird, sagt sie es einem von euch.',
    weeks: 'Ihr zwei, Woche für Woche',
    quiet: 'Zwischen euch ist es gerade stiller als sonst. Es braucht keinen Grund. Soll ich für diese Woche eine kleine Sache für dich und {partner} finden?',
    planned: 'Donnerstag um 19 Uhr, das Nudelrestaurant, von dem ihr beide schreibt. Ich frage {partner}.',
    left: 'Okay. Ich lass es.',
    whisper: '{partner} erfährt nichts von der Stille. Nur, dass es ein Date gibt.',
  },
  es: {
    label: 'Cuando llega el silencio',
    body: 'Nadie decide alejarse. Las pequeñas cosas, sin más, se paran. Bella conoce vuestro ritmo y, cuando llega el silencio, se lo dice a uno de los dos.',
    weeks: 'Vosotros dos, semana a semana',
    quiet: 'Últimamente hay más silencio de lo normal entre los dos. No hace falta un motivo. ¿Busco una pequeña cosa para hacer con {partner} esta semana?',
    planned: 'El jueves a las 21:00, el sitio de ramen del que escribís los dos. Se lo pregunto a {partner}.',
    left: 'Vale. Lo dejo estar.',
    whisper: '{partner} no sabrá que hubo silencio. Solo le llegará una invitación.',
  },
  pt: {
    label: 'Quando vem o silêncio',
    body: 'Ninguém decide se afastar. As pequenas coisas simplesmente param. A Bella conhece o ritmo de vocês dois e, quando vem o silêncio, conta para um de vocês.',
    weeks: 'Vocês dois, semana a semana',
    quiet: 'Vocês dois andam mais quietos que o normal por aqui. Não precisa de motivo. Quer que eu encontre uma pequena coisa para você e {partner} esta semana?',
    planned: 'Quinta às 20h, o lugar de ramen que vocês dois sempre citam. Vou chamar {partner}.',
    left: 'Tudo bem. Vou deixar quieto.',
    whisper: '{partner} não vai saber do silêncio. Só vai receber um convite.',
  },
  'es-MX': {
    body: 'Nadie decide alejarse. Las pequeñas cosas, nada más, se detienen. Bella conoce el ritmo de ustedes dos y, cuando llega el silencio, se lo dice a uno de los dos.',
    weeks: 'Ustedes dos, semana a semana',
    planned: 'El jueves a las 8 de la noche, el lugar de ramen del que escriben los dos. Le pregunto a {partner}.',
    left: 'Va. Ahí lo dejo.',
  },
  'pt-PT': {
    body: 'Ninguém decide afastar-se. As pequenas coisas simplesmente param. A Bella conhece o vosso ritmo e, quando vem o silêncio, diz a um de vocês.',
    weeks: 'Vocês os dois, semana a semana',
    quiet: 'Andam os dois mais calados do que o normal por aqui. Não é preciso motivo. Queres que encontre uma pequena coisa para ti e {partner} esta semana?',
    planned: 'Quinta às 20h, o sítio de ramen de que falam os dois. Vou convidar {partner}.',
    left: 'Está bem. Deixo estar.',
  },
};
export default quietNotice;
