// Don't say it, in Polish (docs/dont-say-it.md, "At home"). A name never takes an ending, and nobody is he or she.
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Prywatność', 'Regulamin'],
  consent: { title: 'Twoje wybory dotyczące prywatności', bannerText: 'Małe pliki pamiętają, że to ty. Za twoją zgodą zapamiętają też ustawienia i pokażą nam, co pomaga. Bez reklam.', manageChoices: 'Zmień ustawienia', rejectAll: 'Odrzuć wszystkie', acceptAll: 'Akceptuj wszystkie' },
  word: {
    name: 'Kto powie, ten płaci', docTitle: 'Jest słowo, którego dziś nie wolno powiedzieć.', docLine: 'Widzisz je, więc grasz. Do północy.',
    dareTitle: 'Założę się, że nie wytrzymasz do północy.', dareLine: 'Jest jedno słowo, którego nie wolno powiedzieć. Otwierasz, więc grasz.',
    cover: 'Jest słowo, którego dziś nie wolno powiedzieć.', coverB: 'Widzisz je, więc grasz. Do północy.', show: 'Pokaż to słowo',
    bets: '{name} się zakłada: nie wytrzymasz do północy.', betsB: 'Jest jedno słowo, którego nie wolno powiedzieć. Wymsknie ci się? {name} dostaje {cost}.',
    all: '{name} mówi, że nikt tu nie wytrzyma do północy.', allB: 'Jest jedno słowo, którego nikomu nie wolno powiedzieć. Wymsknie się? Cena: {cost}.', yourName: 'Twoje imię', in: 'Wchodzę w to',
    soon: 'Start: {date}.', soonB: 'Twoje miejsce czeka. Słowo poznasz tego dnia.',
    until: 'Do północy nie mów', bait: 'Przynęta', seen: 'Już widzisz. Już grasz.', over: 'Jeszcze {t}',
    play: 'Zagraj z kimś', mine: 'Wymsknęło mi się', soFar: 'Dziś już {n}', world: 'Dziś na całym świecie padło {n} razy', post: 'Wrzuć to', open: 'Ty i {name}', openAll: 'Wasz stół',
    who: 'Z kim grasz?', one: 'Z jedną osobą', many: 'Ze wszystkimi', them: 'Imię tej osoby', price: 'Kto powie, płaci',
    costs2: [['💋', 'całusa'], ['☕', 'kawę'], ['🍽️', 'zmywanie'], ['🥟', 'pierogi']], costsN: [['🎤', 'piosenkę'], ['🪙', 'pięć złotych'], ['💪', 'dziesięć pompek'], ['🧹', 'sprzątanie']],
    dare: 'Rzuć wyzwanie: {name}', dareAll: 'Utwórz link', phone: 'Mamy jeden telefon', when: 'Którego wieczoru?', start: 'Start', add: 'Dodaj imię',
    text: 'Założę się, że do północy powiesz pewne słowo. Wtedy wisisz mi {cost}.', textAll: 'Jest jedno słowo, którego do północy nikomu nie wolno powiedzieć. Otwierasz, więc grasz.',
    copied: 'Skopiowane. Wyślij. Czeka {name}.', copiedAll: 'Skopiowane. Wklej na grupę.', failed: 'Nie wyszło. Spróbuj jeszcze raz.',
    said: '{name} to mówi!', waits: '{name} jeszcze tego nie widzi.', again: 'Wyślij jeszcze raz', from: '{name} już widzi. Od teraz się liczy.', notYet: '{name} nie zna jeszcze dzisiejszego słowa. Liczy się dopiero potem.',
    what: 'Co mówi {name}?', whatMe: 'Co ci się wymsknęło?', word: 'Słowo w słowo', keep: 'Zachowaj', skip: 'Pomiń', undo: 'Cofnij',
    caught: 'Wpadka!', heard: '{name} słyszy wszystko, {time}.', fair: 'Przyznaję się', not: 'To się nie liczy', owes: '{name} → {other}', owe: '{name} dostaje od ciebie {cost}.', oweAll: 'Cena: {cost}.', none: 'Jeszcze nikomu się nie wymsknęło.', paid: 'Zapłacone? Stuknij w jedno.', today: 'Dziś, słowo w słowo',
    bring: 'Zaproś kogoś', big: 'Duży ekran', scan: 'Zeskanuj i graj', leave: 'Wyjdź', end: 'Zakończ tę grę', sure: 'Stuknij jeszcze raz, żeby potwierdzić', theirs: '{name} nie może powiedzieć:',
    free: 'Północ. Mów.', r0: '{name}: ani razu.', r1: '{name}: jeden raz.', rN: '{name}: {n} razy.', next: 'Następne słowo', newYear: 'Szczęśliwego Nowego Roku!',
    keepT: 'Zachowajcie wszystko, co mówicie.', keepB: 'Każda wpadka, słowo w słowo, i codziennie nowe słowo.', keepGo: 'Załóż nasz Belluh',
    p0: 'Nie mogę ci zdradzić tego słowa.', p0b: 'Wtedy też już grasz.', p1: '{x}: wymsknęło mi się raz.', pN: '{x}: wymsknęło mi się {n} razy.', t0: '{name} i {x}: ani razu.', t1: '{name} i {x}: jeden raz.', tN: '{name} i {x}: {n} razy.', posting: 'Chwila', saved: 'Zapisane', head: 'Kto powie, ten płaci, dzień {n}',
    gone: 'Ta gra się skończyła.', goneB: 'Codziennie jest nowe słowo.', now: 'Dzisiejsze słowo', full: 'Wszystkie miejsca zajęte.', broken: 'Brak połączenia.', retry: 'Jeszcze raz', close: 'Zamknij', done: 'Gotowe',
    rulesT: 'Cztery zasady.', rules: ['Na głos czy w wiadomości, liczy się.', 'W każdej odmianie.', 'Naciąganie na to słowo to nie oszustwo. To cała gra.', 'Chcesz całusa? Po prostu to powiedz.'],
    cardB: 'A potem ani słowa. Słucha {name}.', tell: 'Daj znać: {name}', tellText: 'Jest już dzisiejsze słowo. Zobacz je, zanim cokolwiek powiesz.', told: 'Skopiowane. Wyślij. Czeka {name}.', run: '{n} dni z rzędu',
    linesT: 'Co wam się wymsknęło.', linesNone: 'Jeszcze nic. Ktoś musi zacząć.', dearest: 'Wasze najdroższe słowo', lines: 'Wszystko, co padło', medium: 'Słowo mówione', settled: 'Zapłacone', itsMe: 'To ja, {name}', tapWho: 'Stuknij w tego, komu się wymsknie.',
    won: 'Wczorajsza wygrana jest twoja.', wonB: 'Zakaż jednego słowa na dziś. Komu? {name}.', banPh: 'To, które ciągle wraca', ban: 'Zakaż', banned: 'Tylko dla ciebie. Od: {name}.', vetoed: '{name} zgłasza weto.', veto: 'Weto', needed: 'Tego nie. Każdy go potrzebuje.',
  },
  front: {
    title: 'Kto powie, ten płaci.', lead: 'Codziennie jedno słowo, którego nikomu nie wolno powiedzieć. Wymsknie ci się przy ukochanej osobie? Wisisz jej całusa. Do północy.', go: 'Pokaż to słowo', says: ['„{x}”.', '„Nie no, naprawdę, {x}”.', '„Mówię przecież: {x}!”'],
    eve: 'W sylwestra nikt do północy nie mówi „rok”.', eveB: 'Cała impreza skanuje jeden kod. Wymsknie się? Śpiewasz. O północy krzyczą wszyscy.', eveGo: 'Nakryj nasz stół',
    evePost: 'Wrzuć to', eveDone: 'Zapisane', eveU: 'Do północy nie wolno mi tego powiedzieć.', eveW: 'Nikt na świecie nie może tego powiedzieć.', eveN: 'Teraz kolej na: {place}',
    love: '14 lutego nie wolno powiedzieć „kocham cię”.', loveB: 'Pokaż to.', loveGo: 'Zagraj z kimś',
  },
};
export default w;
