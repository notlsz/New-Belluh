// In with one tap (docs/one-tap.md): the first cards before there's an account, the moment the one who was invited is let in, and
// keeping it (src/components/KeepIt.tsx). {terms} and {privacy} become links.
import type { UiTable } from '../ui';

const en = {
  you: 'And you?', agree: 'By starting, you agree to our {terms} and {privacy}.', two: '{name} and you.', twoNoName: 'The two of you.',
  title: 'Keep it for good.', body: 'Right now your Belluh opens only in this browser. Add Google or an email, and it opens on any phone.',
  send: 'Send me the link', sent: 'Open the link we sent to {email}, and it’s kept.', kept: 'Kept. It opens anywhere you log in.',
  taken: 'That email already has a Belluh. Use another one.', takenGoogle: 'That Google account already has a Belluh. Use another one, or an email.',
  busy: 'Too many emails right now. Use Google, or try again in an hour.', failed: 'That didn’t work. Try again in a moment.',
  pass: 'Choose a password', passWhy: 'For opening Belluh on another phone.', cta: 'Keep it', leave: 'Log out anyway', leaving: 'Once you log out, nobody can open this Belluh again. Keep it first?',
};
const t: UiTable<typeof en> = {
  en,
  ja: {
    you: 'あなたは？', agree: 'はじめると、{terms}と{privacy}に同意したことになります。', two: '{name}さんと、あなた。', twoNoName: 'ふたりで。',
    title: 'ずっと残しておく。', body: 'いまは、このブラウザでしか開けません。Googleかメールアドレスを追加すると、どのスマホでも開けるようになります。',
    send: 'リンクを送る', sent: '{email}に送ったリンクを開くと、ずっと残ります。', kept: '残しました。ログインすれば、どこでも開けます。',
    taken: 'このメールアドレスには、すでにBelluhがあります。別のものを使ってください。', takenGoogle: 'このGoogleアカウントには、すでにBelluhがあります。別のアカウントか、メールアドレスを使ってください。',
    busy: 'いまメールが混み合っています。Googleを使うか、1時間ほどあとでもう一度どうぞ。', failed: 'うまくいきませんでした。少し待って、もう一度どうぞ。',
    pass: 'パスワードを決める', passWhy: '別のスマホでBelluhを開くときに使います。', cta: '残しておく', leave: 'それでもログアウト', leaving: 'ログアウトすると、このBelluhはもう開けなくなります。先に残しておきますか？',
  },
  ko: {
    you: '내 이름은?', agree: '시작하면 {terms} 및 {privacy}에 동의하게 됩니다.', two: '{name}님과 함께.', twoNoName: '둘이 함께.',
    title: '오래 간직하세요.', body: '지금은 이 브라우저에서만 열려요. Google이나 이메일을 추가하면 어느 폰에서든 열 수 있어요.',
    send: '링크 보내기', sent: '{email}로 보낸 링크를 열면 간직돼요.', kept: '간직했어요. 로그인하면 어디서든 열려요.',
    taken: '이 이메일에는 이미 Belluh가 있어요. 다른 이메일을 써 주세요.', takenGoogle: '이 Google 계정에는 이미 Belluh가 있어요. 다른 계정이나 이메일을 써 주세요.',
    busy: '지금은 보낼 이메일이 너무 많아요. Google을 쓰거나 한 시간 뒤에 다시 해 주세요.', failed: '잘 안 됐어요. 잠시 뒤에 다시 해 주세요.',
    pass: '비밀번호 정하기', passWhy: '다른 폰에서 Belluh를 열 때 써요.', cta: '간직하기', leave: '그래도 로그아웃', leaving: '로그아웃하면 이 Belluh는 다시 열 수 없어요. 먼저 간직할까요?',
  },
  zh: {
    you: '你呢？', agree: '开始即表示你同意我们的{terms}和{privacy}。', two: '{name}和你。', twoNoName: '你们俩。',
    title: '一直留着它。', body: '现在，你们的 Belluh 只能在这个浏览器里打开。加上 Google 或邮箱，在哪部手机上都能打开。',
    send: '把链接发给我', sent: '打开我们发到 {email} 的链接，就留住了。', kept: '留住了。在哪里登录都能打开。',
    taken: '这个邮箱已经有一个 Belluh 了，换一个吧。', takenGoogle: '这个 Google 账号已经有一个 Belluh 了。换一个账号，或者用邮箱。',
    busy: '现在要发的邮件太多了。用 Google，或者一小时后再试。', failed: '没成功，过一会儿再试试。',
    pass: '设一个密码', passWhy: '在别的手机上打开 Belluh 时用。', cta: '留住它', leave: '还是要退出', leaving: '退出以后，谁也打不开这个 Belluh 了。要先留住它吗？',
  },
  fr: {
    you: 'Et toi ?', agree: 'En commençant, tu acceptes nos {terms} et notre {privacy}.', two: '{name} et toi.', twoNoName: 'Vous deux.',
    title: 'Garde-le pour de bon.', body: 'Pour l’instant, votre Belluh ne s’ouvre que dans ce navigateur. Ajoute Google ou un e-mail, et il s’ouvre sur n’importe quel téléphone.',
    send: 'M’envoyer le lien', sent: 'Ouvre le lien envoyé à {email}, et c’est gardé.', kept: 'C’est gardé. Il s’ouvre partout où tu te connectes.',
    taken: 'Cet e-mail a déjà un Belluh. Prends-en un autre.', takenGoogle: 'Ce compte Google a déjà un Belluh. Prends-en un autre, ou un e-mail.',
    busy: 'Trop d’e-mails en ce moment. Passe par Google, ou réessaie dans une heure.', failed: 'Ça n’a pas marché. Réessaie dans un instant.',
    pass: 'Choisis un mot de passe', passWhy: 'Pour ouvrir Belluh sur un autre téléphone.', cta: 'Le garder', leave: 'Me déconnecter quand même', leaving: 'Après la déconnexion, plus personne ne pourra ouvrir ce Belluh. On le garde d’abord ?',
  },
  it: {
    you: 'E tu?', agree: 'Iniziando accetti i nostri {terms} e la nostra {privacy}.', two: '{name} e tu.', twoNoName: 'Voi due.',
    title: 'Tienilo per sempre.', body: 'Per ora il vostro Belluh si apre solo in questo browser. Aggiungi Google o un’email, e si apre su qualsiasi telefono.',
    send: 'Mandami il link', sent: 'Apri il link che abbiamo mandato a {email}, e resta vostro.', kept: 'Fatto. Si apre ovunque accedi.',
    taken: 'Questa email ha già un Belluh. Usane un’altra.', takenGoogle: 'Questo account Google ha già un Belluh. Usane un altro, o un’email.',
    busy: 'Troppe email in questo momento. Usa Google, o riprova tra un’ora.', failed: 'Non ha funzionato. Riprova tra un attimo.',
    pass: 'Scegli una password', passWhy: 'Per aprire Belluh su un altro telefono.', cta: 'Tienilo', leave: 'Esci lo stesso', leaving: 'Se esci, nessuno potrà più aprire questo Belluh. Vuoi tenerlo prima?',
  },
  de: {
    you: 'Und du?', agree: 'Wenn du loslegst, akzeptierst du unsere {terms} und unsere {privacy}.', two: '{name} und du.', twoNoName: 'Ihr zwei.',
    title: 'Behalt es für immer.', body: 'Im Moment lässt sich euer Belluh nur in diesem Browser öffnen. Mit Google oder einer E-Mail öffnet es sich auf jedem Handy.',
    send: 'Schick mir den Link', sent: 'Öffne den Link, den wir an {email} geschickt haben, dann bleibt es.', kept: 'Es bleibt. Und es öffnet sich überall, wo du dich anmeldest.',
    taken: 'Zu dieser E-Mail gibt es schon ein Belluh. Nimm eine andere.', takenGoogle: 'Zu diesem Google-Konto gibt es schon ein Belluh. Nimm ein anderes oder eine E-Mail.',
    busy: 'Gerade gehen zu viele E-Mails raus. Nimm Google oder versuch es in einer Stunde noch einmal.', failed: 'Das hat nicht geklappt. Versuch es gleich noch einmal.',
    pass: 'Wähl ein Passwort', passWhy: 'Damit öffnest du Belluh auf einem anderen Handy.', cta: 'Behalten', leave: 'Trotzdem abmelden', leaving: 'Nach dem Abmelden kann niemand dieses Belluh wieder öffnen. Willst du es vorher behalten?',
  },
  es: {
    you: '¿Y tú?', agree: 'Al empezar, aceptas nuestras {terms} y nuestra {privacy}.', two: '{name} y tú.', twoNoName: 'Vosotros dos.',
    title: 'Guárdalo para siempre.', body: 'Ahora mismo vuestro Belluh solo se abre en este navegador. Añade Google o un correo, y se abre en cualquier móvil.',
    send: 'Envíame el enlace', sent: 'Abre el enlace que hemos enviado a {email}, y queda guardado.', kept: 'Guardado. Se abre donde entres.',
    taken: 'Ese correo ya tiene un Belluh. Usa otro.', takenGoogle: 'Esa cuenta de Google ya tiene un Belluh. Usa otra, o un correo.',
    busy: 'Demasiados correos ahora mismo. Usa Google, o prueba dentro de una hora.', failed: 'No ha funcionado. Prueba otra vez en un momento.',
    pass: 'Elige una contraseña', passWhy: 'Para abrir Belluh en otro móvil.', cta: 'Guardarlo', leave: 'Salir de todos modos', leaving: 'Si sales, nadie podrá volver a abrir este Belluh. ¿Lo guardas antes?',
  },
  'es-MX': {
    agree: 'Al empezar, aceptas nuestros {terms} y nuestro {privacy}.', twoNoName: 'Ustedes dos.',
    body: 'Por ahora, su Belluh solo se abre en este navegador. Agrega Google o un correo, y se abre en cualquier celular.',
    send: 'Mándame el enlace', sent: 'Abre el enlace que mandamos a {email}, y queda guardado.', failed: 'No funcionó. Intenta otra vez en un momento.',
    busy: 'Demasiados correos por ahora. Usa Google, o intenta en una hora.', passWhy: 'Para abrir Belluh en otro celular.',
  },
  pt: {
    you: 'E você?', agree: 'Ao começar, você concorda com os nossos {terms} e a nossa {privacy}.', two: '{name} e você.', twoNoName: 'Vocês dois.',
    title: 'Guarde pra sempre.', body: 'Por enquanto, o Belluh de vocês só abre neste navegador. Adicione o Google ou um e-mail, e ele abre em qualquer celular.',
    send: 'Manda o link', sent: 'Abra o link que mandamos para {email}, e está guardado.', kept: 'Guardado. Abre onde você entrar.',
    taken: 'Esse e-mail já tem um Belluh. Use outro.', takenGoogle: 'Essa conta do Google já tem um Belluh. Use outra, ou um e-mail.',
    busy: 'Muitos e-mails agora. Use o Google, ou tente de novo daqui a uma hora.', failed: 'Não deu certo. Tente de novo daqui a pouco.',
    pass: 'Escolha uma senha', passWhy: 'Pra abrir o Belluh em outro celular.', cta: 'Guardar', leave: 'Sair mesmo assim', leaving: 'Se você sair, ninguém mais abre este Belluh. Quer guardar antes?',
  },
  'pt-PT': {
    you: 'E tu?', agree: 'Ao começares, aceitas os nossos {terms} e a nossa {privacy}.', two: '{name} e tu.',
    title: 'Guarda para sempre.', body: 'Para já, o vosso Belluh só abre neste navegador. Junta o Google ou um e-mail, e abre em qualquer telemóvel.',
    send: 'Envia-me a ligação', sent: 'Abre a ligação que enviámos para {email}, e fica guardado.', kept: 'Guardado. Abre onde quer que entres.',
    taken: 'Esse e-mail já tem um Belluh. Usa outro.', takenGoogle: 'Essa conta Google já tem um Belluh. Usa outra, ou um e-mail.',
    busy: 'Demasiados e-mails neste momento. Usa o Google, ou tenta daqui a uma hora.', failed: 'Não resultou. Tenta outra vez daqui a pouco.',
    pass: 'Escolhe uma palavra-passe', passWhy: 'Para abrires o Belluh noutro telemóvel.', leave: 'Sair na mesma', leaving: 'Se saíres, ninguém volta a abrir este Belluh. Queres guardá-lo antes?',
  },
};
export default t;
