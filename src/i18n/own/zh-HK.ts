// Don't say it, the way it's said in Hong Kong: in Cantonese (docs/dont-say-it.md, "At home")
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['私隱', '條款'],
  word: {
    name: '講咗就輸', docTitle: '今日有一個詞，唔講得。', docLine: '睇咗就當玩，玩到夜晚十二點。',
    dareTitle: '賭你忍唔到十二點。', dareLine: '有一個詞唔講得。撳開就當玩。',
    cover: '今日有一個詞，唔講得。', coverB: '睇咗就當玩，玩到夜晚十二點。', show: '畀我睇',
    bets: '{name}賭你忍唔到十二點。', betsB: '有一個詞唔講得。講咗，就欠{name}{cost}。',
    all: '{name}話，呢度冇人忍到十二點。', allB: '有一個詞邊個都唔講得。講咗，就罰{cost}。', yourName: '你個名', in: '預埋我',
    soon: '{date}開始。', soonB: '留咗位畀你，嗰日先知係邊個詞。',
    until: '十二點之前，唔好講', bait: '氹人講', seen: '睇咗？即係玩緊。', over: '仲有 {t}',
    play: '搵人一齊玩', mine: '我講咗', soFar: '今日第 {n} 次', world: '今日全世界講咗 {n} 次', post: '出 post', open: '你同{name}', openAll: '你哋呢枱',
    who: '同邊個玩？', one: '一個人', many: '成枱人', them: '對方個名', price: '講咗就欠',
    costs2: [['💋', '一啖嘴'], ['🥤', '一杯凍檸茶'], ['🍽️', '洗碗一次'], ['💆', '按摩十分鐘']], costsN: [['🎤', '一首歌'], ['🪙', '十蚊'], ['💪', '十下掌上壓'], ['🧹', '執枱']],
    dare: '挑戰{name}', dareAll: '整條 link', phone: '我哋共用一部電話', when: '邊晚？', start: '開始', add: '加個名',
    text: '賭你忍唔到十二點，實會講出嗰個詞。講咗就欠我{cost}。', textAll: '有一個詞，十二點之前邊個都唔講得。撳開就當玩。',
    copied: 'Copy 咗，send 畀{name}啦。', copiedAll: 'Copy 咗，貼落 group 啦。', failed: '唔得，再試一次。',
    said: '{name}講咗！', waits: '{name}仲未撳開。', again: '再 send 一次', from: '{name}睇咗，由而家開始計。', notYet: '{name}仲未睇今日個詞，睇咗先計。',
    what: '{name}講咗乜？', whatMe: '你講咗乜？', word: '一字不漏', keep: '記低', skip: '跳過', undo: '收返',
    caught: '捉到你。', heard: '{time}，{name}聽到。', fair: '好啦，我認', not: '呢個唔計', owes: '{name}欠{other}', owe: '你欠{name}{cost}。', oweAll: '罰你{cost}。', none: '仲未有人講漏口。', paid: '還咗就撳走一個。', today: '今日講過嘅嘢',
    bring: '再叫多個人', big: '放上大芒', scan: '掃一掃，一齊玩', leave: '走先', end: '完咗呢局', sure: '再撳一次確認', theirs: '{name}唔講得',
    free: '十二點喇，講啦。', r0: '{name}一次都冇講。', r1: '{name}講咗一次。', rN: '{name}講咗 {n} 次。', next: '下一個詞', newYear: '新年快樂！',
    keepT: '你哋講過嘅嘢，全部留低。', keepB: '每次講漏口，一字不漏。日日有個新詞。', keepGo: '開始我哋嘅 Belluh',
    p0: '嗰個詞，我唔講得你知。', p0b: '你一睇，就要一齊玩。', p1: '我講咗一次{x}。', pN: '我講咗 {n} 次{x}。', t0: '{name}一次{x}都冇講。', t1: '{name}講咗一次{x}。', tN: '{name}講咗 {n} 次{x}。', posting: '等等', saved: '儲存咗', head: '講咗就輸，第 {n} 日',
    gone: '呢局完咗。', goneB: '日日都有個新詞。', now: '今日個詞', full: '坐滿晒。', broken: '連唔到上網。', retry: '再試一次', close: '關閉', done: '搞掂',
    rulesT: '得四條規矩。', rules: ['講出口計，WhatsApp 都計。', '轉個講法，一樣計。', '氹對方講唔算出貓，玩法就係咁。', '想錫？直接講啦。'],
    cardB: '睇完之後，唔好喺{name}面前講。', tell: '話畀{name}知', tellText: '今日個詞出咗，開口之前睇一睇先。', told: 'Copy 咗，send 畀{name}啦。', run: '連續 {n} 日',
    linesT: '你哋講漏口嘅嘢。', linesNone: '仲未有。總要有人講漏口先。', dearest: '最貴嗰個詞', lines: '你哋講過嘅嘢', medium: '口述作品', settled: '還清咗', itsMe: '我就係{name}', tapWho: '邊個講就撳邊個。',
    won: '尋日你贏咗。', wonB: '今日可以禁{name}一句口頭禪。', banPh: '成日掛喺口邊嗰句', ban: '禁', banned: '{name}專登為你禁嘅。', vetoed: '{name}唔制。', veto: '唔制', needed: '呢個唔得，個個都要用。',
  },
  front: {
    title: '講咗就輸。', lead: '日日一個詞，邊個都唔講得。喺鍾意嘅人面前講漏口，就欠一啖嘴。玩到夜晚十二點。', go: '畀我睇', says: ['「{x}。」', '「真係㗎，{x}。」', '「都話{x}咯！」'],
    eve: '除夕倒數，十二點之前邊個都唔講得「年」。', eveB: '成個 party 掃同一個 code。講漏口就罰唱歌。十二點一到，一齊嗌出嚟。', eveGo: '開我哋呢枱',
    evePost: '出 post', eveDone: '儲存咗', eveU: '十二點之前，我唔講得。', eveW: '全世界都唔講得。', eveN: '下一個：{place}',
    love: '2 月 14 日，唔講得「愛」。', loveB: '用行動啦。', loveGo: '搵人一齊玩',
  },
};
export default w;
