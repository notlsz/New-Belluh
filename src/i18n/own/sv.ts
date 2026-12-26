// Don't say it, in Swedish (docs/dont-say-it.md, "At home")
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Integritet', 'Villkor'],
  consent: { title: 'Dina integritetsval', bannerText: 'Små filer håller dig inloggad. Säger du ja minns de också dina inställningar och visar oss vad som hjälper. Ingen reklam.', manageChoices: 'Hantera val', rejectAll: 'Avvisa alla', acceptAll: 'Godkänn alla' },
  word: {
    name: 'Säg det inte', docTitle: 'Det finns ett ord du inte får säga i dag.', docLine: 'När du har sett det är du med. Till midnatt.',
    dareTitle: 'Du klarar dig aldrig till midnatt.', dareLine: 'Det finns ett ord du inte får säga. Öppna, så är du med.',
    cover: 'Det finns ett ord du inte får säga i dag.', coverB: 'När du har sett det är du med. Till midnatt.', show: 'Visa mig ordet',
    bets: '{name} slår vad om att du inte klarar dig till midnatt.', betsB: 'Det finns ett ord du inte får säga. Försäger du dig är du skyldig {name} {cost}.',
    all: '{name} säger att ingen här klarar sig till midnatt.', allB: 'Det finns ett ord som ingen får säga. Den som försäger sig är skyldig {cost}.', yourName: 'Ditt namn', in: 'Jag är med',
    soon: 'Det börjar {date}.', soonB: 'Din plats är klar. Ordet kommer den dagen.',
    until: 'Till midnatt får du inte säga', bait: 'Bete', seen: 'Du har sett det. Du är med.', over: '{t} kvar',
    play: 'Spela med någon', mine: 'Jag sa det', soFar: '{n} hittills i dag', world: 'Sagt {n} gånger i dag, i hela världen', post: 'Lägg upp', open: 'Du och {name}', openAll: 'Ert bord',
    who: 'Vem spelar du med?', one: 'En person', many: 'Allihop', them: 'Namnet på den andra', price: 'Den som försäger sig bjuder på',
    costs2: [['💋', 'en puss'], ['☕', 'en fika'], ['🍽️', 'disken'], ['🍬', 'lördagsgodis']], costsN: [['🎤', 'en sång'], ['🪙', 'en tia'], ['💪', 'tio armhävningar'], ['🧹', 'städningen']],
    dare: 'Utmana {name}', dareAll: 'Skapa länken', phone: 'Vi har en telefon', when: 'Vilken kväll?', start: 'Börja', add: 'Lägg till ett namn',
    text: 'Du klarar dig aldrig till midnatt utan att säga ett visst ord. Försäger du dig är du skyldig mig {cost}.', textAll: 'Det finns ett ord som ingen får säga före midnatt. Öppna, så är du med.',
    copied: 'Kopierat. Skicka det till {name}.', copiedAll: 'Kopierat. Klistra in det i gruppen.', failed: 'Det gick inte. Försök igen.',
    said: '{name} sa det!', waits: '{name} har inte öppnat än.', again: 'Skicka igen', from: '{name} har sett det. Nu räknas det.', notYet: '{name} har inte sett dagens ord. Sedan räknas det.',
    what: 'Vad sa {name}?', whatMe: 'Vad sa du?', word: 'Ord för ord', keep: 'Spara', skip: 'Hoppa över', undo: 'Ta tillbaka',
    caught: 'Fast!', heard: '{name} hörde det, {time}.', fair: 'Okej då', not: 'Det räknas inte', owes: '{name} är skyldig {other}', owe: 'Du är skyldig {name} {cost}.', oweAll: 'Du är skyldig {cost}.', none: 'Ingen har försagt sig än.', paid: 'Betalt? Tryck på en.', today: 'I dag, ord för ord',
    bring: 'Ta med någon', big: 'Stor skärm', scan: 'Skanna och var med', leave: 'Lämna', end: 'Avsluta spelet', sure: 'Tryck en gång till om du är säker', theirs: '{name} får inte säga:',
    free: 'Midnatt. Säg det.', r0: '{name} sa det aldrig.', r1: '{name} sa det en gång.', rN: '{name} sa det {n} gånger.', next: 'Nästa ord', newYear: 'Gott nytt år!',
    keepT: 'Spara allt ni säger.', keepB: 'Varje gång någon försäger sig, ord för ord, och ett nytt ord varje dag.', keepGo: 'Starta vårt Belluh',
    p0: 'Jag får inte berätta ordet.', p0b: 'Då är du också med.', p1: 'Jag sa {x} en gång.', pN: 'Jag sa {x} {n} gånger.', t0: '{name} sa aldrig {x}.', t1: '{name} sa {x} en gång.', tN: '{name} sa {x} {n} gånger.', posting: 'Ett ögonblick', saved: 'Sparat', head: 'Säg det inte, dag {n}',
    gone: 'Den här omgången är slut.', goneB: 'Det kommer ett nytt ord varje dag.', now: 'Dagens ord', full: 'Alla platser är tagna.', broken: 'Ingen anslutning.', retry: 'Försök igen', close: 'Stäng', done: 'Klart',
    rulesT: 'Fyra regler.', rules: ['Högt eller i ett sms, det räknas.', 'Alla böjningar räknas också.', 'Att lura fram ordet är inte fusk. Det är spelet.', 'Vill du ha en puss? Säg det bara.'],
    cardB: 'Och säg det sedan inte till {name}.', tell: 'Säg till {name}', tellText: 'Dagens ord är ute. Titta på det innan du säger något.', told: 'Kopierat. Skicka det till {name}.', run: '{n} dagar i rad',
    linesT: 'Allt ni har försagt er om.', linesNone: 'Inget än. Någon måste börja.', dearest: 'Ert dyraste ord', lines: 'Allt ni har sagt', medium: 'Talat ord', settled: 'Betalt', itsMe: 'Jag är {name}', tapWho: 'Tryck på den som säger det.',
    won: 'Du vann i går.', wonB: 'Förbjud ett ord som {name} alltid säger. Bara i dag.', banPh: 'Det där som alltid kommer', ban: 'Förbjud det', banned: 'Bara för dig, från {name}.', vetoed: '{name} lade in sitt veto.', veto: 'Veto', needed: 'Inte det. Det behöver alla.',
  },
  front: {
    title: 'Säg det inte.', lead: 'Ett ord om dagen som ingen får säga. Försäger du dig inför den du älskar är du skyldig en puss. Till midnatt.', go: 'Visa mig ordet', says: ['”{x}.”', '”Nej, på riktigt, {x}.”', '”Jag sa ju {x}!”'],
    eve: 'På nyårsafton får ingen säga ”år” före midnatt.', eveB: 'Hela festen skannar en kod. Den som försäger sig sjunger. Vid tolvslaget skriker alla ut det.', eveGo: 'Duka vårt bord',
    evePost: 'Lägg upp', eveDone: 'Sparat', eveU: 'Jag får inte säga det förrän vid midnatt.', eveW: 'Ingen i hela världen får säga det.', eveN: 'Näst på tur: {place}',
    love: 'Den 14 februari får du inte säga ”jag älskar dig”.', loveB: 'Visa det i stället.', loveGo: 'Spela med någon',
  },
};
export default w;
