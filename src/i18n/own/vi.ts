// Don't say it, in Vietnamese (docs/dont-say-it.md, "At home"). "Bạn" and "mình" all the way: nobody is anh or em until they say so.
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['Quyền riêng tư', 'Điều khoản'],
  word: {
    name: 'Cấm nói', docTitle: 'Hôm nay có một từ bạn không được nói.', docLine: 'Nhìn thấy là vào cuộc. Đến nửa đêm.',
    dareTitle: 'Đố bạn trụ được đến nửa đêm.', dareLine: 'Có một từ không được nói. Mở ra là bạn vào cuộc.',
    cover: 'Hôm nay có một từ bạn không được nói.', coverB: 'Nhìn thấy là vào cuộc. Đến nửa đêm.', show: 'Cho xem từ đó',
    bets: '{name} đố bạn trụ được đến nửa đêm.', betsB: 'Có một từ bạn không được nói. Lỡ miệng là nợ {name} {cost}.',
    all: '{name} bảo ở đây không ai trụ được đến nửa đêm.', allB: 'Có một từ không ai được nói. Lỡ miệng là nợ {cost}.', yourName: 'Tên bạn', in: 'Chơi luôn',
    soon: 'Bắt đầu vào {date}.', soonB: 'Đã giữ chỗ cho bạn. Hôm đó mới lộ từ.',
    until: 'Đến nửa đêm, đừng nói', bait: 'Mồi nhử', seen: 'Thấy rồi là chơi rồi.', over: 'Còn {t}',
    play: 'Chơi với ai đó', mine: 'Mình lỡ nói rồi', soFar: 'Hôm nay đã {n} lần', world: 'Hôm nay cả thế giới lỡ miệng {n} lần', post: 'Đăng', open: 'Bạn và {name}', openAll: 'Bàn của cả nhóm',
    who: 'Bạn chơi với ai?', one: 'Một người', many: 'Cả nhóm', them: 'Tên người ấy', price: 'Lỡ miệng thì nợ',
    costs2: [['💋', 'một nụ hôn'], ['☕', 'một ly cà phê sữa đá'], ['🧋', 'một ly trà sữa'], ['🍽️', 'một lần rửa bát']], costsN: [['🎤', 'một bài hát'], ['🪙', 'mười nghìn'], ['💪', 'mười cái hít đất'], ['🧹', 'một lần dọn dẹp']],
    dare: 'Thách {name}', dareAll: 'Lấy đường link', phone: 'Bọn mình dùng chung một máy', when: 'Tối nào?', start: 'Bắt đầu', add: 'Thêm tên',
    text: 'Đố bạn trụ được đến nửa đêm mà không nói một từ. Lỡ miệng là nợ mình {cost}.', textAll: 'Có một từ không ai được nói đến nửa đêm. Mở ra là vào cuộc.',
    copied: 'Đã chép. Gửi cho {name} đi.', copiedAll: 'Đã chép. Dán vào nhóm đi.', failed: 'Chưa được. Thử lại nhé.',
    said: '{name} lỡ miệng rồi!', waits: '{name} chưa mở.', again: 'Gửi lại', from: '{name} đã thấy. Từ giờ là tính.', notYet: '{name} chưa thấy từ hôm nay. Thấy rồi mới tính.',
    what: '{name} nói gì?', whatMe: 'Bạn đã nói gì?', word: 'Nguyên văn', keep: 'Giữ lại', skip: 'Bỏ qua', undo: 'Rút lại',
    caught: 'Bắt quả tang.', heard: '{name} nghe thấy, {time}.', fair: 'Nhận', not: 'Không tính', owes: '{name} nợ {other}', owe: 'Bạn nợ {name} {cost}.', oweAll: 'Bạn nợ {cost}.', none: 'Chưa ai lỡ miệng.', paid: 'Trả rồi thì chạm một cái.', today: 'Hôm nay, nguyên văn',
    bring: 'Rủ thêm người', big: 'Màn hình lớn', scan: 'Quét để chơi', leave: 'Rời bàn', end: 'Kết thúc ván này', sure: 'Chạm lần nữa để chắc chắn', theirs: '{name} không được nói:',
    free: 'Nửa đêm rồi. Nói đi.', r0: '{name} không lỡ miệng lần nào.', r1: '{name} lỡ miệng một lần.', rN: '{name} lỡ miệng {n} lần.', next: 'Từ tiếp theo', newYear: 'Chúc mừng năm mới!',
    keepT: 'Giữ lại mọi điều hai bạn nói.', keepB: 'Từng lần lỡ miệng, nguyên văn, và mỗi ngày một từ mới.', keepGo: 'Mở Belluh của hai đứa',
    p0: 'Mình không được nói từ đó cho bạn.', p0b: 'Nói ra là bạn cũng phải chơi.', p1: 'Mình lỡ nói {x} một lần.', pN: 'Mình lỡ nói {x} {n} lần.', t0: '{name} không nói {x} lần nào.', t1: '{name} lỡ nói {x} một lần.', tN: '{name} lỡ nói {x} {n} lần.', posting: 'Chờ chút', saved: 'Đã lưu', head: 'Cấm nói, ngày {n}',
    gone: 'Ván này xong rồi.', goneB: 'Mỗi ngày có một từ mới.', now: 'Từ hôm nay', full: 'Hết chỗ rồi.', broken: 'Mất kết nối.', retry: 'Thử lại', close: 'Đóng', done: 'Xong',
    rulesT: 'Bốn luật.', rules: ['Nói ra hay nhắn tin đều tính.', 'Nằm trong câu nào cũng tính.', 'Gài cho người kia nói không phải ăn gian. Chơi là vậy đó.', 'Muốn một nụ hôn? Cứ nói thẳng.'],
    cardB: 'Rồi đừng nói trước mặt {name}.', tell: 'Báo cho {name}', tellText: 'Có từ hôm nay rồi. Xem trước khi nói gì nhé.', told: 'Đã chép. Gửi cho {name} đi.', run: '{n} ngày liên tiếp',
    linesT: 'Những câu hai bạn lỡ miệng.', linesNone: 'Chưa có gì. Phải có người lỡ trước đã.', dearest: 'Từ đắt nhất của hai bạn', lines: 'Mọi điều hai bạn nói', medium: 'Lời nói', settled: 'Đã trả', itsMe: 'Mình là {name}', tapWho: 'Ai nói thì chạm vào người đó.',
    won: 'Hôm qua bạn thắng.', wonB: 'Cấm {name} nói một từ ruột trong hôm nay.', banPh: 'Từ lúc nào cũng nghe', ban: 'Cấm', banned: '{name} cấm riêng bạn từ này.', vetoed: '{name} đã phủ quyết.', veto: 'Phủ quyết', needed: 'Từ đó thì không. Ai cũng cần nó.',
  },
  front: {
    title: 'Cấm nói.', lead: 'Mỗi ngày một từ không ai được nói. Lỡ miệng trước người mình yêu là nợ một nụ hôn. Đến nửa đêm.', go: 'Cho xem từ đó', says: ['“{x}.”', '“Không, thật mà, {x}.”', '“Đã bảo là {x}!”'],
    eve: 'Đêm 31 tháng 12, không ai được nói “năm” cho đến nửa đêm.', eveB: 'Cả tiệc quét một mã. Lỡ miệng thì hát một bài. Đúng mười hai giờ, cả nhà cùng hét lên.', eveGo: 'Bày bàn của chúng mình',
    evePost: 'Đăng', eveDone: 'Đã lưu', eveU: 'Đến nửa đêm mình mới được nói.', eveW: 'Không ai trên đời được nói.', eveN: 'Tiếp theo: {place}',
    love: 'Ngày 14 tháng 2, cấm nói “yêu”.', loveB: 'Cứ thể hiện thôi.', loveGo: 'Chơi với ai đó',
  },
};
export default w;
