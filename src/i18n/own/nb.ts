// Don't say it, in Norwegian (docs/dont-say-it.md, "At home")
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Personvern', 'Vilkår'],
  consent: { title: 'Personvernvalgene dine', bannerText: 'Små filer holder deg innlogget. Sier du ja, husker de også innstillingene dine og viser oss hva som hjelper. Ingen reklame.', manageChoices: 'Administrer valg', rejectAll: 'Avvis alle', acceptAll: 'Godta alle' },
  word: {
    name: 'Ikke si det', docTitle: 'Det er ett ord du ikke får si i dag.', docLine: 'Har du sett det, er du med. Til midnatt.',
    dareTitle: 'Du holder aldri til midnatt.', dareLine: 'Det er ett ord du ikke får si. Åpner du, er du med.',
    cover: 'Det er ett ord du ikke får si i dag.', coverB: 'Har du sett det, er du med. Til midnatt.', show: 'Vis meg ordet',
    bets: '{name} vedder på at du ikke holder til midnatt.', betsB: 'Det er ett ord du ikke får si. Forsnakker du deg, skylder du {name} {cost}.',
    all: '{name} sier at ingen her holder til midnatt.', allB: 'Det er ett ord ingen får si. Den som forsnakker seg, skylder {cost}.', yourName: 'Navnet ditt', in: 'Jeg er med',
    soon: 'Det begynner {date}.', soonB: 'Plassen din er klar. Ordet kommer den dagen.',
    until: 'Til midnatt får du ikke si', bait: 'Agn', seen: 'Du har sett det. Du er med.', over: '{t} igjen',
    play: 'Spill med noen', mine: 'Jeg sa det', soFar: '{n} så langt i dag', world: 'Sagt {n} ganger i dag, i hele verden', post: 'Legg det ut', open: 'Du og {name}', openAll: 'Bordet deres',
    who: 'Hvem spiller du med?', one: 'Én person', many: 'Alle sammen', them: 'Navnet på den andre', price: 'Forsnakker du deg, koster det',
    costs2: [['💋', 'et kyss'], ['☕', 'en kaffe'], ['🍽️', 'oppvasken'], ['🧇', 'en vaffel']], costsN: [['🎤', 'en sang'], ['🪙', 'en tier'], ['💪', 'ti pushups'], ['🧹', 'ryddingen']],
    dare: 'Utfordre {name}', dareAll: 'Lag lenken', phone: 'Vi har én telefon', when: 'Hvilken kveld?', start: 'Start', add: 'Legg til et navn',
    text: 'Du holder aldri til midnatt uten å si ett bestemt ord. Forsnakker du deg, skylder du meg {cost}.', textAll: 'Det er ett ord ingen får si før midnatt. Åpner du, er du med.',
    copied: 'Kopiert. Send det til {name}.', copiedAll: 'Kopiert. Lim det inn i gruppa.', failed: 'Det gikk ikke. Prøv igjen.',
    said: '{name} sa det!', waits: '{name} har ikke åpnet det ennå.', again: 'Send på nytt', from: '{name} har sett det. Nå gjelder det.', notYet: '{name} har ikke sett dagens ord. Etter det gjelder det.',
    what: 'Hva sa {name}?', whatMe: 'Hva sa du?', word: 'Ord for ord', keep: 'Ta vare på det', skip: 'Hopp over', undo: 'Angre',
    caught: 'Tatt.', heard: '{name} hørte det, {time}.', fair: 'Greit, da', not: 'Det teller ikke', owes: '{name} skylder {other}', owe: 'Du skylder {name} {cost}.', oweAll: 'Du skylder {cost}.', none: 'Ingen har forsnakket seg ennå.', paid: 'Betalt? Trykk på ett.', today: 'I dag, ord for ord',
    bring: 'Ta med noen', big: 'Stor skjerm', scan: 'Skann og bli med', leave: 'Gå ut', end: 'Avslutt spillet', sure: 'Trykk en gang til hvis du er sikker', theirs: '{name} får ikke si:',
    free: 'Midnatt. Si det.', r0: '{name} sa det aldri.', r1: '{name} sa det én gang.', rN: '{name} sa det {n} ganger.', next: 'Neste ord', newYear: 'Godt nytt år!',
    keepT: 'Ta vare på alt dere sier.', keepB: 'Hver forsnakkelse, ord for ord, og et nytt ord hver dag.', keepGo: 'Start Belluh sammen',
    p0: 'Jeg får ikke si hva ordet er.', p0b: 'Da er du med, du også.', p1: 'Jeg sa {x} én gang.', pN: 'Jeg sa {x} {n} ganger.', t0: '{name} sa aldri {x}.', t1: '{name} sa {x} én gang.', tN: '{name} sa {x} {n} ganger.', posting: 'Et øyeblikk', saved: 'Lagret', head: 'Ikke si det, dag {n}',
    gone: 'Denne runden er over.', goneB: 'Det kommer et nytt ord hver dag.', now: 'Dagens ord', full: 'Alle plassene er tatt.', broken: 'Ingen forbindelse.', retry: 'Prøv igjen', close: 'Lukk', done: 'Ferdig',
    rulesT: 'Fire regler.', rules: ['Høyt eller i en melding, det teller.', 'Alle bøyninger teller også.', 'Å lure det ut av noen er ikke juks. Det er spillet.', 'Vil du ha et kyss? Bare si det.'],
    cardB: 'Og så ikke si det til {name}.', tell: 'Si fra til {name}', tellText: 'Dagens ord er ute. Se på det før du sier noe.', told: 'Kopiert. Send det til {name}.', run: '{n} dager på rad',
    linesT: 'Det som glapp ut av dere.', linesNone: 'Ingenting ennå. Noen må begynne.', dearest: 'Det dyreste ordet deres', lines: 'Alt dere har sagt', medium: 'Talte ord', settled: 'Betalt', itsMe: 'Jeg er {name}', tapWho: 'Trykk på den som sier det.',
    won: 'Du vant i går.', wonB: 'Forby ett av ordene til {name} i dag.', banPh: 'Det som alltid kommer', ban: 'Forby det', banned: 'Bare til deg, fra {name}.', vetoed: '{name} la ned veto.', veto: 'Veto', needed: 'Ikke det. Det trenger alle.',
  },
  front: {
    title: 'Ikke si det.', lead: 'Ett ord om dagen som ingen får si. Forsnakker du deg foran den du er glad i, skylder du et kyss. Til midnatt.', go: 'Vis meg ordet', says: ['«{x}.»', '«Nei, helt ærlig, {x}.»', '«Jeg sa jo {x}!»'],
    eve: 'På nyttårsaften får ingen si «år» før midnatt.', eveB: 'Hele festen skanner én kode. Den som forsnakker seg, synger. Klokka tolv roper alle det ut.', eveGo: 'Dekk bordet vårt',
    evePost: 'Legg det ut', eveDone: 'Lagret', eveU: 'Jeg får ikke si det før midnatt.', eveW: 'Ingen i hele verden får si det.', eveN: 'Neste: {place}',
    love: '14. februar får du ikke si «jeg elsker deg».', loveB: 'Vis det i stedet.', loveGo: 'Spill med noen',
  },
};
export default w;
