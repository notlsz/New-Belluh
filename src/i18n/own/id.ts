// Don't say it, in Indonesian (docs/dont-say-it.md, "At home"). Nobody bets here and a kiss isn't on the list: it's a coffee, a boba, a massage.
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Privasi', 'Ketentuan'],
  word: {
    name: 'Jangan keceplosan', docTitle: 'Ada satu kata yang nggak boleh kamu ucapkan hari ini.', docLine: 'Begitu kamu lihat, kamu ikut main. Sampai tengah malam.',
    dareTitle: 'Yakin tahan sampai tengah malam?', dareLine: 'Ada satu kata yang nggak boleh diucapkan. Buka ini, kamu ikut main.',
    cover: 'Ada satu kata yang nggak boleh kamu ucapkan hari ini.', coverB: 'Begitu kamu lihat, kamu ikut main. Sampai tengah malam.', show: 'Lihat katanya',
    bets: '{name} yakin kamu nggak bakal tahan sampai tengah malam.', betsB: 'Ada satu kata yang nggak boleh kamu ucapkan. Keceplosan? Kamu utang {cost} ke {name}.',
    all: 'Kata {name}, nggak ada yang bakal tahan sampai tengah malam.', allB: 'Ada satu kata yang nggak boleh diucapkan siapa pun. Keceplosan? Utang {cost}.', yourName: 'Nama kamu', in: 'Aku ikut',
    soon: 'Mulai {date}.', soonB: 'Kursimu sudah aman. Katanya keluar hari itu.',
    until: 'Sampai tengah malam, jangan bilang', bait: 'Pancingan', seen: 'Sudah lihat. Berarti sudah ikut main.', over: 'Sisa {t}',
    play: 'Main sama seseorang', mine: 'Aku keceplosan', soFar: 'Hari ini sudah {n}', world: 'Hari ini terucap {n} kali di seluruh dunia', post: 'Bagikan', open: 'Kamu dan {name}', openAll: 'Meja kalian',
    who: 'Mau main sama siapa?', one: 'Satu orang', many: 'Rame-rame', them: 'Namanya', price: 'Kalau keceplosan',
    costs2: [['☕', 'es kopi susu'], ['🧋', 'es boba'], ['💆', 'pijat sepuluh menit'], ['🍽️', 'cuci piring']], costsN: [['🎤', 'satu lagu'], ['🧋', 'boba buat semua'], ['💪', 'sepuluh push-up'], ['🧹', 'beres-beres']],
    dare: 'Tantang {name}', dareAll: 'Buat tautannya', phone: 'Kami pakai satu HP', when: 'Malam apa?', start: 'Mulai', add: 'Tambah nama',
    text: 'Kamu nggak bakal tahan sampai tengah malam tanpa mengucapkan satu kata ini. Keceplosan, kamu utang {cost} ke aku.', textAll: 'Ada satu kata yang nggak boleh diucapkan sampai tengah malam. Buka ini, kamu ikut main.',
    copied: 'Tersalin. Kirim ke {name}.', copiedAll: 'Tersalin. Tempel di grup.', failed: 'Belum berhasil. Coba lagi.',
    said: '{name} keceplosan!', waits: '{name} belum membukanya.', again: 'Kirim lagi', from: '{name} sudah lihat. Mulai sekarang dihitung.', notYet: '{name} belum lihat kata hari ini. Baru dihitung setelah itu.',
    what: '{name} bilang apa?', whatMe: 'Kamu bilang apa?', word: 'Persis kata-katanya', keep: 'Simpan', skip: 'Lewati', undo: 'Batalkan',
    caught: 'Ketahuan.', heard: '{name} dengar, {time}.', fair: 'Iya deh', not: 'Itu nggak dihitung', owes: '{name} utang ke {other}', owe: 'Kamu utang {cost} ke {name}.', oweAll: 'Kamu utang {cost}.', none: 'Belum ada yang keceplosan.', paid: 'Sudah lunas? Ketuk satu.', today: 'Hari ini, persis kata-katanya',
    bring: 'Ajak satu orang lagi', big: 'Layar besar', scan: 'Pindai untuk ikut', leave: 'Keluar', end: 'Akhiri permainan ini', sure: 'Ketuk sekali lagi kalau yakin', theirs: '{name} nggak boleh bilang:',
    free: 'Sudah tengah malam. Bilang saja.', r0: '{name} nggak pernah keceplosan.', r1: '{name} keceplosan sekali.', rN: '{name} keceplosan {n} kali.', next: 'Kata berikutnya', newYear: 'Selamat Tahun Baru!',
    keepT: 'Simpan semua yang kalian ucapkan.', keepB: 'Setiap keceplosan, persis kata-katanya, dan kata baru setiap hari.', keepGo: 'Mulai Belluh kita',
    p0: 'Aku nggak boleh kasih tahu katanya.', p0b: 'Nanti kamu ikut main juga.', p1: 'Aku bilang {x} sekali.', pN: 'Aku bilang {x} {n} kali.', t0: '{name} nggak pernah bilang {x}.', t1: '{name} bilang {x} sekali.', tN: '{name} bilang {x} {n} kali.', posting: 'Sebentar', saved: 'Tersimpan', head: 'Jangan keceplosan, hari ke-{n}',
    gone: 'Permainan ini sudah selesai.', goneB: 'Setiap hari ada kata baru.', now: 'Kata hari ini', full: 'Semua kursi sudah terisi.', broken: 'Nggak ada koneksi.', retry: 'Coba lagi', close: 'Tutup', done: 'Selesai',
    rulesT: 'Empat aturan.', rules: ['Diucapkan atau lewat chat, tetap dihitung.', 'Semua bentuknya juga.', 'Memancing bukan curang. Justru itu permainannya.', 'Mau dibikinkan kopi? Tinggal bilang.'],
    cardB: 'Habis itu, jangan ucapkan di depan {name}.', tell: 'Kasih tahu {name}', tellText: 'Kata hari ini sudah keluar. Lihat dulu sebelum ngomong apa-apa.', told: 'Tersalin. Kirim ke {name}.', run: '{n} hari berturut-turut',
    linesT: 'Yang keceplosan dari kalian.', linesNone: 'Belum ada. Harus ada yang mulai duluan.', dearest: 'Kata kalian yang paling mahal', lines: 'Semua yang kalian ucapkan', medium: 'Kata lisan', settled: 'Lunas', itsMe: 'Aku {name}', tapWho: 'Ketuk siapa yang keceplosan.',
    won: 'Kemarin kamu menang.', wonB: 'Larang satu kata andalan {name} untuk hari ini.', banPh: 'Yang selalu keluar dari mulutnya', ban: 'Larang', banned: 'Khusus buat kamu, dari {name}.', vetoed: '{name} pakai veto.', veto: 'Veto', needed: 'Jangan yang itu. Semua orang butuh.',
  },
  front: {
    title: 'Jangan keceplosan.', lead: 'Setiap hari satu kata yang nggak boleh diucapkan. Keceplosan di depan orang tersayang? Kamu utang kopi. Sampai tengah malam.', go: 'Lihat katanya', says: ['“{x}.”', '“Nggak, beneran, {x}.”', '“Kubilang {x}!”'],
    eve: 'Di malam tahun baru, nggak ada yang boleh bilang “tahun” sampai tengah malam.', eveB: 'Semua yang datang memindai satu kode. Keceplosan? Nyanyi. Jam dua belas, semua teriak bareng.', eveGo: 'Siapkan meja kita',
    evePost: 'Bagikan', eveDone: 'Tersimpan', eveU: 'Baru boleh kuucapkan tengah malam nanti.', eveW: 'Nggak seorang pun di dunia boleh bilang.', eveN: 'Berikutnya: {place}',
    love: 'Satu hari tanpa kata “sayang”.', loveB: 'Tunjukkan saja.', loveGo: 'Main sama seseorang',
  },
};
export default w;
