// Don't say it, in Malay (docs/dont-say-it.md, "At home"). Nobody bets here and a kiss isn't on the list: it's a teh tarik, a bubble tea, a massage.
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Privasi', 'Terma'],
  word: {
    name: 'Jangan sebut', docTitle: 'Ada satu perkataan yang tak boleh disebut hari ini.', docLine: 'Dah nampak, dah main. Sampai tengah malam.',
    dareTitle: 'Boleh tahan sampai tengah malam?', dareLine: 'Ada satu perkataan yang tak boleh disebut. Buka saja, terus main.',
    cover: 'Ada satu perkataan yang tak boleh disebut hari ini.', coverB: 'Dah nampak, dah main. Sampai tengah malam.', show: 'Tunjuk perkataan itu',
    bets: 'Kata {name}, awak takkan tahan sampai tengah malam.', betsB: 'Ada satu perkataan yang awak tak boleh sebut. Terlepas cakap? Awak hutang {name} {cost}.',
    all: 'Kata {name}, tak ada sesiapa di sini tahan sampai tengah malam.', allB: 'Ada satu perkataan yang sesiapa pun tak boleh sebut. Terlepas cakap? Hutang {cost}.', yourName: 'Nama awak', in: 'Saya main',
    soon: 'Bermula {date}.', soonB: 'Tempat awak dah ada. Perkataannya keluar hari itu.',
    until: 'Sampai tengah malam, jangan sebut', bait: 'Umpan', seen: 'Dah nampak. Dah main.', over: 'Lagi {t}',
    play: 'Main dengan seseorang', mine: 'Saya dah sebut', soFar: 'Hari ini dah {n}', world: 'Disebut {n} kali hari ini di seluruh dunia', post: 'Kongsi', open: 'Awak dan {name}', openAll: 'Meja anda semua',
    who: 'Nak main dengan siapa?', one: 'Seorang', many: 'Ramai-ramai', them: 'Namanya', price: 'Kalau terlepas cakap',
    costs2: [['🍵', 'teh tarik'], ['🧋', 'bubble tea'], ['💆', 'urut sepuluh minit'], ['🍽️', 'basuh pinggan']], costsN: [['🎤', 'sebuah lagu'], ['🍢', 'sepuluh cucuk satay'], ['💪', 'sepuluh tekan tubi'], ['🧹', 'kemas meja']],
    dare: 'Cabar {name}', dareAll: 'Buat pautan', phone: 'Kami guna satu telefon', when: 'Malam yang mana?', start: 'Mula', add: 'Tambah nama',
    text: 'Awak takkan tahan sampai tengah malam tanpa menyebut satu perkataan ini. Terlepas cakap, awak hutang saya {cost}.', textAll: 'Ada satu perkataan yang tak boleh disebut sampai tengah malam. Buka saja, terus main.',
    copied: 'Dah disalin. Hantar kepada {name}.', copiedAll: 'Dah disalin. Tampal dalam kumpulan.', failed: 'Tak berjaya. Cuba lagi.',
    said: '{name} dah sebut!', waits: '{name} belum buka.', again: 'Hantar lagi', from: '{name} dah nampak. Mulai sekarang dikira.', notYet: '{name} belum nampak perkataan hari ini. Lepas itu baru dikira.',
    what: 'Apa yang {name} cakap?', whatMe: 'Apa yang awak cakap?', word: 'Sebiji-sebiji', keep: 'Simpan', skip: 'Langkau', undo: 'Tarik balik',
    caught: 'Kantoi.', heard: '{name} dengar, {time}.', fair: 'Okey, kalah', not: 'Itu tak kira', owes: '{name} hutang {other}', owe: 'Awak hutang {name} {cost}.', oweAll: 'Awak hutang {cost}.', none: 'Belum ada yang terlepas cakap.', paid: 'Dah bayar? Ketik satu.', today: 'Hari ini, sebiji-sebiji',
    bring: 'Ajak seorang lagi', big: 'Skrin besar', scan: 'Imbas untuk main', leave: 'Keluar', end: 'Tamatkan permainan ini', sure: 'Ketik sekali lagi kalau pasti', theirs: '{name} tak boleh sebut:',
    free: 'Dah tengah malam. Sebutlah.', r0: '{name} langsung tak sebut.', r1: '{name} sebut sekali.', rN: '{name} sebut {n} kali.', next: 'Perkataan seterusnya', newYear: 'Selamat Tahun Baharu!',
    keepT: 'Simpan semua yang kamu berdua cakap.', keepB: 'Setiap kali terlepas cakap, sebiji-sebiji, dan perkataan baharu setiap hari.', keepGo: 'Mulakan Belluh kita',
    p0: 'Saya tak boleh beritahu perkataan itu.', p0b: 'Nanti awak pun kena main.', p1: 'Saya sebut {x} sekali.', pN: 'Saya sebut {x} {n} kali.', t0: '{name} langsung tak sebut {x}.', t1: '{name} sebut {x} sekali.', tN: '{name} sebut {x} {n} kali.', posting: 'Sekejap', saved: 'Dah disimpan', head: 'Jangan sebut, hari ke-{n}',
    gone: 'Permainan ini dah tamat.', goneB: 'Setiap hari ada perkataan baharu.', now: 'Perkataan hari ini', full: 'Semua tempat dah penuh.', broken: 'Tiada sambungan.', retry: 'Cuba lagi', close: 'Tutup', done: 'Siap',
    rulesT: 'Empat peraturan.', rules: ['Cakap atau taip, dua-dua dikira.', 'Semua bentuknya pun sama.', 'Memancing bukan menipu. Itulah permainannya.', 'Nak teh tarik? Cakap saja.'],
    cardB: 'Lepas itu, jangan sebut depan {name}.', tell: 'Beritahu {name}', tellText: 'Perkataan hari ini dah keluar. Tengok dulu sebelum cakap apa-apa.', told: 'Dah disalin. Hantar kepada {name}.', run: '{n} hari berturut-turut',
    linesT: 'Yang terlepas cakap antara kamu berdua.', linesNone: 'Belum ada. Kena ada yang mula dulu.', dearest: 'Perkataan paling mahal', lines: 'Semua yang kamu berdua cakap', medium: 'Kata lisan', settled: 'Dah bayar', itsMe: 'Saya {name}', tapWho: 'Ketik siapa yang sebut.',
    won: 'Semalam awak menang.', wonB: 'Larang satu perkataan kegemaran {name} untuk hari ini.', banPh: 'Yang selalu keluar dari mulutnya', ban: 'Larang', banned: 'Khas untuk awak, daripada {name}.', vetoed: '{name} guna veto.', veto: 'Veto', needed: 'Bukan yang itu. Semua orang perlukannya.',
  },
  front: {
    title: 'Jangan sebut.', lead: 'Setiap hari satu perkataan yang tak boleh disebut. Terlepas cakap depan orang tersayang? Hutang teh tarik. Sampai tengah malam.', go: 'Tunjuk perkataan itu', says: ['“{x}.”', '“Tak, betul, {x}.”', '“Saya cakap {x}!”'],
    eve: 'Malam tahun baharu, tak ada sesiapa boleh sebut “tahun” sampai tengah malam.', eveB: 'Satu majlis, satu kod. Terlepas cakap? Menyanyi. Pukul dua belas, semua jerit sama-sama.', eveGo: 'Sediakan meja kita',
    evePost: 'Kongsi', eveDone: 'Dah disimpan', eveU: 'Tengah malam nanti baru saya boleh sebut.', eveW: 'Tak ada sesiapa di dunia boleh sebut.', eveN: 'Seterusnya: {place}',
    love: 'Sehari tanpa perkataan “sayang”.', loveB: 'Tunjukkan saja.', loveGo: 'Main dengan seseorang',
  },
};
export default w;
