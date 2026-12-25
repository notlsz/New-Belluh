// Saudade: say it, and it's done before the sentence ends. Named for the Portuguese word for missing someone who
// is far away, because that is who it's for first: couples apart.
//
// The speed comes from what isn't on the path. The words heard so far (the speech engine's partial result) are
// read here, on the device, in well under a millisecond, with no model and no network: "I miss you" is a note to
// your partner, ready to send; "write this down" opens the journal with your words in it; "we had a fight" opens
// Bella as a mediator; "show me our map" goes there. Only what none of these read goes to Bella, once the sentence
// is finished. Nothing reaches your partner without your tap, or your "send it" and a three-second pause you can stop.
//
// Safety comes first: words that signal a crisis or abuse are never made into a note or a shortcut. They go to
// Bella whole, where the safety baseline answers (supabase/functions/_shared/safety.ts). Pure, so it's unit-tested.
import { crisisSignal, dvSignal } from '../../supabase/functions/_shared/safety.ts';
import type { Lang } from '../i18n/locale.ts';

export type Tab = 'today' | 'timeline' | 'map' | 'afterglow' | 'ai-coach' | 'profile';
export type Intent =
  | { kind: 'stop' }
  | { kind: 'undo' }
  | { kind: 'send' }
  | { kind: 'note'; text: string }
  | { kind: 'write'; text: string }
  | { kind: 'fight' }
  | { kind: 'go'; tab: Tab }
  | { kind: 'ask'; text: string; care?: boolean };

/** Seconds a spoken "send it" waits before the note goes, so a misheard word can be stopped */
export const REVIEW_SECONDS = 3;

type Words = {
  stop: RegExp; undo: RegExp; send: RegExp;
  /** "I miss you ...": the person's own words are the note */
  missYou: RegExp;
  /** "I miss her": said about the partner, so the note is this language's plain line */
  missThem: RegExp; missLine: string;
  /** "tell her that ...": group 1 is the note */
  tell: RegExp;
  /** "write this down ...": group 1 is the entry so far */
  write: RegExp;
  fight: RegExp;
  go: RegExp; tabs: [RegExp, Tab][];
};

const TABS_EN: [RegExp, Tab][] = [[/\bmap\b/i, 'map'], [/\bafterglow\b/i, 'afterglow'], [/\b(home|today|tickets?)\b/i, 'today'], [/\b(timeline|story|journal|memories)\b/i, 'timeline'], [/\b(profile|settings)\b/i, 'profile'], [/\bbella\b/i, 'ai-coach']];

