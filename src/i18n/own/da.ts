// Don't say it, in Danish (docs/dont-say-it.md, "At home")
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Privatliv', 'Vilkår'],
  consent: { title: 'Dine privatlivsvalg', bannerText: 'Små filer holder dig logget ind. Siger du ja, husker de også dine indstillinger og viser os, hvad der hjælper. Ingen reklamer.', manageChoices: 'Administrer valg', rejectAll: 'Afvis alle', acceptAll: 'Accepter alle' },
  word: {
    name: 'Sig det ikke', docTitle: 'Der er et ord, du ikke må sige i dag.', docLine: 'Har du set det, er du med. Til midnat.',
    dareTitle: 'Du holder aldrig til midnat.', dareLine: 'Der er ét ord, du ikke må sige. Åbner du, er du med.',
    cover: 'Der er et ord, du ikke må sige i dag.', coverB: 'Har du set det, er du med. Til midnat.', show: 'Vis mig ordet',
    bets: '{name} vædder på, at du ikke holder til midnat.', betsB: 'Der er ét ord, du ikke må sige. Ryger det ud, skylder du {name} {cost}.',
    all: '{name} siger, at ingen her holder til midnat.', allB: 'Der er ét ord, ingen må sige. Ryger det ud, skylder man {cost}.', yourName: 'Dit navn', in: 'Jeg er med',
    soon: 'Det starter {date}.', soonB: 'Din plads er klar. Ordet kommer den dag.',
    until: 'Indtil midnat må du ikke sige', bait: 'Lokkemad', seen: 'Du har set det. Du er med.', over: '{t} endnu',
    play: 'Spil med nogen', mine: 'Jeg sagde det', soFar: '{n} indtil nu i dag', world: 'Sagt {n} gange i dag, i hele verden', post: 'Slå det op', open: 'Dig og {name}', openAll: 'Jeres bord',
    who: 'Hvem spiller du med?', one: 'Én person', many: 'Alle sammen', them: 'Den andens navn', price: 'Ryger det ud, koster det',
    costs2: [['💋', 'et kys'], ['☕', 'en kaffe'], ['🍽️', 'opvasken'], ['🥐', 'en snegl fra bageren']], costsN: [['🎤', 'en sang'], ['🪙', 'en tier'], ['💪', 'ti armbøjninger'], ['🧹', 'oprydningen']],
    dare: 'Udfordr {name}', dareAll: 'Lav linket', phone: 'Vi har én telefon', when: 'Hvilken aften?', start: 'Start', add: 'Tilføj et navn',
    text: 'Du holder aldrig til midnat uden at sige ét bestemt ord. Ryger det ud, skylder du mig {cost}.', textAll: 'Der er ét ord, ingen må sige før midnat. Åbner du, er du med.',
    copied: 'Kopieret. Send det til {name}.', copiedAll: 'Kopieret. Sæt det ind i gruppen.', failed: 'Det gik ikke. Prøv igen.',
    said: '{name} sagde det!', waits: '{name} har ikke åbnet det endnu.', again: 'Send igen', from: '{name} har set det. Fra nu af tæller det.', notYet: '{name} har ikke set dagens ord. Bagefter tæller det.',
    what: 'Hvad sagde {name}?', whatMe: 'Hvad sagde du?', word: 'Ord for ord', keep: 'Gem det', skip: 'Spring over', undo: 'Fortryd',
    caught: 'Taget på fersk gerning.', heard: '{name} hørte det, {time}.', fair: 'Fair nok', not: 'Det tæller ikke', owes: '{name} skylder {other}', owe: 'Du skylder {name} {cost}.', oweAll: 'Du skylder {cost}.', none: 'Ingen har sagt det endnu.', paid: 'Betalt? Tryk på et.', today: 'I dag, ord for ord',
    bring: 'Tag en med', big: 'Stor skærm', scan: 'Scan og vær med', leave: 'Forlad', end: 'Afslut spillet', sure: 'Tryk igen, hvis du er sikker', theirs: '{name} må ikke sige:',
    free: 'Midnat. Sig det.', r0: '{name} sagde det aldrig.', r1: '{name} sagde det én gang.', rN: '{name} sagde det {n} gange.', next: 'Næste ord', newYear: 'Godt nytår!',
    keepT: 'Gem alt det, I siger.', keepB: 'Hver gang det ryger ud, ord for ord, og et nyt ord hver dag.', keepGo: 'Start vores Belluh',
    p0: 'Jeg må ikke røbe ordet.', p0b: 'Så er du også med.', p1: 'Jeg sagde {x} én gang.', pN: 'Jeg sagde {x} {n} gange.', t0: '{name} sagde aldrig {x}.', t1: '{name} sagde {x} én gang.', tN: '{name} sagde {x} {n} gange.', posting: 'Et øjeblik', saved: 'Gemt', head: 'Sig det ikke, dag {n}',
    gone: 'Den her runde er slut.', goneB: 'Der kommer et nyt ord hver dag.', now: 'Dagens ord', full: 'Alle pladser er taget.', broken: 'Ingen forbindelse.', retry: 'Prøv igen', close: 'Luk', done: 'Færdig',
    rulesT: 'Fire regler.', rules: ['Højt eller i en besked, det tæller.', 'Alle bøjninger tæller også.', 'At lokke det ud af nogen er ikke snyd. Det er spillet.', 'Vil du have et kys? Så sig det.'],
    cardB: 'Og så ikke sige det til {name}.', tell: 'Sig det til {name}', tellText: 'Dagens ord er ude. Kig på det, før du siger noget.', told: 'Kopieret. Send det til {name}.', run: '{n} dage i træk',
    linesT: 'Alt det, der røg ud af jer.', linesNone: 'Intet endnu. Nogen skal begynde.', dearest: 'Jeres dyreste ord', lines: 'Alt det, I har sagt', medium: 'Talte ord', settled: 'Betalt', itsMe: 'Jeg er {name}', tapWho: 'Tryk på den, der siger det.',
    won: 'Du vandt i går.', wonB: 'Forbyd et af ordene, {name} altid bruger. Kun i dag.', banPh: 'Det, der altid kommer', ban: 'Forbyd det', banned: 'Kun til dig, fra {name}.', vetoed: '{name} nedlagde veto.', veto: 'Veto', needed: 'Ikke det. Det har alle brug for.',
  },
  front: {
    title: 'Sig det ikke.', lead: 'Ét ord om dagen, som ingen må sige. Ryger det ud foran den, du elsker, skylder du et kys. Til midnat.', go: 'Vis mig ordet', says: ['”{x}.”', '”Nej, helt ærligt, {x}.”', '”Jeg sagde jo {x}!”'],
    eve: 'Nytårsaften må ingen sige ”år” før midnat.', eveB: 'Hele festen scanner én kode. Ryger det ud, synger man. Klokken tolv råber alle det.', eveGo: 'Dæk vores bord',
    evePost: 'Slå det op', eveDone: 'Gemt', eveU: 'Jeg må først sige det ved midnat.', eveW: 'Ingen i hele verden må sige det.', eveN: 'Næste: {place}',
    love: 'Den 14. februar må du ikke sige ”jeg elsker dig”.', loveB: 'Vis det i stedet.', loveGo: 'Spil med nogen',
  },
};
export default w;
