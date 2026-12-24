// What a search result, a browser tab and a shared link say about Belluh, in every language: the title, the sentence
// under it, and the words on the preview card (public/og/<language>.jpg, drawn by scripts/og-cards.mjs from these).
import type { UiTable } from '../ui';

const en = {
  title: 'Belluh, the AI journal for couples',
  description: 'Life gets busy. Love drifts. Belluh, the AI journal for couples, remembers what matters, plans the date, reminds you both, and every Sunday tells you one thing to try together.',
  card1: 'The AI journal',
  card2: 'for couples.',
  cardSub: 'Write a few lines a day. Belluh remembers, plans, and reminds you both.',
};

const t: UiTable<typeof en> = {
  en,
  ja: {
    title: 'Belluh、カップルのためのAI日記',
    description: '毎日に追われて、ふたりは少しずつすれ違う。カップルのためのAI日記Belluhは、大切なことを覚え、デートを計画し、ふたりに知らせ、毎週日曜日に一緒に試せることをひとつ届けます。',
    card1: 'ふたりのための',
    card2: 'AI日記。',
    cardSub: '一日に数行だけ。Belluhが覚えて、計画して、ふたりに知らせます。',
  },
  ko: {
    title: 'Belluh, 커플을 위한 AI 다이어리',
    description: '삶은 바빠지고, 사랑은 멀어져요. 커플을 위한 AI 다이어리 Belluh는 소중한 것을 기억하고, 데이트를 계획하고, 두 사람에게 알려 주고, 일요일마다 함께 해 볼 한 가지를 전해요.',
    card1: '커플을 위한',
    card2: 'AI 다이어리.',
    cardSub: '하루 몇 줄이면 돼요. Belluh가 기억하고, 계획하고, 두 사람에게 알려 줘요.',
  },
  zh: {
    title: 'Belluh，写给情侣的 AI 日记',
    description: '日子一忙，感情就淡了。Belluh 是写给情侣的 AI 日记：记住重要的事，安排约会，提醒你们俩，每个星期天送上一件可以一起试试的小事。',
    card1: '写给情侣的',
    card2: 'AI 日记。',
    cardSub: '每天写几句。Belluh 替你们记住、安排，也提醒你们俩。',
  },
  fr: {
    title: 'Belluh, le journal à deux avec une IA',
    description: 'La vie file. L’amour dérive. Belluh, le journal à deux avec une IA, retient ce qui compte, organise la sortie, fait signe à vous deux et, chaque dimanche, vous propose une chose à essayer ensemble.',
    card1: 'Le journal à deux',
    card2: 'avec une IA.',
    cardSub: 'Quelques lignes par jour. Belluh retient, organise et fait signe à vous deux.',
  },
  it: {
    title: 'Belluh, il diario con l’AI per le coppie',
    description: 'La vita corre. L’amore scivola via. Belluh, il diario con l’AI per le coppie, ricorda ciò che conta, organizza la serata, avvisa tutti e due e ogni domenica vi propone una cosa da provare insieme.',
    card1: 'Il diario con l’AI',
    card2: 'per le coppie.',
    cardSub: 'Poche righe al giorno. Belluh ricorda, organizza e avvisa tutti e due.',
  },
  de: {
    title: 'Belluh, das KI-Tagebuch für Paare',
    description: 'Der Alltag wird voll. Die Liebe kommt zu kurz. Belluh, das KI-Tagebuch für Paare, merkt sich, was zählt, plant das Date, erinnert euch beide und schlägt euch jeden Sonntag eine Sache vor, die ihr zusammen ausprobieren könnt.',
    card1: 'Das KI-Tagebuch',
    card2: 'für Paare.',
    cardSub: 'Ein paar Zeilen am Tag. Belluh merkt sich alles, plant und erinnert euch beide.',
  },
  es: {
    title: 'Belluh, el diario con IA para parejas',
    description: 'La vida va a mil. El amor se enfría. Belluh, el diario con IA para parejas, recuerda lo que importa, organiza la cita, os avisa a los dos y cada domingo os propone algo que probar juntos.',
    card1: 'El diario con IA',
    card2: 'para parejas.',
    cardSub: 'Unas líneas al día. Belluh recuerda, organiza y os avisa a los dos.',
  },
  'es-MX': {
    description: 'La vida se complica. El amor se enfría. Belluh, el diario con IA para parejas, recuerda lo que importa, organiza la cita, les avisa a los dos y cada domingo les propone algo para probar juntos.',
    cardSub: 'Unas líneas al día. Belluh recuerda, organiza y les avisa a los dos.',
  },
  pt: {
    title: 'Belluh, o diário com IA para casais',
    description: 'A vida corre. O amor esfria. O Belluh, o diário com IA para casais, lembra do que importa, planeja o encontro, avisa vocês dois e todo domingo sugere uma coisa para tentarem juntos.',
    card1: 'O diário com IA',
    card2: 'para casais.',
    cardSub: 'Algumas linhas por dia. O Belluh lembra, planeja e avisa vocês dois.',
  },
  'pt-PT': {
    description: 'A vida acelera. O amor esmorece. O Belluh, o diário com IA para casais, lembra-se do que importa, planeia o encontro, avisa-vos aos dois e todos os domingos sugere uma coisa para experimentarem juntos.',
    cardSub: 'Algumas linhas por dia. O Belluh lembra-se, planeia e avisa-vos aos dois.',
  },
};
export default t;
