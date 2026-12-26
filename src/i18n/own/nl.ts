// Don't say it, in Dutch (docs/dont-say-it.md, "At home")
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Privacy', 'Voorwaarden'],
  consent: { title: 'Jouw privacykeuzes', bannerText: 'Kleine bestanden houden je ingelogd. Als jij het goed vindt, onthouden ze ook je instellingen en laten ze ons zien wat helpt. Geen advertenties.', manageChoices: 'Keuzes beheren', rejectAll: 'Alles weigeren', acceptAll: 'Alles accepteren' },
  word: {
    name: 'Zeg het niet', docTitle: 'Er is een woord dat je vandaag niet mag zeggen.', docLine: 'Zodra je het gezien hebt, speel je mee. Tot middernacht.',
    dareTitle: 'Wedden dat je het niet volhoudt tot middernacht?', dareLine: 'Er is één woord dat je niet mag zeggen. Open dit, en je speelt mee.',
    cover: 'Er is een woord dat je vandaag niet mag zeggen.', coverB: 'Zodra je het gezien hebt, speel je mee. Tot middernacht.', show: 'Laat het woord zien',
    bets: '{name} wedt dat jij het niet volhoudt tot middernacht.', betsB: 'Er is één woord dat je niet mag zeggen. Ontglipt het je, dan krijgt {name} {cost}.',
    all: '{name} zegt dat niemand hier het volhoudt tot middernacht.', allB: 'Er is één woord dat niemand mag zeggen. Ontglipt het je, dan kost dat {cost}.', yourName: 'Je naam', in: 'Ik doe mee',
    soon: 'Het begint op {date}.', soonB: 'Je plek staat klaar. Het woord komt die dag.',
    until: 'Tot middernacht niet zeggen', bait: 'Lokaas', seen: 'Je hebt het gezien. Je speelt mee.', over: 'Nog {t}',
    play: 'Speel met iemand', mine: 'Ik zei het', soFar: 'Vandaag al {n} keer', world: 'Vandaag wereldwijd {n} keer gezegd', post: 'Post het', open: 'Jij en {name}', openAll: 'Jullie tafel',
    who: 'Met wie speel je?', one: 'Met één persoon', many: 'Met z’n allen', them: 'De ander', price: 'Eén keer kost',
    costs2: [['💋', 'een kus'], ['☕', 'een koffie'], ['🍽️', 'de afwas'], ['🥞', 'poffertjes']], costsN: [['🎤', 'een liedje'], ['🍻', 'het volgende rondje'], ['💪', 'tien keer opdrukken'], ['🧹', 'het opruimen']],
    dare: 'Daag {name} uit', dareAll: 'Maak de link', phone: 'We hebben één telefoon', when: 'Welke avond?', start: 'Begin', add: 'Nog een naam',
    text: 'Wedden dat je vóór middernacht één bepaald woord zegt? Dan krijg ik {cost}.', textAll: 'Er is één woord dat niemand mag zeggen tot middernacht. Open dit, en je speelt mee.',
    copied: 'Gekopieerd. Stuur het naar {name}.', copiedAll: 'Gekopieerd. Zet het in de groep.', failed: 'Dat lukte niet. Probeer het nog eens.',
    said: '{name} zei het!', waits: '{name} heeft het nog niet geopend.', again: 'Nog een keer sturen', from: '{name} heeft het gezien. Vanaf nu telt het.', notYet: '{name} heeft het woord van vandaag nog niet gezien. Daarna telt het.',
    what: 'Wat zei {name}?', whatMe: 'Wat zei je?', word: 'Woord voor woord', keep: 'Bewaren', skip: 'Overslaan', undo: 'Terugnemen',
    caught: 'Betrapt.', heard: '{name} hoorde het, {time}.', fair: 'Eerlijk is eerlijk', not: 'Dat telt niet', owes: '{name} aan {other}', owe: '{name} krijgt {cost} van je.', oweAll: 'Dat kost je {cost}.', none: 'Nog niemand heeft het gezegd.', paid: 'Betaald? Tik er een aan.', today: 'Vandaag, woord voor woord',
    bring: 'Haal er iemand bij', big: 'Groot scherm', scan: 'Scan en speel mee', leave: 'Stoppen', end: 'Dit spel afbreken', sure: 'Tik nog eens, dan is het klaar', theirs: 'Wat {name} niet mag zeggen:',
    free: 'Middernacht. Zeg het maar.', r0: '{name} zei het geen enkele keer.', r1: '{name} zei het één keer.', rN: '{name} zei het {n} keer.', next: 'Volgend woord', newYear: 'Gelukkig nieuwjaar!',
    keepT: 'Bewaar alles wat jullie zeggen.', keepB: 'Elke verspreking, woord voor woord, en elke dag een nieuw woord.', keepGo: 'Begin onze Belluh',
    p0: 'Ik mag je het woord niet vertellen.', p0b: 'Dan speel jij ook mee.', p1: 'Ik zei één keer {x}.', pN: 'Ik zei {n} keer {x}.', t0: '{name} zei geen enkele keer {x}.', t1: '{name} zei één keer {x}.', tN: '{name} zei {n} keer {x}.', posting: 'Momentje', saved: 'Opgeslagen', head: 'Zeg het niet, dag {n}',
    gone: 'Dit spel is voorbij.', goneB: 'Elke dag is er een nieuw woord.', now: 'Het woord van vandaag', full: 'Alle plekken zijn bezet.', broken: 'Geen verbinding.', retry: 'Opnieuw', close: 'Sluiten', done: 'Klaar',
    rulesT: 'Vier regels.', rules: ['Hardop of in een appje: het telt.', 'In elke vorm.', 'De ander het laten zeggen is niet vals spelen. Dat ís het spel.', 'Wil je een kus? Zeg het dan gewoon.'],
    cardB: 'En dan niet zeggen tegen {name}.', tell: 'Laat het {name} weten', tellText: 'Het woord van vandaag is er. Kijk even voor je iets zegt.', told: 'Gekopieerd. Stuur het naar {name}.', run: '{n} dagen op rij',
    linesT: 'Wat jullie ontglipte.', linesNone: 'Nog niets. Iemand moet beginnen.', dearest: 'Jullie duurste woord', lines: 'Alles wat jullie zeiden', medium: 'Gesproken woord', settled: 'Betaald', itsMe: 'Ik ben {name}', tapWho: 'Tik aan wie het zegt.',
    won: 'Gisteren won jij.', wonB: 'Verbied {name} één eigen woord, alleen vandaag.', banPh: 'Dat ene woord dat altijd komt', ban: 'Verbied het', banned: 'Alleen voor jou, van {name}.', vetoed: '{name} sprak een veto uit.', veto: 'Veto', needed: 'Dat niet. Dat heeft iedereen nodig.',
  },
  front: {
    title: 'Zeg het niet.', lead: 'Elke dag één woord dat niemand mag zeggen. Ontglipt het je bij je lief, dan kost dat een kus. Tot middernacht.', go: 'Laat het woord zien', says: ['‘{x}.’', '‘Nee, echt, {x}.’', '‘Ik zei toch: {x}!’'],
    eve: 'Op oudjaarsavond zegt niemand ‘jaar’ tot middernacht.', eveB: 'Het hele feest scant één code. Ontglipt het je, dan zing je. Om twaalf uur roept iedereen het.', eveGo: 'Zet onze tafel klaar',
    evePost: 'Post het', eveDone: 'Opgeslagen', eveU: 'Ik mag het pas om middernacht zeggen.', eveW: 'Niemand ter wereld mag het zeggen.', eveN: 'Eerstvolgende: {place}',
    love: 'Op 14 februari mag je geen ‘ik hou van je’ zeggen.', loveB: 'Laat het merken.', loveGo: 'Speel met iemand',
  },
};
export default w;
