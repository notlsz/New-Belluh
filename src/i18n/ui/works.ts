// What Bella does by herself (docs/belluh-agent.md): what shows while she works, what can be taken back, a day laid out, cards for the two
// of them to settle something, what she keeps doing, and the calendar she may read. `did` goes with d.app.did, for the list of what she did.
import type { UiTable } from '../ui';

const en = {
  steps: {
    back: 'Going back through your story', sky: 'Looking at the weather', read: 'Reading the page', know: 'Looking it up', free: 'Finding when you’re both free', places: 'Finding real places', ready: 'Getting it ready',
    set: 'Setting it', words: 'Finding the words', ask: 'Asking {name}', deal: 'Dealing the cards', day: 'Laying out the day', think: 'Thinking it through', study: 'Reading the studies', keep: 'Keeping that in mind', more: 'Working on it',
  },
  away: 'You can close this. I’ll tell you when it’s done.', undo: 'Undo', undone: 'Taken back', tooLate: 'That can’t be taken back any more.', you: 'You', both: 'The two of you', asked: 'You asked me for this', open: 'Open it',
  day: { ask: 'Ask {name}', sent: '{name} has it now', over: 'That day has already begun.' },
  // What somebody might say to her, sent with one tap (src/lib/ways.ts). {day} is a day of the weekend.
  ways: { eat: 'We can’t decide what to eat tonight', day: 'Plan our whole {day}', year: 'What were we doing a year ago?', back: 'Tell me a day of ours I’ve forgotten', free: 'When are we both free this week?', sunday: 'Ask me every Sunday what was good about us', apart: 'We’re not in the same place tonight' },
  settle: {
    start: 'Swipe', rule: 'Each of you swipes alone. The first one you both want is it.', goes: '{name} gets the same cards the moment you start.', ruleAll: 'Each of you swipes alone. The ones you both like come out at the end.', yes: 'Yes', no: 'No', left: '{n} left',
    waitT: 'Now it’s up to {name}', wait: 'The moment you both want the same thing, you’ll both know. What you turned down stays with you.', both: 'You both want', these: 'You both like these', none: 'Nothing you both wanted', noneLine: 'It happens. New cards?',
    again: 'Deal again', go: 'Make it happen', done: 'Done', goAsk: 'We both want {what}. Make it happen.', againAsk: 'There was nothing we both wanted for “{q}”. Deal us different cards.',
    first: 'You first', hand: 'Now hand it to {name}', handLine: 'Your swipes are put away. No peeking.', ready: 'I’m ready', other: 'the other one', home: '{name} can’t decide without you', still: 'You two have something to settle', drop: 'Never mind',
  },
  doing: { every: { day: 'Every day', weekday: 'Every weekday', week: 'Every week', two_weeks: 'Every two weeks', month: 'Every month', year: 'Every year' }, iffy: 'only if it’s so', stop: 'Stop', next: 'Next: {when}' },
  cal: {
    title: 'Your calendar, for Bella', lead: 'So she knows when you’re both free', body: 'Bella reads when you’re taken, never what it is. {name} only ever sees that you’re taken.', label: 'Your calendar’s link (.ics)', link: 'Connect', busy: 'Reading it', on: 'Connected: {host}', off: 'Disconnect',
    address: 'Bella can’t open that link.', calendar: 'There’s no calendar behind that link. Look for the one that says iCal or ICS.', lost: 'Bella can’t read it any more. Paste a new link.', note: 'Whoever has that link can read the calendar, so give it to nobody else.',
    google: 'Google Calendar, on a computer: Settings, your calendar, “Secret address in iCal format”.', apple: 'Apple Calendar: share the calendar, turn on Public Calendar, copy the link.', outlook: 'Outlook on the web: Settings, Shared calendars, publish it, copy the ICS link.',
  },
  did: {
    look_back: 'Went back through your story', look_outside: 'Looked at the weather', read_link: 'Read a page', look_up: 'Looked something up', when_free: 'Looked for when you’re both free', take_time: 'Took time for', lay_out: 'Laid out a day', do_later: 'Set for later', stop_doing: 'Stopped',
    settle: 'Dealt cards to you two', in_app: 'Opened or changed Belluh', undo: 'Took back', did_errand: 'Did what you asked for', looked_quietly: 'Looked, and had nothing to say',
  },
};
const works: UiTable<typeof en> = {
  en,
  ja: {
    steps: {
      back: 'ふたりの日記をさかのぼっています', sky: '天気を見ています', read: 'ページを読んでいます', know: '調べています', free: 'ふたりとも空いている日を探しています', places: '本当にある場所を探しています', ready: '準備しています',
      set: '設定しています', words: 'ことばを探しています', ask: '{name}さんに聞いています', deal: 'カードを配っています', day: '一日を組み立てています', think: 'じっくり考えています', study: '研究を読んでいます', keep: '覚えています', more: '取りかかっています',
    },
    away: '閉じても大丈夫。終わったら知らせるね。', undo: '取り消す', undone: '取り消しました', tooLate: 'もう取り消せません。', you: 'あなた', both: 'ふたり', asked: '頼まれていたこと', open: '開く',
    day: { ask: '{name}さんに聞く', sent: '{name}さんに届きました', over: 'その日はもう始まっています。' },
    ways: { eat: '今夜、何を食べるか決まらない', day: '{day}を一日まるごと計画して', year: '1年前の今ごろ、何してた？', back: '忘れかけてた一日を、ひとつ思い出させて', free: '今週、ふたりとも空いてるのはいつ？', sunday: '毎週日曜に、その週によかったことを聞いて', apart: '今夜は、離れた場所にいる' },
    settle: {
      start: 'スワイプする', rule: 'それぞれ、ひとりでスワイプ。ふたりとも「いい」と思った最初のひとつに決まり。', goes: 'はじめると、{name}さんにも同じカードが届きます。', ruleAll: 'それぞれ、ひとりでスワイプ。ふたりとも気に入ったものが、最後にわかります。', yes: 'いい', no: 'ちがう', left: 'あと{n}枚',
      waitT: 'あとは{name}さん次第', wait: 'ふたりの気持ちが重なった瞬間に、ふたりとも知らせます。断ったものは、あなただけの秘密です。', both: 'ふたりとも', these: 'ふたりとも気に入ったもの', none: '重なったものはありませんでした', noneLine: 'よくあること。新しいカードにする?',
      again: 'もう一度配る', go: '実現して', done: 'おわり', goAsk: 'ふたりとも{what}がいい。実現して。', againAsk: '「{q}」で、ふたりとも「いい」と思うものがなかった。別のカードを配って。',
      first: 'まずはあなたから', hand: '次は{name}さんに渡して', handLine: 'あなたのスワイプはしまいました。のぞき見なし。', ready: '準備できた', other: 'もうひとり', home: '{name}さんだけでは決められません', still: 'ふたりで決めることがあります', drop: 'やめておく',
    },
    doing: { every: { day: '毎日', weekday: '平日は毎日', week: '毎週', two_weeks: '2週間ごと', month: '毎月', year: '毎年' }, iffy: 'そうなったときだけ', stop: 'やめる', next: '次は{when}' },
    cal: {
      title: 'Bellaに見せるカレンダー', lead: 'ふたりとも空いている日がわかるように', body: 'Bellaが読むのは、予定があるかどうかだけ。中身は読みません。{name}さんにも「予定あり」としか見えません。', label: 'カレンダーのリンク(.ics)', link: 'つなぐ', busy: '読み込んでいます', on: '接続中: {host}', off: '接続を外す',
      address: 'Bellaが開けないリンクです。', calendar: 'そのリンクの先にカレンダーがありません。iCalかICSと書かれたリンクを探してください。', lost: '読めなくなりました。新しいリンクを貼ってください。', note: 'このリンクを知っている人はカレンダーを読めます。ほかの人には渡さないでください。',
      google: 'Googleカレンダー(パソコン): 設定、自分のカレンダー、「iCal形式の非公開URL」。', apple: 'Appleカレンダー: カレンダーを共有し、「公開カレンダー」をオンにしてリンクをコピー。', outlook: 'Outlook(ウェブ): 設定、共有の予定表、予定表を公開して、ICSのリンクをコピー。',
    },
    did: {
      look_back: '日記をさかのぼりました', look_outside: '天気を見ました', read_link: 'ページを読みました', look_up: '調べました', when_free: '空いている日を探しました', take_time: 'じっくり取り組みました', lay_out: '一日を組み立てました', do_later: 'あとでやることにしました', stop_doing: 'やめました',
      settle: 'ふたりにカードを配りました', in_app: 'Belluhを開く・変える', undo: '取り消しました', did_errand: '頼まれたことをしました', looked_quietly: '確かめて、何も言いませんでした',
    },
  },
  ko: {
    steps: {
      back: '두 사람의 일기를 거슬러 가는 중', sky: '날씨 보는 중', read: '페이지 읽는 중', know: '찾아보는 중', free: '둘 다 비는 날 찾는 중', places: '진짜 있는 곳 찾는 중', ready: '준비하는 중',
      set: '맞춰 두는 중', words: '말을 고르는 중', ask: '{name} 님에게 묻는 중', deal: '카드 나눠 주는 중', day: '하루를 짜는 중', think: '차근차근 생각하는 중', study: '연구 읽는 중', keep: '기억해 두는 중', more: '하고 있어요',
    },
    away: '닫아도 돼요. 다 되면 알려 줄게요.', undo: '되돌리기', undone: '되돌렸어요', tooLate: '이제는 되돌릴 수 없어요.', you: '나', both: '두 사람', asked: '부탁했던 일', open: '열기',
    day: { ask: '{name} 님에게 묻기', sent: '{name} 님에게 갔어요', over: '그날은 이미 시작됐어요.' },
    ways: { eat: '오늘 저녁 뭐 먹을지 못 정하겠어', day: '{day} 하루를 통째로 계획해 줘', year: '1년 전 이맘때 우리 뭐 했지?', back: '우리가 잊고 있던 하루를 하나 꺼내 줘', free: '이번 주에 우리 둘 다 언제 시간 돼?', sunday: '일요일마다 그 주에 좋았던 일을 물어봐 줘', apart: '오늘 밤은 서로 다른 곳에 있어' },
    settle: {
      start: '넘겨 보기', rule: '각자 혼자 넘겨요. 둘 다 원하는 첫 번째 걸로 정해져요.', goes: '시작하는 순간 {name}님에게도 같은 카드가 가요.', ruleAll: '각자 혼자 넘겨요. 둘 다 마음에 든 건 끝에 알려 줘요.', yes: '좋아', no: '아니', left: '{n}장 남음',
      waitT: '이제 {name} 님 차례예요', wait: '둘의 마음이 겹치는 순간, 둘 다 바로 알게 돼요. 내가 거절한 건 나만 알아요.', both: '둘 다 원해요', these: '둘 다 마음에 든 것', none: '겹친 게 없었어요', noneLine: '그럴 수 있죠. 새 카드로 할까요?',
      again: '다시 나눠 줘', go: '이걸로 해 줘', done: '끝', goAsk: '우리 둘 다 {what} 원해. 이걸로 해 줘.', againAsk: '“{q}”에서 둘 다 원하는 게 없었어. 다른 카드로 다시 나눠 줘.',
      first: '먼저 하세요', hand: '이제 {name} 님에게 건네요', handLine: '방금 넘긴 건 치워 뒀어요. 훔쳐보기 없기.', ready: '준비됐어요', other: '상대방', home: '{name} 님 혼자선 못 정해요', still: '둘이 정할 게 있어요', drop: '그만두기',
    },
    doing: { every: { day: '매일', weekday: '평일마다', week: '매주', two_weeks: '2주마다', month: '매달', year: '매년' }, iffy: '그럴 때만', stop: '그만', next: '다음: {when}' },
    cal: {
      title: '벨라가 볼 캘린더', lead: '둘 다 비는 날을 알 수 있게', body: '벨라는 일정이 있는지만 읽고, 무슨 일정인지는 읽지 않아요. {name} 님에게도 일정이 있다는 것만 보여요.', label: '캘린더 링크(.ics)', link: '연결하기', busy: '읽는 중', on: '연결됨: {host}', off: '연결 끊기',
      address: '벨라가 열 수 없는 링크예요.', calendar: '그 링크에는 캘린더가 없어요. iCal이나 ICS라고 적힌 링크를 찾아 보세요.', lost: '이제 읽을 수가 없어요. 새 링크를 붙여 넣어 주세요.', note: '이 링크를 아는 사람은 캘린더를 읽을 수 있으니, 다른 사람에게는 주지 마세요.',
      google: 'Google 캘린더(컴퓨터): 설정, 내 캘린더, ‘iCal 형식의 비공개 주소’.', apple: 'Apple 캘린더: 캘린더를 공유하고 ‘공개 캘린더’를 켠 뒤 링크 복사.', outlook: 'Outlook 웹: 설정, 공유 일정, 일정 게시 후 ICS 링크 복사.',
    },
    did: {
      look_back: '일기를 거슬러 가 봤어요', look_outside: '날씨를 봤어요', read_link: '페이지를 읽었어요', look_up: '찾아봤어요', when_free: '둘 다 비는 날을 찾아봤어요', take_time: '시간을 들였어요', lay_out: '하루를 짰어요', do_later: '나중에 하기로 했어요', stop_doing: '그만뒀어요',
      settle: '둘에게 카드를 나눠 줬어요', in_app: 'Belluh를 열거나 바꿨어요', undo: '되돌렸어요', did_errand: '부탁한 일을 했어요', looked_quietly: '살펴보고, 할 말이 없었어요',
    },
  },
  zh: {
    steps: {
      back: '正在往回翻你们的日记', sky: '正在看天气', read: '正在读那个网页', know: '正在查', free: '正在找你俩都有空的时候', places: '正在找真实的地方', ready: '正在准备',
      set: '正在设好', words: '正在想怎么说', ask: '正在问{name}', deal: '正在发牌', day: '正在安排这一天', think: '正在好好想想', study: '正在读研究', keep: '记在心里了', more: '正在办',
    },
    away: '可以先关掉。办好了我告诉你。', undo: '撤回', undone: '已撤回', tooLate: '现在撤不回来了。', you: '你', both: '你们俩', asked: '你让我做的', open: '打开',
    day: { ask: '问问{name}', sent: '{name}已经收到了', over: '那天已经开始了。' },
    ways: { eat: '今晚吃什么，我们定不下来', day: '把我们的{day}整天安排好', year: '一年前的现在，我们在做什么？', back: '说一个我们快忘了的日子', free: '这周我们俩什么时候都有空？', sunday: '每个周日问我，这周我们哪里好', apart: '今晚我们不在一个地方' },
    settle: {
      start: '开始滑', rule: '各滑各的。第一个你俩都想要的，就是它。', goes: '你一开始滑，{name}也会收到同样的卡片。', ruleAll: '各滑各的。你俩都喜欢的，最后一起揭晓。', yes: '要', no: '不要', left: '还剩{n}张',
      waitT: '现在就看{name}了', wait: '你俩想到一块儿的那一刻，两个人都会知道。你划掉了什么，只有你自己知道。', both: '你俩都想要', these: '你俩都喜欢这些', none: '没有想到一块儿的', noneLine: '常有的事。换一轮牌？',
      again: '再发一轮', go: '就这么办', done: '好了', goAsk: '我们俩都想要{what}。就这么办吧。', againAsk: '“{q}”没有我们俩都想要的。换几张不一样的牌再发一轮。',
      first: '你先来', hand: '现在把手机给{name}', handLine: '你滑的已经收起来了。不许偷看。', ready: '准备好了', other: '另一个人', home: '{name}一个人决定不了', still: '你俩还有件事没定', drop: '算了',
    },
    doing: { every: { day: '每天', weekday: '每个工作日', week: '每周', two_weeks: '每两周', month: '每月', year: '每年' }, iffy: '有这回事才说', stop: '停掉', next: '下一次：{when}' },
    cal: {
      title: '给 Bella 看的日历', lead: '这样她就知道你俩什么时候都有空', body: 'Bella 只看你什么时候有事，从不看是什么事。{name}也只会看到你有事。', label: '日历链接（.ics）', link: '连接', busy: '正在读取', on: '已连接：{host}', off: '断开',
      address: '这个链接 Bella 打不开。', calendar: '这个链接里没有日历。找写着 iCal 或 ICS 的那个。', lost: '现在读不到了。请粘贴新的链接。', note: '拿到这个链接的人都能看这份日历，别给其他人。',
      google: 'Google 日历（电脑上）：设置，你的日历，“iCal 格式的私密地址”。', apple: 'Apple 日历：共享日历，打开“公开日历”，拷贝链接。', outlook: 'Outlook 网页版：设置，共享日历，发布日历，复制 ICS 链接。',
    },
    did: {
      look_back: '往回翻了你们的日记', look_outside: '看了天气', read_link: '读了一个网页', look_up: '查了点东西', when_free: '找了你俩都有空的时候', take_time: '花时间办了', lay_out: '安排了一天', do_later: '定好以后做', stop_doing: '停掉了',
      settle: '给你俩发了牌', in_app: '打开或改了 Belluh', undo: '撤回了', did_errand: '做了你交代的事', looked_quietly: '看过了，没什么要说的',
    },
  },
  fr: {
    steps: {
      back: 'Je remonte dans votre histoire', sky: 'Je regarde le temps qu’il fera', read: 'Je lis la page', know: 'Je me renseigne', free: 'Je cherche quand vous êtes libres tous les deux', places: 'Je cherche de vrais endroits', ready: 'Je prépare tout',
      set: 'Je programme ça', words: 'Je cherche les mots', ask: 'Je demande à {name}', deal: 'Je distribue les cartes', day: 'Je compose la journée', think: 'J’y réfléchis pour de bon', study: 'Je lis les études', keep: 'Je le garde en tête', more: 'Je m’en occupe',
    },
    away: 'Tu peux fermer. Je te préviens quand c’est fait.', undo: 'Annuler', undone: 'C’est annulé', tooLate: 'On ne peut plus l’annuler.', you: 'Toi', both: 'Vous deux', asked: 'Tu me l’avais demandé', open: 'Ouvrir',
    day: { ask: 'Demander à {name}', sent: '{name} l’a reçu', over: 'Cette journée a déjà commencé.' },
    ways: { eat: 'On n’arrive pas à décider quoi manger ce soir', day: 'Organise toute notre journée de {day}', year: 'On faisait quoi, il y a un an ?', back: 'Raconte-moi un de nos jours que j’ai oublié', free: 'Quand est-ce qu’on peut tous les deux cette semaine ?', sunday: 'Demande-moi chaque dimanche ce qui était bien entre nous', apart: 'On n’est pas au même endroit ce soir' },
    settle: {
      start: 'Swiper', rule: 'Chacun swipe de son côté. La première carte qui vous plaît à tous les deux gagne.', goes: '{name} reçoit les mêmes cartes dès que tu commences.', ruleAll: 'Chacun swipe de son côté. Ce qui vous plaît à tous les deux sort à la fin.', yes: 'Oui', no: 'Non', left: 'Encore {n}',
      waitT: 'À {name} de jouer', wait: 'Dès que vous voulez la même chose, vous le savez tous les deux. Ce que tu as refusé reste entre toi et toi.', both: 'Vous voulez tous les deux', these: 'Ça vous plaît à tous les deux', none: 'Rien en commun', noneLine: 'Ça arrive. On change de cartes ?',
      again: 'Redistribuer', go: 'On y va', done: 'C’est bon', goAsk: 'On veut tous les deux : {what}. Occupe-t’en.', againAsk: 'Rien en commun pour « {q} ». Redistribue avec d’autres cartes.',
      first: 'Toi d’abord', hand: 'Maintenant, passe le téléphone à {name}', handLine: 'Tes choix sont rangés. On ne triche pas.', ready: 'C’est parti', other: 'l’autre', home: '{name} n’arrive pas à choisir sans toi', still: 'Vous avez quelque chose à trancher', drop: 'Laisser tomber',
    },
    doing: { every: { day: 'Tous les jours', weekday: 'En semaine, chaque jour', week: 'Chaque semaine', two_weeks: 'Toutes les deux semaines', month: 'Chaque mois', year: 'Chaque année' }, iffy: 'seulement si c’est le cas', stop: 'Arrêter', next: 'Prochaine fois : {when}' },
    cal: {
      title: 'Ton agenda, pour Bella', lead: 'Pour savoir quand vous êtes libres tous les deux', body: 'Bella lit quand tu es pris, jamais par quoi. {name} voit seulement que ce n’est pas libre.', label: 'Le lien de ton agenda (.ics)', link: 'Connecter', busy: 'Je le lis', on: 'Connecté : {host}', off: 'Déconnecter',
      address: 'Bella ne peut pas ouvrir ce lien.', calendar: 'Il n’y a pas d’agenda derrière ce lien. Cherche celui qui dit iCal ou ICS.', lost: 'Bella n’arrive plus à le lire. Colle un nouveau lien.', note: 'Toute personne qui a ce lien peut lire l’agenda : ne le donne à personne d’autre.',
      google: 'Google Agenda, sur ordinateur : Paramètres, ton agenda, « Adresse secrète au format iCal ».', apple: 'Calendrier Apple : partage le calendrier, active « Calendrier public », copie le lien.', outlook: 'Outlook sur le web : Paramètres, Calendriers partagés, publie-le, copie le lien ICS.',
    },
    did: {
      look_back: 'A remonté votre histoire', look_outside: 'A regardé la météo', read_link: 'A lu une page', look_up: 'S’est renseignée', when_free: 'A cherché quand vous êtes libres', take_time: 'A pris le temps pour', lay_out: 'A composé une journée', do_later: 'A prévu pour plus tard', stop_doing: 'A arrêté',
      settle: 'Vous a distribué des cartes', in_app: 'A ouvert ou changé Belluh', undo: 'A annulé', did_errand: 'A fait ce que tu avais demandé', looked_quietly: 'A vérifié, rien à signaler',
    },
  },
  it: {
    steps: {
      back: 'Torno indietro nella vostra storia', sky: 'Guardo che tempo fa', read: 'Leggo la pagina', know: 'Mi informo', free: 'Cerco quando siete liberi entrambi', places: 'Cerco posti veri', ready: 'Preparo tutto',
      set: 'Lo imposto', words: 'Cerco le parole', ask: 'Chiedo a {name}', deal: 'Do le carte', day: 'Metto insieme la giornata', think: 'Ci penso per bene', study: 'Leggo gli studi', keep: 'Me lo segno', more: 'Ci sto lavorando',
    },
    away: 'Puoi chiudere. Ti avviso quando ho finito.', undo: 'Annulla', undone: 'Annullato', tooLate: 'Ormai non si può più annullare.', you: 'Tu', both: 'Voi due', asked: 'Me l’avevi chiesto', open: 'Apri',
    day: { ask: 'Chiedi a {name}', sent: '{name} ce l’ha', over: 'Quel giorno è già cominciato.' },
    ways: { eat: 'Non sappiamo cosa mangiare stasera', day: 'Organizza tutta la nostra giornata di {day}', year: 'Cosa facevamo un anno fa?', back: 'Raccontami un nostro giorno che ho dimenticato', free: 'Quando possiamo vederci questa settimana?', sunday: 'Chiedimi ogni domenica cosa c’è stato di bello tra noi', apart: 'Stasera non siamo nello stesso posto' },
    settle: {
      start: 'Scorri le carte', rule: 'Ognuno scorre per conto suo. Vince la prima che volete entrambi.', goes: '{name} riceve le stesse carte appena inizi.', ruleAll: 'Ognuno scorre per conto suo. Quello che piace a entrambi esce alla fine.', yes: 'Sì', no: 'No', left: 'Ancora {n}',
      waitT: 'Ora tocca a {name}', wait: 'Appena volete la stessa cosa, lo sapete tutti e due. Quello che hai scartato resta tra te e te.', both: 'Volete entrambi', these: 'Piacciono a entrambi', none: 'Niente in comune', noneLine: 'Capita. Altre carte?',
      again: 'Ridai le carte', go: 'Pensaci tu', done: 'Fatto', goAsk: 'Vogliamo entrambi {what}. Pensaci tu.', againAsk: 'Per “{q}” non c’era niente che volessimo entrambi. Ridacci carte diverse.',
      first: 'Prima tu', hand: 'Ora passalo a {name}', handLine: 'Le tue scelte sono al sicuro. Non si sbircia.', ready: 'Si comincia', other: 'chi è con te', home: '{name} non sa decidere senza di te', still: 'Avete una cosa da decidere', drop: 'Lascia stare',
    },
    doing: { every: { day: 'Ogni giorno', weekday: 'Ogni giorno feriale', week: 'Ogni settimana', two_weeks: 'Ogni due settimane', month: 'Ogni mese', year: 'Ogni anno' }, iffy: 'solo se è così', stop: 'Ferma', next: 'La prossima: {when}' },
    cal: {
      title: 'Il tuo calendario, per Bella', lead: 'Così sa quando siete liberi entrambi', body: 'Bella legge quando hai impegni, mai quali. {name} vede solo che hai da fare.', label: 'Il link del tuo calendario (.ics)', link: 'Collega', busy: 'Lo leggo', on: 'Collegato: {host}', off: 'Scollega',
      address: 'Bella non riesce ad aprire questo link.', calendar: 'Dietro questo link non c’è un calendario. Cerca quello con scritto iCal o ICS.', lost: 'Bella non riesce più a leggerlo. Incolla un link nuovo.', note: 'Chi ha questo link può leggere il calendario: non darlo a nessun altro.',
      google: 'Google Calendar, dal computer: Impostazioni, il tuo calendario, “Indirizzo segreto in formato iCal”.', apple: 'Calendario Apple: condividi il calendario, attiva “Calendario pubblico”, copia il link.', outlook: 'Outlook sul web: Impostazioni, Calendari condivisi, pubblicalo, copia il link ICS.',
    },
    did: {
      look_back: 'È tornata indietro nella vostra storia', look_outside: 'Ha guardato il meteo', read_link: 'Ha letto una pagina', look_up: 'Si è informata', when_free: 'Ha cercato quando siete liberi', take_time: 'Si è presa tempo per', lay_out: 'Ha messo insieme una giornata', do_later: 'Messo in programma', stop_doing: 'Fermato',
      settle: 'Vi ha dato le carte', in_app: 'Ha aperto o cambiato Belluh', undo: 'Ha annullato', did_errand: 'Ha fatto quello che avevi chiesto', looked_quietly: 'Ha controllato, niente da dire',
    },
  },
  de: {
    steps: {
      back: 'Ich blättere in eurer Geschichte zurück', sky: 'Ich schaue nach dem Wetter', read: 'Ich lese die Seite', know: 'Ich schlage nach', free: 'Ich suche, wann ihr beide könnt', places: 'Ich suche echte Orte', ready: 'Ich bereite es vor',
      set: 'Ich stelle es ein', words: 'Ich suche die Worte', ask: 'Ich frage {name}', deal: 'Ich verteile die Karten', day: 'Ich plane den Tag', think: 'Ich denke gründlich nach', study: 'Ich lese die Studien', keep: 'Ich merke es mir', more: 'Ich bin dran',
    },
    away: 'Du kannst zumachen. Ich sag dir, wenn es fertig ist.', undo: 'Rückgängig', undone: 'Zurückgenommen', tooLate: 'Das lässt sich nicht mehr zurücknehmen.', you: 'Du', both: 'Ihr zwei', asked: 'Darum hast du mich gebeten', open: 'Öffnen',
    day: { ask: '{name} fragen', sent: '{name} hat es bekommen', over: 'Der Tag hat schon angefangen.' },
    ways: { eat: 'Wir wissen nicht, was wir heute Abend essen', day: 'Plan unseren ganzen {day}', year: 'Was haben wir vor einem Jahr gemacht?', back: 'Erzähl mir einen Tag von uns, den ich vergessen habe', free: 'Wann haben wir diese Woche beide Zeit?', sunday: 'Frag mich jeden Sonntag, was schön war mit uns', apart: 'Wir sind heute Abend nicht am selben Ort' },
    settle: {
      start: 'Wischen', rule: 'Jeder wischt für sich. Die erste Karte, die ihr beide wollt, gewinnt.', goes: '{name} bekommt dieselben Karten, sobald du anfängst.', ruleAll: 'Jeder wischt für sich. Was euch beiden gefällt, kommt am Ende raus.', yes: 'Ja', no: 'Nein', left: 'Noch {n}',
      waitT: 'Jetzt ist {name} dran', wait: 'Sobald ihr dasselbe wollt, wisst ihr es beide. Was du weggewischt hast, bleibt bei dir.', both: 'Ihr wollt beide', these: 'Das gefällt euch beiden', none: 'Nichts dabei für euch beide', noneLine: 'Kommt vor. Neue Karten?',
      again: 'Neu geben', go: 'Mach das klar', done: 'Fertig', goAsk: 'Wir wollen beide {what}. Mach das klar.', againAsk: 'Bei „{q}“ war nichts dabei, was wir beide wollen. Gib uns andere Karten.',
      first: 'Du zuerst', hand: 'Jetzt gib es {name}', handLine: 'Deine Karten sind weggeräumt. Nicht spicken.', ready: 'Los geht’s', other: 'die andere Person', home: '{name} kann sich ohne dich nicht entscheiden', still: 'Ihr zwei habt noch was zu klären', drop: 'Lass gut sein',
    },
    doing: { every: { day: 'Jeden Tag', weekday: 'Jeden Werktag', week: 'Jede Woche', two_weeks: 'Alle zwei Wochen', month: 'Jeden Monat', year: 'Jedes Jahr' }, iffy: 'nur wenn es so ist', stop: 'Beenden', next: 'Als Nächstes: {when}' },
    cal: {
      title: 'Dein Kalender, für Bella', lead: 'Damit sie weiß, wann ihr beide könnt', body: 'Bella liest, wann du etwas vorhast, nie was. {name} sieht nur, dass du nicht kannst.', label: 'Der Link zu deinem Kalender (.ics)', link: 'Verbinden', busy: 'Wird gelesen', on: 'Verbunden: {host}', off: 'Trennen',
      address: 'Diesen Link kann Bella nicht öffnen.', calendar: 'Hinter dem Link steckt kein Kalender. Such den, bei dem iCal oder ICS steht.', lost: 'Bella kann ihn nicht mehr lesen. Füg einen neuen Link ein.', note: 'Wer diesen Link hat, kann den Kalender lesen. Gib ihn sonst niemandem.',
      google: 'Google Kalender am Computer: Einstellungen, dein Kalender, „Privatadresse im iCal-Format“.', apple: 'Apple Kalender: Kalender teilen, „Öffentlicher Kalender“ einschalten, Link kopieren.', outlook: 'Outlook im Web: Einstellungen, Freigegebene Kalender, veröffentlichen, ICS-Link kopieren.',
    },
    did: {
      look_back: 'Hat in eurer Geschichte geblättert', look_outside: 'Hat nach dem Wetter geschaut', read_link: 'Hat eine Seite gelesen', look_up: 'Hat nachgeschlagen', when_free: 'Hat gesucht, wann ihr beide könnt', take_time: 'Hat sich Zeit genommen für', lay_out: 'Hat einen Tag geplant', do_later: 'Für später eingestellt', stop_doing: 'Beendet',
      settle: 'Hat euch Karten gegeben', in_app: 'Hat Belluh geöffnet oder geändert', undo: 'Hat zurückgenommen', did_errand: 'Hat erledigt, worum du gebeten hast', looked_quietly: 'Hat nachgesehen, nichts zu sagen',
    },
  },
  es: {
    steps: {
      back: 'Vuelvo atrás en vuestra historia', sky: 'Miro el tiempo', read: 'Leo la página', know: 'Lo busco', free: 'Busco cuándo podéis los dos', places: 'Busco sitios de verdad', ready: 'Lo dejo listo',
      set: 'Lo programo', words: 'Busco las palabras', ask: 'Pregunto a {name}', deal: 'Reparto las cartas', day: 'Monto el día', think: 'Lo pienso bien', study: 'Leo los estudios', keep: 'Me lo guardo', more: 'Estoy en ello',
    },
    away: 'Puedes cerrar. Te aviso cuando esté.', undo: 'Deshacer', undone: 'Deshecho', tooLate: 'Eso ya no se puede deshacer.', you: 'Tú', both: 'Vosotros dos', asked: 'Me lo pediste', open: 'Abrir',
    day: { ask: 'Preguntar a {name}', sent: '{name} ya lo tiene', over: 'Ese día ya ha empezado.' },
    ways: { eat: 'No sabemos qué cenar esta noche', day: 'Planea nuestro {day} entero', year: '¿Qué hacíamos hace un año?', back: 'Cuéntame un día nuestro que haya olvidado', free: '¿Cuándo podemos los dos esta semana?', sunday: 'Pregúntame cada domingo qué tuvo de bueno nuestra semana', apart: 'Esta noche no estamos en el mismo sitio' },
    settle: {
      start: 'Deslizar', rule: 'Cada cual desliza por su lado. Gana la primera en la que coincidáis.', goes: '{name} recibe las mismas cartas en cuanto empiezas.', ruleAll: 'Cada cual desliza por su lado. Al final sale en lo que coincidís.', yes: 'Sí', no: 'No', left: 'Quedan {n}',
      waitT: 'Ahora le toca a {name}', wait: 'En cuanto queráis lo mismo, lo sabréis a la vez. Lo que has descartado se queda contigo.', both: 'Coincidís en', these: 'Coincidís en estas', none: 'No habéis coincidido', noneLine: 'Pasa. ¿Cartas nuevas?',
      again: 'Repartir otra vez', go: 'Hazlo realidad', done: 'Listo', goAsk: 'Coincidimos: queremos {what}. Encárgate.', againAsk: 'No coincidimos en nada en «{q}». Repártenos otras cartas distintas.',
      first: 'Tú primero', hand: 'Ahora pásaselo a {name}', handLine: 'Lo tuyo está guardado. Sin espiar.', ready: 'Vamos', other: 'la otra persona', home: '{name} no se decide sin ti', still: 'Tenéis algo que decidir', drop: 'Déjalo',
    },
    doing: { every: { day: 'Cada día', weekday: 'De lunes a viernes', week: 'Cada semana', two_weeks: 'Cada dos semanas', month: 'Cada mes', year: 'Cada año' }, iffy: 'solo si es así', stop: 'Parar', next: 'La próxima: {when}' },
    cal: {
      title: 'Tu calendario, para Bella', lead: 'Para que sepa cuándo podéis los dos', body: 'Bella lee cuándo tienes algo, nunca qué es. {name} solo ve que no puedes.', label: 'El enlace de tu calendario (.ics)', link: 'Conectar', busy: 'Leyéndolo', on: 'Conectado: {host}', off: 'Desconectar',
      address: 'Bella no puede abrir ese enlace.', calendar: 'Detrás de ese enlace no hay un calendario. Busca el que pone iCal o ICS.', lost: 'Bella ya no puede leerlo. Pega un enlace nuevo.', note: 'Quien tenga ese enlace puede leer el calendario: no se lo des a nadie más.',
      google: 'Google Calendar, en el ordenador: Configuración, tu calendario, «Dirección secreta en formato iCal».', apple: 'Calendario de Apple: comparte el calendario, activa «Calendario público» y copia el enlace.', outlook: 'Outlook en la web: Configuración, Calendarios compartidos, publícalo y copia el enlace ICS.',
    },
    did: {
      look_back: 'Volvió atrás en vuestra historia', look_outside: 'Miró el tiempo', read_link: 'Leyó una página', look_up: 'Buscó algo', when_free: 'Buscó cuándo podéis los dos', take_time: 'Se tomó su tiempo con', lay_out: 'Montó un día', do_later: 'Programado para luego', stop_doing: 'Parado',
      settle: 'Os repartió cartas', in_app: 'Abrió o cambió Belluh', undo: 'Deshizo', did_errand: 'Hizo lo que pediste', looked_quietly: 'Miró y no había nada que decir',
    },
  },
  'es-MX': {
    steps: { back: 'Regreso en la historia de ustedes', sky: 'Reviso el clima', free: 'Busco cuándo pueden los dos', places: 'Busco lugares de verdad', day: 'Armo el día' } as any,
    both: 'Ustedes dos', day: { over: 'Ese día ya empezó.' } as any,
    ways: { eat: 'No sabemos qué cenar hoy', back: 'Cuéntame un día nuestro que se me haya olvidado', apart: 'Hoy en la noche no estamos en el mismo lugar' } as any,
    settle: {
      rule: 'Cada quien desliza por su lado. Gana la primera en la que coincidan.', goes: 'A {name} le llegan las mismas cartas en cuanto empiezas.', ruleAll: 'Cada quien desliza por su lado. Al final sale en lo que coinciden.', wait: 'En cuanto quieran lo mismo, lo van a saber al mismo tiempo. Lo que descartaste se queda contigo.', both: 'Coinciden en', these: 'Coinciden en estas', none: 'No coincidieron',
      goAsk: 'Coincidimos: queremos {what}. Encárgate.', againAsk: 'No coincidimos en nada en “{q}”. Repártenos otras cartas distintas.', still: 'Tienen algo que decidir',
    } as any,
    cal: { lead: 'Para que sepa cuándo pueden los dos', calendar: 'Detrás de ese enlace no hay un calendario. Busca el que dice iCal o ICS.', google: 'Google Calendar, en la computadora: Configuración, tu calendario, “Dirección secreta en formato iCal”.', apple: 'Calendario de Apple: comparte el calendario, activa “Calendario público” y copia el enlace.' } as any,
    did: { look_back: 'Regresó en la historia de ustedes', look_outside: 'Revisó el clima', when_free: 'Buscó cuándo pueden los dos', lay_out: 'Armó un día', settle: 'Les repartió cartas' } as any,
  },
  pt: {
    steps: {
      back: 'Voltando na história de vocês', sky: 'Vendo o tempo', read: 'Lendo a página', know: 'Pesquisando', free: 'Vendo quando vocês dois podem', places: 'Procurando lugares de verdade', ready: 'Deixando tudo pronto',
      set: 'Agendando', words: 'Procurando as palavras', ask: 'Perguntando pra {name}', deal: 'Dando as cartas', day: 'Montando o dia', think: 'Pensando com calma', study: 'Lendo os estudos', keep: 'Guardando isso', more: 'Trabalhando nisso',
    },
    away: 'Pode fechar. Eu aviso quando estiver pronto.', undo: 'Desfazer', undone: 'Desfeito', tooLate: 'Isso já não dá mais pra desfazer.', you: 'Você', both: 'Vocês dois', asked: 'Você me pediu', open: 'Abrir',
    day: { ask: 'Perguntar pra {name}', sent: '{name} já recebeu', over: 'Esse dia já começou.' },
    ways: { eat: 'A gente não decide o que jantar hoje', day: 'Planeja nosso {day} inteiro', year: 'O que a gente fazia um ano atrás?', back: 'Me conta um dia nosso que eu esqueci', free: 'Quando nós dois podemos esta semana?', sunday: 'Me pergunta todo domingo o que foi bom na nossa semana', apart: 'Hoje à noite não estamos no mesmo lugar' },
    settle: {
      start: 'Deslizar', rule: 'Cada um desliza por si. O primeiro match decide.', goes: '{name} recebe as mesmas cartas assim que você começa.', ruleAll: 'Cada um desliza por si. Os matches aparecem no final.', yes: 'Sim', no: 'Não', left: 'Faltam {n}',
      waitT: 'Agora é com {name}', wait: 'Na hora em que vocês quiserem a mesma coisa, os dois ficam sabendo. O que você recusou fica só com você.', both: 'Deu match', these: 'Vocês dois gostaram destes', none: 'Não deu match', noneLine: 'Acontece. Cartas novas?',
      again: 'Dar de novo', go: 'Faz acontecer', done: 'Pronto', goAsk: 'Deu match: a gente quer {what}. Faz acontecer.', againAsk: 'Não deu match em nada em “{q}”. Dá outras cartas, diferentes.',
      first: 'Você primeiro', hand: 'Agora passa pra {name}', handLine: 'As suas escolhas estão guardadas. Sem espiar.', ready: 'Vamos lá', other: 'a outra pessoa', home: '{name} não decide sem você', still: 'Vocês têm uma coisa pra decidir', drop: 'Deixa pra lá',
    },
    doing: { every: { day: 'Todo dia', weekday: 'De segunda a sexta', week: 'Toda semana', two_weeks: 'A cada duas semanas', month: 'Todo mês', year: 'Todo ano' }, iffy: 'só se for o caso', stop: 'Parar', next: 'Próxima: {when}' },
    cal: {
      title: 'Sua agenda, pra Bella', lead: 'Pra ela saber quando vocês dois podem', body: 'A Bella lê quando você tem compromisso, nunca qual é. {name} só vê que você não pode.', label: 'O link da sua agenda (.ics)', link: 'Conectar', busy: 'Lendo', on: 'Conectada: {host}', off: 'Desconectar',
      address: 'A Bella não consegue abrir esse link.', calendar: 'Não tem agenda nesse link. Procure o que diz iCal ou ICS.', lost: 'A Bella não consegue mais ler. Cole um link novo.', note: 'Quem tem esse link consegue ler a agenda: não passe pra mais ninguém.',
      google: 'Google Agenda, no computador: Configurações, sua agenda, “Endereço secreto no formato iCal”.', apple: 'Calendário da Apple: compartilhe o calendário, ative “Calendário Público” e copie o link.', outlook: 'Outlook na web: Configurações, Calendários compartilhados, publique e copie o link ICS.',
    },
    did: {
      look_back: 'Voltou na história de vocês', look_outside: 'Olhou o tempo', read_link: 'Leu uma página', look_up: 'Pesquisou', when_free: 'Viu quando vocês dois podem', take_time: 'Pensou com calma em', lay_out: 'Montou um dia', do_later: 'Deixou agendado', stop_doing: 'Parou',
      settle: 'Deu cartas pra vocês', in_app: 'Abriu ou mudou o Belluh', undo: 'Desfez', did_errand: 'Fez o que você pediu', looked_quietly: 'Olhou, e não tinha nada pra dizer',
    },
  },
  'pt-PT': {
    steps: {
      back: 'A recuar na vossa história', sky: 'A ver o tempo', read: 'A ler a página', know: 'A pesquisar', free: 'A ver quando podem os dois', places: 'À procura de sítios a sério', ready: 'A deixar tudo pronto',
      set: 'A programar', words: 'À procura das palavras', ask: 'A perguntar a {name}', deal: 'A dar as cartas', day: 'A montar o dia', think: 'A pensar com calma', study: 'A ler os estudos', keep: 'A guardar isso', more: 'A tratar disso',
    },
    away: 'Podes fechar. Aviso-te quando estiver pronto.', tooLate: 'Isso já não dá para desfazer.', you: 'Tu', both: 'Vocês os dois', asked: 'Tu pediste-me', day: { ask: 'Perguntar a {name}', sent: '{name} já recebeu', over: 'Esse dia já começou.' },
    ways: { eat: 'Não sabemos o que jantar hoje', day: 'Planeia o nosso {day} inteiro', year: 'O que fazíamos há um ano?', back: 'Conta-me um dia nosso de que me esqueci', free: 'Quando podemos os dois esta semana?', sunday: 'Pergunta-me todos os domingos o que foi bom na nossa semana', apart: 'Esta noite não estamos no mesmo sítio' },
    settle: {
      start: 'Deslizar', rule: 'Cada um desliza por si. Ganha a primeira que os dois quiserem.', goes: '{name} recebe as mesmas cartas assim que começas.', ruleAll: 'Cada um desliza por si. Aquilo de que ambos gostam aparece no fim.', yes: 'Sim', no: 'Não', left: 'Faltam {n}',
      waitT: 'Agora é a vez de {name}', wait: 'Assim que quiserem a mesma coisa, ficam os dois a saber. O que recusaste fica só contigo.', both: 'Os dois querem', these: 'Os dois gostam destes', none: 'Nada em comum', noneLine: 'Acontece. Cartas novas?',
      again: 'Dar outra vez', go: 'Trata disso', done: 'Pronto', goAsk: 'Os dois queremos {what}. Trata disso.', againAsk: 'Não houve nada em comum em “{q}”. Dá-nos outras cartas, diferentes.',
      first: 'Primeiro tu', hand: 'Agora passa a {name}', handLine: 'As tuas escolhas estão guardadas. Sem espreitar.', ready: 'Vamos', other: 'a outra pessoa', home: '{name} não decide sem ti', still: 'Têm uma coisa para decidir', drop: 'Deixa lá',
    },
    doing: { every: { day: 'Todos os dias', weekday: 'De segunda a sexta', week: 'Todas as semanas', two_weeks: 'De duas em duas semanas', month: 'Todos os meses', year: 'Todos os anos' }, iffy: 'só se for o caso', stop: 'Parar', next: 'Próxima: {when}' },
    cal: {
      title: 'A tua agenda, para a Bella', lead: 'Para ela saber quando podem os dois', body: 'A Bella lê quando tens compromissos, nunca quais. {name} só vê que não podes.', label: 'O link da tua agenda (.ics)', link: 'Ligar', busy: 'A ler', on: 'Ligada: {host}', off: 'Desligar',
      address: 'A Bella não consegue abrir esse link.', calendar: 'Não há nenhuma agenda nesse link. Procura o que diz iCal ou ICS.', lost: 'A Bella já não consegue ler. Cola um link novo.', note: 'Quem tiver esse link consegue ler a agenda: não o dês a mais ninguém.',
      google: 'Google Calendar, no computador: Definições, a tua agenda, “Endereço secreto no formato iCal”.', apple: 'Calendário da Apple: partilha o calendário, ativa “Calendário público” e copia o link.', outlook: 'Outlook na web: Definições, Calendários partilhados, publica e copia o link ICS.',
    },
    did: { look_back: 'Recuou na vossa história', look_outside: 'Viu o tempo', when_free: 'Viu quando podem os dois', do_later: 'Ficou programado', settle: 'Deu-vos cartas', in_app: 'Abriu ou mudou o Belluh', did_errand: 'Fez o que pediste', looked_quietly: 'Viu, e não havia nada a dizer' } as any,
  },
};
export default works;
