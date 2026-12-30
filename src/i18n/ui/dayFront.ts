// The first screen's line about what Belluh is, and the question right under it (src/components/front/DayIt.tsx, docs/day.md). Everything but `what` is what belluh.com/day says,
// word for word (tests/day.test.ts): the page itself has the rest, so the front page doesn't carry it.
import type { UiTable } from '../ui';

const en = { what: 'The app for couples, from day {a} to day {b}.', ask: 'What day are you two on?', askB: 'Pick the day it started.', when: 'The day it started', go: 'Show us', no: 'Pick a day that has already been.' };
const dayFront: UiTable<typeof en> = {
  en,
  ja: { what: 'カップルのためのアプリ。{a}日目から{b}日目まで。', ask: 'ふたりは今日で何日目？', askB: 'はじまった日を選んでください。', when: 'はじまった日', go: '見てみる', no: 'もう過ぎた日を選んでください。' },
  ko: { what: '커플을 위한 앱. {a}일째부터 {b}일째까지.', ask: '두 사람, 오늘이 며칠째예요?', askB: '시작한 날을 골라 주세요.', when: '시작한 날', go: '보여 줘요', no: '이미 지난 날을 골라 주세요.' },
  zh: { what: '给情侣的 App。从第 {a} 天，到第 {b} 天。', ask: '你们俩今天是第几天？', askB: '选一下开始的那天。', when: '开始的那天', go: '看看', no: '请选一个已经过去的日子。' },
  fr: { what: 'L’appli des couples, du jour {a} au jour {b}.', ask: 'Vous en êtes à quel jour ?', askB: 'Choisis le jour où ça a commencé.', when: 'Le jour où ça a commencé', go: 'Fais voir', no: 'Choisis un jour déjà passé.' },
  it: { what: 'L’app per le coppie, dal giorno {a} al giorno {b}.', ask: 'A che giorno siete, voi due?', askB: 'Scegli il giorno in cui è cominciata.', when: 'Il giorno in cui è cominciata', go: 'Fammi vedere', no: 'Scegli un giorno già passato.' },
  de: { what: 'Die App für Paare, von Tag {a} bis Tag {b}.', ask: 'Der wievielte Tag ist es für euch zwei?', askB: 'Wähl den Tag, an dem es anfing.', when: 'Der Tag, an dem es anfing', go: 'Zeig her', no: 'Wähl einen Tag, der schon war.' },
  es: { what: 'La app para parejas, del día {a} al día {b}.', ask: '¿Por qué día vais?', askB: 'Elige el día en que empezó.', when: 'El día en que empezó', go: 'A ver', no: 'Elige un día que ya haya pasado.' },
  'es-MX': { ask: '¿En qué día van ustedes dos?', askB: 'Elige el día en que empezó.', when: 'El día en que empezó', go: 'A ver', no: 'Elige un día que ya pasó.' },
  pt: { what: 'O app dos casais, do dia {a} ao dia {b}.', ask: 'Em que dia vocês dois estão?', askB: 'Escolha o dia em que começou.', when: 'O dia em que começou', go: 'Mostra', no: 'Escolha um dia que já passou.' },
  'pt-PT': { what: 'A app dos casais, do dia {a} ao dia {b}.', ask: 'Em que dia vão vocês os dois?', askB: 'Escolhe o dia em que começou.', when: 'O dia em que começou', go: 'Mostra', no: 'Escolhe um dia que já passou.' },
};
export default dayFront;
