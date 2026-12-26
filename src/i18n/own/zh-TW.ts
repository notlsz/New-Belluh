// Don't say it, the way it's said in Taiwan (docs/dont-say-it.md, "At home")
import type { OwnWords } from '../ownWords';

const w: OwnWords = {
  foot: ['隱私權', '條款'],
  word: {
    name: '誰說誰是小狗', docTitle: '今天有一個詞，不能說。', docLine: '看到就算參加，到半夜 12 點為止。',
    dareTitle: '賭你撐不到半夜 12 點。', dareLine: '有一個詞不能說。點開就算參加。',
    cover: '今天有一個詞，不能說。', coverB: '看到就算參加，到半夜 12 點為止。', show: '給我看',
    bets: '{name}賭你撐不到半夜 12 點。', betsB: '有一個詞不能說。說了，就欠{name}{cost}。',
    all: '{name}說，在場沒有人撐得到半夜 12 點。', allB: '有一個詞誰都不能說。說了，就罰{cost}。', yourName: '你的名字', in: '算我一個',
    soon: '{date}開始。', soonB: '位子幫你留好了，當天揭曉是哪個詞。',
    until: '半夜 12 點以前，不能說', bait: '挖坑', seen: '看到了？那就算你一個。', over: '還剩 {t}',
    play: '找人一起玩', mine: '我說了', soFar: '今天第 {n} 次了', world: '今天全世界已經說了 {n} 次', post: '發出去', open: '你和{name}', openAll: '你們這桌',
    who: '要跟誰玩？', one: '一個人', many: '一整桌', them: '對方的名字', price: '說了就欠',
    costs2: [['💋', '一個親親'], ['🧋', '一杯珍奶'], ['🍽️', '洗碗一次'], ['💆', '按摩十分鐘']], costsN: [['🎤', '一首歌'], ['🪙', '十塊錢'], ['💪', '十下伏地挺身'], ['🧹', '收桌子']],
    dare: '向{name}下戰帖', dareAll: '產生連結', phone: '我們共用一支手機', when: '哪一晚？', start: '開始', add: '加一個名字',
    text: '賭你撐不到半夜 12 點，一定會說出那個詞。說了就欠我{cost}。', textAll: '有一個詞，半夜 12 點以前誰都不能說。點開就算參加。',
    copied: '複製好了，傳給{name}吧。', copiedAll: '複製好了，貼到群組吧。', failed: '沒有成功，再試一次。',
    said: '{name}說了！', waits: '{name}還沒點開。', again: '再傳一次', from: '{name}看到了，從現在開始算。', notYet: '{name}還沒看今天的詞，看了才算。',
    what: '{name}說了什麼？', whatMe: '你說了什麼？', word: '原話，一字不差', keep: '記下來', skip: '跳過', undo: '收回',
    caught: '抓到了。', heard: '{time}，{name}聽到了。', fair: '好啦，我認', not: '這個不算', owes: '{name}欠{other}', owe: '你欠{name}{cost}。', oweAll: '罰你{cost}。', none: '還沒有人說溜嘴。', paid: '還了就點掉一個。', today: '今天的原話',
    bring: '再揪一個人', big: '投到大螢幕', scan: '掃描 QR Code 加入', leave: '離開', end: '結束這一局', sure: '再點一次確認', theirs: '{name}不能說',
    free: '12 點了，說吧。', r0: '{name}一次都沒說。', r1: '{name}說了一次。', rN: '{name}說了 {n} 次。', next: '下一個詞', newYear: '新年快樂！',
    keepT: '把你們說過的話都留下來。', keepB: '每一次說溜嘴，原話照登。每天一個新的詞。', keepGo: '開始我們的 Belluh',
    p0: '那個詞，我不能告訴你。', p0b: '你一看，就也參加了。', p1: '我說了一次{x}。', pN: '我說了 {n} 次{x}。', t0: '{name}一次{x}都沒說。', t1: '{name}說了一次{x}。', tN: '{name}說了 {n} 次{x}。', posting: '等一下喔', saved: '存好了', head: '誰說誰是小狗，第 {n} 天',
    gone: '這一局結束了。', goneB: '每天都有一個新的詞。', now: '今天的詞', full: '位子坐滿了。', broken: '連不上網路。', retry: '再試一次', close: '關閉', done: '好了',
    rulesT: '規則只有四條。', rules: ['說出口算，傳 LINE 也算。', '換個說法，一樣算。', '挖坑給對方跳不算作弊，這就是玩法。', '想要親親？直接說就好。'],
    cardB: '看完以後，不要在{name}面前說。', tell: '通知{name}', tellText: '今天的詞出來了，開口之前先看一眼。', told: '複製好了，傳給{name}吧。', run: '連續 {n} 天',
    linesT: '你們說溜嘴的話。', linesNone: '還沒有。總要有人先說溜嘴。', dearest: '代價最高的一個詞', lines: '說過的話都在這裡', medium: '口述作品', settled: '還清了', itsMe: '我就是{name}', tapWho: '誰說了就點誰。',
    won: '昨天你贏了。', wonB: '今天可以禁掉{name}的一句口頭禪。', banPh: '老是掛在嘴邊的那一句', ban: '禁止', banned: '{name}特別為你禁的。', vetoed: '{name}不同意。', veto: '不同意', needed: '這個不行，每個人都需要說。',
  },
  front: {
    title: '誰說誰是小狗。', lead: '每天一個詞，誰都不能說。在喜歡的人面前說溜嘴，就欠一個親親。到半夜 12 點為止。', go: '給我看', says: ['「{x}。」', '「真的，{x}。」', '「就說{x}了嘛！」'],
    eve: '跨年夜，12 點以前誰都不能說「年」。', eveB: '整場派對掃同一個 QR Code。說溜嘴就罰唱一首。12 點一到，大家一起喊出來。', eveGo: '開我們這一桌',
    evePost: '發出去', eveDone: '存好了', eveU: '12 點以前，我不能說。', eveW: '全世界都不能說。', eveN: '下一個：{place}',
    love: '2 月 14 日，不能說「愛」。', loveB: '用行動就好。', loveGo: '找人一起玩',
  },
};
export default w;