const W: Record<Lang, Words> = {
  en: {
    stop: /^(stop|cancel|never ?mind|wait|hold on)[.!]?$|\b(stop|never ?mind|cancel that)[.!]?$/i,
    undo: /\b(undo|go back|take (that|it) back)\b/i,
    send: /\b(send it|send that|yes,? send|send)[.!]?$/i,
    missYou: /\b(i (really |so )?miss you|miss you|thinking (of|about) you|i love you|wish you were here)\b/i,
    missThem: /\bi (really |so )?miss (her|him|them|my (girlfriend|boyfriend|wife|husband|partner|fianc[ée]e?))\b/i, missLine: 'I miss you.',
    tell: /^(?:please )?(?:tell|text|message) (?:her|him|them|my (?:girlfriend|boyfriend|wife|husband|partner|fianc[ée]e?))(?: that)?[,:]?\s+(.+)$/i,
    write: /^(?:write (?:this|that) down|dear diary|note to self|remember (?:this|that)|journal(?: this)?|save this(?: moment)?)[,:.]?\s*(.*)$/i,
    fight: /\b(we (just )?(had|got into|are having) (a|another) (big |huge |bad )?(fight|argument)|we('re| are) fighting|we (just )?(fought|argued))\b/i,
    go: /\b(show me|open|go to|take me to|where('s| is))\b/i, tabs: TABS_EN,
  },
  zh: {
    stop: /^(停|停下|取消|算了|等一下|等等)[。！]?$|(算了|取消)[。！]?$/,
    undo: /撤销|撤回|返回上一步/,
    send: /(发送|发出去|发吧|发给(他|她|ta))[。！]?$/i,
    missYou: /我(好|很|真的)?想你|想你了|我爱你/,
    missThem: /我(好|很|真的)?想(他|她|ta|我(女朋友|男朋友|老婆|老公|对象))/i, missLine: '我想你了。',
    tell: /^(?:帮我)?(?:告诉|跟|和)(?:他|她|ta|我(?:女朋友|男朋友|老婆|老公|对象))说?[，,：:]?\s*(.+)$/i,
    write: /^(?:记下来|帮我记一下|写下来|写日记|记住这一刻)[，,：:。]?\s*(.*)$/,
    fight: /我们(又|刚)?吵架了|我们(在|刚才)吵架|我们吵了一架/,
    go: /给我看|打开|去|带我去|在哪/, tabs: [[/地图/, 'map'], [/余晖|afterglow/i, 'afterglow'], [/首页|今天/, 'today'], [/时间线|故事|日记|回忆/, 'timeline'], [/个人|设置|我的/, 'profile'], [/bella|贝拉/i, 'ai-coach']],
  },
  ja: {
    stop: /^(ストップ|止めて|やめて|キャンセル|待って)[。！]?$|(やっぱりいい|キャンセル)[。！]?$/,
    undo: /元に戻して|取り消して|戻って/,
    send: /(送って|送信して|送信)[。！]?$/,
    missYou: /(あなたに|君に)?会いたい|恋しい|愛してる|大好き/,
    missThem: /(彼|彼女|妻|夫|パートナー)に会いたい/, missLine: '会いたいな。',
    tell: /^(?:彼|彼女|妻|夫|パートナー)に[、,]?\s*(.+?)(?:と|って)(?:伝えて|言って|送って)[。]?$/,
    write: /^(?:これを?書き留めて|メモして|日記に書いて|日記)[、,：:。]?\s*(.*)$/,
    fight: /(私たち|僕たち|俺たち)?、?(また)?(けんか|喧嘩|ケンカ)(した|してる|しちゃった|になった)/,
    go: /見せて|開いて|行って|どこ/, tabs: [[/マップ|地図/, 'map'], [/アフターグロー|afterglow/i, 'afterglow'], [/ホーム|今日/, 'today'], [/タイムライン|物語|日記|思い出/, 'timeline'], [/プロフィール|設定/, 'profile'], [/ベラ|bella/i, 'ai-coach']],
  },
  ko: {
    stop: /^(그만|멈춰|취소|잠깐|잠깐만)[.!]?$|(됐어|취소해)[.!]?$/,
    undo: /되돌려|실행 ?취소|뒤로 ?가/,
    send: /(보내 ?줘|보내|전송해)[.!]?$/,
    missYou: /보고 ?싶어|보고 ?싶다|사랑해/,
    missThem: /(그|그녀|여자친구|남자친구|아내|남편|자기)(가|이)? ?보고 ?싶(어|다)/, missLine: '보고 싶어.',
    tell: /^(?:그|그녀|여자친구|남자친구|아내|남편|자기)(?:한테|에게)[,]?\s*(.+?)(?:라고|고)?\s*(?:전해 ?줘|말해 ?줘|보내 ?줘)[.]?$/,
    write: /^(?:이거 ?적어 ?줘|적어 ?둬|일기 ?써 ?줘|기억해 ?줘|일기)[,:.]?\s*(.*)$/,
    fight: /우리 ?(또 )?(방금 )?(싸웠어|싸웠다|싸우고 있어|다퉜어)/,
    go: /보여 ?줘|열어 ?줘|가 ?줘|어디/, tabs: [[/지도/, 'map'], [/애프터글로우|afterglow/i, 'afterglow'], [/홈|오늘/, 'today'], [/타임라인|이야기|일기|추억/, 'timeline'], [/프로필|설정/, 'profile'], [/벨라|bella/i, 'ai-coach']],
  },
  es: {
    stop: /^(para|cancela|d[eé]jalo|espera|olv[ií]dalo)[.!]?$|\b(d[eé]jalo|olv[ií]dalo|cancela eso)[.!]?$/i,
    undo: /\b(deshacer|deshaz|vuelve atr[aá]s)\b/i,
    send: /\b(env[ií]alo|m[aá]ndalo|s[ií],? env[ií]a|enviar)[.!]?$/i,
    missYou: /\b(te (echo (mucho )?de menos|extra[ñn]o( mucho)?)|pienso en ti|te quiero|te amo|ojal[aá] estuvieras aqu[ií])\b/i,
    missThem: /\b(l[ao] (echo (mucho )?de menos|extra[ñn]o( mucho)?)|(echo de menos|extra[ñn]o) a mi (novi[ao]|espos[ao]|mujer|marido|pareja))\b/i, missLine: 'Te echo de menos.',
    tell: /^(?:por favor,? )?(?:dile|escr[ií]bele|m[aá]ndale)(?: a mi (?:novi[ao]|espos[ao]|mujer|marido|pareja))?(?: que)?[,:]?\s+(.+)$/i,
    write: /^(?:apunta esto|an[oó]talo|anota esto|querido diario|recuerda esto|guarda este momento)[,:.]?\s*(.*)$/i,
    fight: /\b((hemos|nos hemos) (vuelto a )?(discutido|peleado)|(tuvimos|hemos tenido) una (discusi[oó]n|pelea)|(discutimos|nos peleamos)|estamos (discutiendo|peleando))\b/i,
    go: /\b(mu[eé]strame|ens[eé][ñn]ame|abre|ll[eé]vame a|ve a|d[oó]nde est[aá])\b/i, tabs: [[/\bmapa\b/i, 'map'], [/\bafterglow\b/i, 'afterglow'], [/\b(inicio|hoy)\b/i, 'today'], [/\b(cronolog[ií]a|historia|diario|recuerdos)\b/i, 'timeline'], [/\b(perfil|ajustes)\b/i, 'profile'], [/\bbella\b/i, 'ai-coach']],
  },
  pt: {
    stop: /^(para|pare|cancela|deixa|espera|esquece)[.!]?$|\b(deixa pra l[aá]|esquece|cancela isso)[.!]?$/i,
    undo: /\b(desfazer|desfaz|volta atr[aá]s|voltar)\b/i,
    send: /\b(envia|enviar|manda|pode enviar|sim,? envia)[.!]?$/i,
    missYou: /\b(saudades? (de voc[eê]|de ti|tuas)|estou com saudades?|sinto (a )?(sua|tua) falta|penso em (voc[eê]|ti)|te amo|amo-te)\b/i,
    missThem: /\b(saudades? (dela|dele|d[ao] minh[ao] (namorad[ao]|espos[ao]|mulher|marido))|sinto (a )?falta (dela|dele))\b/i, missLine: 'Estou com saudades.',
    tell: /^(?:por favor,? )?(?:diz|diga|fala|manda|escreve)(?:-lhe| para (?:ela|ele|(?:a minha|o meu|minha|meu) (?:namorad[ao]|espos[ao]|mulher|marido)))(?: que)?[,:]?\s+(.+)$/i,
    write: /^(?:anota isso|anota isto|escreve isso|escreve isto|querido di[aá]rio|lembra disso|guarda este momento)[,:.]?\s*(.*)$/i,
    fight: /\b((a gente|n[oó]s) (brigou|brigamos|discutiu|discutimos)|brigamos|discutimos|tivemos uma (briga|discuss[aã]o)|estamos (brigando|a discutir))\b/i,
    go: /\b(mostra|mostre|abre|abra|me leva|leva-me|vai para|onde (fica|est[aá]))\b/i, tabs: [[/\bmapa\b/i, 'map'], [/\bafterglow\b/i, 'afterglow'], [/\b(in[ií]cio|hoje)\b/i, 'today'], [/\b(linha do tempo|hist[oó]ria|di[aá]rio|mem[oó]rias)\b/i, 'timeline'], [/\b(perfil|ajustes|defini[cç][oõ]es)\b/i, 'profile'], [/\bbella\b/i, 'ai-coach']],
  },
  fr: {
    stop: /^(stop|arr[eê]te|annule|laisse tomber|attends)[.!]?$|\b(laisse tomber|annule [cç]a)[.!]?$/i,
    undo: /\b(annuler|reviens en arri[eè]re|retour)\b/i,
    send: /\b(envoie(-le)?|envoyer|oui,? envoie)[.!]?$/i,
    missYou: /\b(tu me manques( tellement| trop)?|je pense [aà] toi|je t'aime|j'aimerais que tu sois l[aà])\b/i,
    missThem: /\b((elle|il) me manque|(ma (copine|femme|ch[eé]rie)|mon (copain|mari|ch[eé]ri)) me manque)\b/i, missLine: 'Tu me manques.',
    tell: /^(?:s'il te pla[iî]t,? )?(?:dis(?:-lui)?|[eé]cris(?:-lui)?|envoie(?:-lui)?)(?: [aà] (?:ma (?:copine|femme)|mon (?:copain|mari)))?(?: que| qu')?[,:]?\s*(.+)$/i,
    write: /^(?:note [cç]a|[eé]cris [cç]a|cher journal|souviens-toi de [cç]a|garde ce moment)[,:.]?\s*(.*)$/i,
    fight: /\b(on s'est (encore )?disput[eé]s?|nous nous sommes disput[eé]s|on (vient de )?se disputer|on est en train de se disputer|on a eu une dispute)\b/i,
    go: /\b(montre(-moi)?|ouvre|va [aà]|emm[eè]ne-moi|o[uù] est)\b/i, tabs: [[/\bcarte\b/i, 'map'], [/\bafterglow\b/i, 'afterglow'], [/\baccueil\b|aujourd/i, 'today'], [/\b(fil|histoire|journal|souvenirs)\b/i, 'timeline'], [/\b(profil|r[eé]glages)\b/i, 'profile'], [/\bbella\b/i, 'ai-coach']],
  },
  de: {
    stop: /^(stopp?|halt|abbrechen|vergiss es|warte)[.!]?$|\b(vergiss es|brich das ab)[.!]?$/i,
    undo: /\b(r[uü]ckg[aä]ngig|zur[uü]ck)\b/i,
    send: /\b(schick('s| es)?( ab)?|senden|abschicken|ja,? schick)[.!]?$/i,
    missYou: /\b(ich vermisse dich( so)?|du fehlst mir|ich denke an dich|ich liebe dich)\b/i,
    missThem: /\b(ich vermisse (sie|ihn|meine (freundin|frau)|meinen (freund|mann))|(sie|er) fehlt mir)\b/i, missLine: 'Ich vermisse dich.',
    tell: /^(?:bitte )?(?:sag|schreib|schick) (?:ihr|ihm|meiner (?:freundin|frau)|meinem (?:freund|mann))(?:,? dass)?[,:]?\s+(.+)$/i,
    write: /^(?:schreib das auf|notier das|liebes tagebuch|merk dir das|halt diesen moment fest)[,:.]?\s*(.*)$/i,
    fight: /\b(wir haben (uns )?(schon wieder |gerade )?(gestritten)|wir hatten (einen )?streit|wir streiten (uns )?(gerade)?)\b/i,
    go: /\b(zeig mir|[oö]ffne|geh zu|bring mich zu|wo ist)\b/i, tabs: [[/\bkarte\b/i, 'map'], [/\bafterglow\b/i, 'afterglow'], [/\b(start|heute)\b/i, 'today'], [/\b(zeitleiste|geschichte|tagebuch|erinnerungen)\b/i, 'timeline'], [/\b(profil|einstellungen)\b/i, 'profile'], [/\bbella\b/i, 'ai-coach']],
  },
  it: {
    stop: /^(stop|ferma|fermati|annulla|lascia stare|aspetta)[.!]?$|\b(lascia stare|annulla)[.!]?$/i,
    undo: /\b(annulla l'ultima|torna indietro)\b/i,
    send: /\b(invia(lo)?|manda(lo)?|s[iì],? invia)[.!]?$/i,
    missYou: /\b(mi manchi( tanto| tantissimo)?|ti penso|ti amo|vorrei che fossi qui)\b/i,
    missThem: /\bmi manca( tanto)? (lei|lui|la mia (ragazza|fidanzata|moglie)|il mio (ragazzo|fidanzato|marito))\b/i, missLine: 'Mi manchi.',
    tell: /^(?:per favore,? )?(?:di'|dì|dille|digli|scrivi|scrivile|scrivigli|manda)(?: (?:a lei|a lui|alla mia (?:ragazza|fidanzata|moglie)|al mio (?:ragazzo|fidanzato|marito)))?(?: che)?[,:]?\s+(.+)$/i,
    write: /^(?:scrivilo|annota questo|segnatelo|caro diario|ricorda questo|salva questo momento)[,:.]?\s*(.*)$/i,
    fight: /\b(abbiamo (di nuovo |appena )?litigato|stiamo litigando|abbiamo avuto (una lite|un litigio))\b/i,
    go: /\b(mostrami|fammi vedere|apri|vai a|portami a|dov'[eè])\b/i, tabs: [[/\bmappa\b/i, 'map'], [/\bafterglow\b/i, 'afterglow'], [/\b(home|oggi)\b/i, 'today'], [/\b(cronologia|storia|diario|ricordi)\b/i, 'timeline'], [/\b(profilo|impostazioni)\b/i, 'profile'], [/\bbella\b/i, 'ai-coach']],
  },
};

const tidy = (s: string) => { const t = s.replace(/\s+/g, ' ').trim(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };

/**
 * What the words heard so far ask for, or null while it's too early to tell.
 * `final` is true once the speech engine says the sentence is finished; only then does anything go to Bella.
 * `drafting` is true while a note is waiting to be sent, which is the only time "send it" means anything.
 */
export function intentOf(said: string, lang: Lang, opts: { final?: boolean; drafting?: boolean } = {}): Intent | null {
  const s = said.replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const w = W[lang] ?? W.en;
  // a crisis or abuse is never a shortcut and never a note: Bella hears all of it, and answers with the safety baseline
  if (crisisSignal(s) || dvSignal(s)) return opts.final ? { kind: 'ask', text: s, care: true } : null;
  if (w.stop.test(s)) return { kind: 'stop' };
  if (opts.drafting && w.send.test(s) && s.length < 24) return { kind: 'send' };
  if (w.undo.test(s) && s.length < 32) return { kind: 'undo' };
  const told = s.match(w.tell);
  // "tell her I miss her" is said about her, so it reaches her as "I miss you"
  if (told && told[1]?.trim()) return { kind: 'note', text: w.missThem.test(told[1]) ? w.missLine : tidy(told[1]) };
  const wrote = s.match(w.write);
  if (wrote) return { kind: 'write', text: tidy(wrote[1] ?? '') };
  if (w.fight.test(s)) return { kind: 'fight' };
  if (w.missThem.test(s)) return { kind: 'note', text: w.missLine };
  if (w.missYou.test(s)) return { kind: 'note', text: tidy(s) };
  if (w.go.test(s) && s.length < 48) { const tab = w.tabs.find(([re]) => re.test(s)); if (tab) return { kind: 'go', tab: tab[1] }; }
  return opts.final ? { kind: 'ask', text: s } : null;
}

/** Which intents act the moment they're heard, mid-sentence. A journal entry and a question for Bella wait for the
 *  end of the sentence, so all of it is there; a send waits for its pause. */
export const instant = (i: Intent) => i.kind === 'stop' || i.kind === 'undo' || i.kind === 'fight' || i.kind === 'go' || i.kind === 'note';

/** The speech engine's language for a person's language and country */
export function speechLang(lang: Lang, country: string): string {
  const c = (country || '').toUpperCase();
  if (lang === 'en') return ['GB', 'AU', 'IN', 'CA', 'NZ', 'IE', 'ZA', 'SG'].includes(c) ? `en-${c}` : 'en-US';
  if (lang === 'es') return c === 'ES' ? 'es-ES' : c === 'MX' ? 'es-MX' : c === 'AR' ? 'es-AR' : c === 'CO' ? 'es-CO' : c === 'US' ? 'es-US' : ['GB', 'FR', 'IT', 'PT', 'CH', 'DE'].includes(c) ? 'es-ES' : 'es-MX';
  if (lang === 'pt') return c === 'PT' ? 'pt-PT' : 'pt-BR';
  if (lang === 'zh') return c === 'TW' ? 'zh-TW' : c === 'HK' ? 'zh-HK' : 'zh-CN';
  if (lang === 'fr') return c === 'CA' ? 'fr-CA' : 'fr-FR';
  return ({ ja: 'ja-JP', ko: 'ko-KR', de: c === 'AT' ? 'de-AT' : c === 'CH' ? 'de-CH' : 'de-DE', it: 'it-IT' } as Record<string, string>)[lang] ?? 'en-US';
}
