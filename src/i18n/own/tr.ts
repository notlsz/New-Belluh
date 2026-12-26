// Don't say it, in Turkish (docs/dont-say-it.md, "At home"). A name never takes an ending here: which one it would be depends on its vowels.
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Gizlilik', 'Koşullar'],
  word: {
    name: 'Söyleyen yanar', docTitle: 'Bugün söyleyemeyeceğin bir kelime var.', docLine: 'Gördüğün an oyundasın. Gece yarısına kadar.',
    dareTitle: 'Gece yarısına kadar dayanamazsın.', dareLine: 'Söyleyemeyeceğin tek bir kelime var. Açarsan oyundasın.',
    cover: 'Bugün söyleyemeyeceğin bir kelime var.', coverB: 'Gördüğün an oyundasın. Gece yarısına kadar.', show: 'Kelimeyi göster',
    bets: '{name} diyor ki: Gece yarısına kadar dayanamazsın.', betsB: 'Söyleyemeyeceğin tek bir kelime var. Ağzından kaçarsa {name} için borcun: {cost}.',
    all: '{name} diyor ki: Burada kimse gece yarısına kadar dayanamaz.', allB: 'Kimsenin söyleyemeyeceği tek bir kelime var. Ağzından kaçarsa borcun: {cost}.', yourName: 'Adın', in: 'Varım',
    soon: 'Başlangıç: {date}.', soonB: 'Yerin hazır. Kelime o gün çıkıyor.',
    until: 'Gece yarısına kadar söyleme', bait: 'Yem', seen: 'Gördün. Artık oyundasın.', over: 'Kalan: {t}',
    play: 'Biriyle oyna', mine: 'Söyledim', soFar: 'Bugün şimdiden {n}', world: 'Bugün dünyada {n} kez söylendi', post: 'Paylaş', open: 'Sen ve {name}', openAll: 'Masanız',
    who: 'Kiminle oynuyorsun?', one: 'Bir kişiyle', many: 'Hep beraber', them: 'Onun adı', price: 'Söyleyenin borcu',
    costs2: [['💋', 'bir öpücük'], ['☕', 'bir çay'], ['🍽️', 'bulaşıklar'], ['🍨', 'bir dondurma']], costsN: [['🎤', 'bir şarkı'], ['☕', 'herkese çay'], ['💪', 'on şınav'], ['🧹', 'ortalığı toplamak']],
    dare: 'Meydan oku: {name}', dareAll: 'Bağlantıyı oluştur', phone: 'Tek telefonla oynuyoruz', when: 'Hangi gece?', start: 'Başla', add: 'İsim ekle',
    text: 'Gece yarısına kadar bir kelimeyi söylemeden duramazsın. Söylersen bana borcun: {cost}.', textAll: 'Gece yarısına kadar kimsenin söyleyemeyeceği bir kelime var. Açarsan oyundasın.',
    copied: 'Kopyalandı. Şimdi gönder: {name}.', copiedAll: 'Kopyalandı. Gruba yapıştır.', failed: 'Olmadı. Bir daha dene.',
    said: '{name} söyledi!', waits: '{name} henüz açmadı.', again: 'Tekrar gönder', from: '{name} gördü. Artık sayılıyor.', notYet: '{name} bugünün kelimesini henüz görmedi. Görünce sayılacak.',
    what: '{name} ne dedi?', whatMe: 'Ne dedin?', word: 'Kelimesi kelimesine', keep: 'Sakla', skip: 'Geç', undo: 'Geri al',
    caught: 'Yakalandın.', heard: '{name} duydu, {time}.', fair: 'Kabul', not: 'Bu sayılmaz', owes: '{name} → {other}', owe: '{name} için borcun: {cost}.', oweAll: 'Borcun: {cost}.', none: 'Henüz kimse kaçırmadı.', paid: 'Ödenince birine dokun.', today: 'Bugün, kelimesi kelimesine',
    bring: 'Birini çağır', big: 'Büyük ekran', scan: 'Oynamak için okut', leave: 'Ayrıl', end: 'Bu oyunu bitir', sure: 'Emin misin? Bir daha dokun', theirs: '{name} bunu söyleyemez:',
    free: 'Gece yarısı. Söyle gitsin.', r0: '{name} hiç söylemedi.', r1: '{name} bir kez söyledi.', rN: '{name} {n} kez söyledi.', next: 'Sıradaki kelime', newYear: 'Mutlu yıllar!',
    keepT: 'Söylediğiniz her şeyi saklayın.', keepB: 'Ağızdan kaçan her söz, kelimesi kelimesine. Ve her gün yeni bir kelime.', keepGo: 'Belluh’umuzu başlat',
    p0: 'Kelimeyi sana söyleyemem.', p0b: 'Sen de oyuna girersin.', p1: 'Bir kez {x} dedim.', pN: '{n} kez {x} dedim.', t0: '{name} hiç {x} demedi.', t1: '{name} bir kez {x} dedi.', tN: '{name} {n} kez {x} dedi.', posting: 'Bir saniye', saved: 'Kaydedildi', head: 'Söyleyen yanar, {n}. gün',
    gone: 'Bu oyun bitti.', goneB: 'Her gün yeni bir kelime var.', now: 'Bugünün kelimesi', full: 'Bütün yerler dolu.', broken: 'Bağlantı yok.', retry: 'Tekrar dene', close: 'Kapat', done: 'Tamam',
    rulesT: 'Dört kural.', rules: ['Sesli de olsa mesajla da olsa sayılır.', 'Ekli hâli de sayılır.', 'Ona söyletmek hile değil. Oyun zaten bu.', 'Öpücük mü istiyorsun? Söyle gitsin.'],
    cardB: 'Sonra onun yanında söyleme: {name}.', tell: 'Haber ver: {name}', tellText: 'Bugünün kelimesi çıktı. Bir şey demeden önce bak.', told: 'Kopyalandı. Şimdi gönder: {name}.', run: 'Üst üste {n} gün',
    linesT: 'Ağzınızdan kaçanlar.', linesNone: 'Henüz yok. Önce birinin kaçırması lazım.', dearest: 'En pahalı kelimeniz', lines: 'Söylediğiniz her şey', medium: 'Söz', settled: 'Ödendi', itsMe: 'Ben {name}', tapWho: 'Kim söylerse ona dokun.',
    won: 'Dün sen kazandın.', wonB: 'Bugünlük bir kelimesini yasakla: {name}.', banPh: 'Dilinden düşmeyen o kelime', ban: 'Yasakla', banned: 'Bu sadece sana yasak. Yasaklayan: {name}.', vetoed: '{name} veto etti.', veto: 'Veto et', needed: 'Bu olmaz. Ona herkesin ihtiyacı var.',
  },
  front: {
    title: 'Söyleyen yanar.', lead: 'Her gün kimsenin söyleyemeyeceği bir kelime. Sevdiğinin yanında ağzından kaçarsa bir öpücük borçlusun. Gece yarısına kadar.', go: 'Kelimeyi göster', says: ['“{x}.”', '“Yok, gerçekten, {x}.”', '“{x} dedim ya!”'],
    eve: 'Yılbaşı gecesi, gece yarısına kadar kimse “yıl” diyemez.', eveB: 'Bütün parti tek bir kodu okutur. Ağzından kaçıran şarkı söyler. Saat on ikide herkes bağırır.', eveGo: 'Masamızı kur',
    evePost: 'Paylaş', eveDone: 'Kaydedildi', eveU: 'Gece yarısına kadar söyleyemem.', eveW: 'Dünyada kimse söyleyemiyor.', eveN: 'Sırada: {place}',
    love: '14 Şubat’ta “seni seviyorum” demek yok.', loveB: 'Göster.', loveGo: 'Biriyle oyna',
  },
};
export default w;
