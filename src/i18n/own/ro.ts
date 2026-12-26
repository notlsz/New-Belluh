// Don't say it, in Romanian (docs/dont-say-it.md, "At home"). A name never takes an ending, and nobody is he or she.
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Confidențialitate', 'Termeni'],
  consent: { title: 'Alegerile tale de confidențialitate', bannerText: 'Niște fișiere mici țin minte că ești tu. Cu acordul tău, rețin și setările și ne arată ce ajută. Fără reclame.', manageChoices: 'Vezi opțiunile', rejectAll: 'Refuz tot', acceptAll: 'Accept tot' },
  word: {
    name: 'Nu-l spune', docTitle: 'E un cuvânt pe care azi nu ai voie să-l spui.', docLine: 'Cum l-ai văzut, joci. Până la miezul nopții.',
    dareTitle: 'Pun pariu că nu reziști până la miezul nopții.', dareLine: 'E un singur cuvânt pe care nu ai voie să-l spui. Cum deschizi, joci.',
    cover: 'E un cuvânt pe care azi nu ai voie să-l spui.', coverB: 'Cum l-ai văzut, joci. Până la miezul nopții.', show: 'Arată-mi cuvântul',
    bets: '{name} pune pariu că nu reziști până la miezul nopții.', betsB: 'E un singur cuvânt pe care nu ai voie să-l spui. Ți-a scăpat? {name} primește {cost}.',
    all: '{name} zice că nimeni de aici nu rezistă până la miezul nopții.', allB: 'E un singur cuvânt pe care nimeni nu are voie să-l spună. Ți-a scăpat? Te costă {cost}.', yourName: 'Numele tău', in: 'Joc și eu',
    soon: 'Începe pe {date}.', soonB: 'Locul e al tău. Cuvântul apare în ziua aceea.',
    until: 'Până la miezul nopții, nu spune', bait: 'Momeală', seen: 'L-ai văzut. Deci joci.', over: 'Încă {t}',
    play: 'Joacă cu cineva', mine: 'Mi-a scăpat', soFar: 'Azi, deja {n}', world: 'Spus de {n} ori azi, în toată lumea', post: 'Postează', open: 'Tu și {name}', openAll: 'Masa voastră',
    who: 'Cu cine joci?', one: 'Cu o persoană', many: 'Cu toată lumea', them: 'Celălalt nume', price: 'Cui îi scapă, plătește',
    costs2: [['💋', 'un pupic'], ['☕', 'o cafea'], ['🍽️', 'spălatul vaselor'], ['💆', 'un masaj la spate']], costsN: [['🎤', 'un cântec'], ['🪙', 'cinci lei'], ['💪', 'zece flotări'], ['🧹', 'strânsul mesei']],
    dare: 'Provocare pentru {name}', dareAll: 'Fă linkul', phone: 'Avem un singur telefon', when: 'În ce seară?', start: 'Începe', add: 'Adaugă un nume',
    text: 'Pun pariu că nu reziști până la miezul nopții fără să spui un anumit cuvânt. Dacă îți scapă, îmi datorezi {cost}.', textAll: 'E un cuvânt pe care nimeni nu are voie să-l spună până la miezul nopții. Cum deschizi, joci.',
    copied: 'Copiat. Trimite, {name} așteaptă.', copiedAll: 'Copiat. Lipește în grup.', failed: 'N-a mers. Mai încearcă.',
    said: '{name} l-a spus!', waits: '{name} încă n-a deschis.', again: 'Trimite din nou', from: '{name} l-a văzut. De acum se pune.', notYet: '{name} încă n-a văzut cuvântul de azi. După aceea se pune.',
    what: 'Ce a spus {name}?', whatMe: 'Ce ai spus?', word: 'Cuvânt cu cuvânt', keep: 'Păstrează', skip: 'Sari peste', undo: 'Anulează',
    caught: 'Prins în flagrant.', heard: '{name} a auzit, {time}.', fair: 'Recunosc', not: 'Asta nu se pune', owes: '{name} → {other}', owe: '{name} primește {cost} de la tine.', oweAll: 'Te costă {cost}.', none: 'Încă nu i-a scăpat nimănui.', paid: 'Plătit? Atinge unul.', today: 'Azi, cuvânt cu cuvânt',
    bring: 'Mai adu pe cineva', big: 'Ecran mare', scan: 'Scanează și joacă', leave: 'Ieși', end: 'Încheie jocul', sure: 'Mai atinge o dată, ca să fie sigur', theirs: '{name} nu are voie să spună:',
    free: 'E miezul nopții. Spune-l.', r0: '{name} nu l-a spus deloc.', r1: '{name} l-a spus o dată.', rN: '{name} l-a spus de {n} ori.', next: 'Următorul cuvânt', newYear: 'La mulți ani!',
    keepT: 'Păstrați tot ce vă spuneți.', keepB: 'Fiecare scăpare, cuvânt cu cuvânt, și un cuvânt nou în fiecare zi.', keepGo: 'Începe Belluh-ul nostru',
    p0: 'Nu am voie să-ți zic cuvântul.', p0b: 'Ai juca și tu.', p1: 'Am spus {x} o dată.', pN: 'Am spus {x} de {n} ori.', t0: '{name} n-a spus {x} deloc.', t1: '{name} a spus {x} o dată.', tN: '{name} a spus {x} de {n} ori.', posting: 'O clipă', saved: 'Salvat', head: 'Nu-l spune, ziua {n}',
    gone: 'Jocul acesta s-a terminat.', goneB: 'În fiecare zi e un cuvânt nou.', now: 'Cuvântul de azi', full: 'Toate locurile sunt ocupate.', broken: 'Nu e conexiune.', retry: 'Mai încearcă', close: 'Închide', done: 'Gata',
    rulesT: 'Patru reguli.', rules: ['Cu voce tare sau în mesaj, se pune.', 'Și orice formă a lui.', 'Să provoci pe cineva să-l spună nu e trișat. Ăsta e jocul.', 'Vrei un pupic? Cere-l.'],
    cardB: 'Apoi nu-l spune când aude {name}.', tell: 'Anunță: {name}', tellText: 'A apărut cuvântul de azi. Uită-te înainte să zici ceva.', told: 'Copiat. Trimite, {name} așteaptă.', run: '{n} zile la rând',
    linesT: 'Ce v-a scăpat.', linesNone: 'Nimic încă. Cineva trebuie să înceapă.', dearest: 'Cel mai scump cuvânt al vostru', lines: 'Tot ce v-ați spus', medium: 'Cuvinte rostite', settled: 'Plătit', itsMe: 'Eu sunt {name}', tapWho: 'Cui i-a scăpat? Atinge numele.',
    won: 'Ieri ai câștigat.', wonB: 'Interzice pentru azi un cuvânt pe care {name} îl tot spune.', banPh: 'Ăla pe care îl auzi mereu', ban: 'Interzice-l', banned: 'Doar pentru tine, de la {name}.', vetoed: '{name} a zis veto.', veto: 'Veto', needed: 'Pe ăla nu. Toți avem nevoie de el.',
  },
  front: {
    title: 'Nu-l spune.', lead: 'În fiecare zi, un cuvânt pe care nimeni nu are voie să-l spună. Dacă îți scapă lângă persoana iubită, datorezi un pupic. Până la miezul nopții.', go: 'Arată-mi cuvântul', says: ['„{x}.”', '„Nu, pe bune, {x}.”', '„Am zis {x}!”'],
    eve: 'De Revelion, nimeni nu spune „ani” până la miezul nopții.', eveB: 'Toată petrecerea scanează un singur cod. Cui îi scapă, cântă. La douăsprezece, strigă toată lumea.', eveGo: 'Pune masa noastră',
    evePost: 'Postează', eveDone: 'Salvat', eveU: 'Am voie să-l spun abia la miezul nopții.', eveW: 'Nimeni pe lume nu are voie să-l spună.', eveN: 'Urmează: {place}',
    love: 'Pe 14 februarie nu ai voie să spui „te iubesc”.', loveB: 'Arată asta.', loveGo: 'Joacă cu cineva',
  },
};
export default w;
