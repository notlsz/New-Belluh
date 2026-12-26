// The words nobody can say, in India, in the English people mix there (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    // The week before Valentine's has a day for everything
    '02-07': ['rose', 'Hand it over. Say nothing.', '“What’s behind your back?”', '“What day is it?”'],
    '02-08': ['ring', 'It might only be the phone.', '“What’s in your pocket?”', '“What was that sound?”'],
    '02-09': ['chocolate', 'Break it in two.', '“What’s in the box?”', '“What are you craving?”'],
    '02-10': ['teddy', 'It’s soft and it’s yours.', '“What are you holding?”', '“Who took my side of the bed?”'],
    '02-11': ['promise', 'Just do it.', '“You’ll come, won’t you?”', '“Can I believe that?”'],
    '02-12': ['hug', 'Nobody needs the word for it.', 'Open your arms.', '“What do you need right now?”'],
    '02-13': ['kiss', 'Then don’t talk.', 'Point at your cheek.', '“What’s today, again?”'],
    '2027-03-22': ['colour', 'They can see it on you.', '“What happened to your shirt?”', '“What’s in your hand?”'],
    '2027-10-29': ['light', 'Switch one on instead.', '“Why is everything so bright?”', '“What’s all this on the balcony?”'],
  },
  words: [
    ['actually', 'Every sentence you have starts with it.', '“Why are you late?”', '“Tell me about your day.”'],
    ['two minutes', 'Nobody has ever timed them.', '“Are you ready?”', '“When will you be down?”'],
    ['yaar', 'They have a name.', 'Take the last piece.', '“How was office?”'],
    ['traffic', 'Everybody knows.', '“Why are you late?”', '“How was the drive?”'],
    ['on the way', 'You’re still at home.', '“Where have you reached?”', '“How long?”'],
    ['basically', 'Explain it without the preface.', '“What do you do at work?”', '“What’s the film about?”'],
    ['only', 'Everything can end one word earlier.', '“Where are you?”', '“When did you come?”'],
    ['arrey', 'React like a statue.', 'Hide behind the door.', '“Guess who’s getting married.”'],
    ['adjust', 'Move over without announcing it.', 'Sit down where there’s no room.', '“There’s one chair left.”'],
    ['timepass', 'You were doing nothing. Say so.', '“What are you up to?”', '“Why are you on your phone?”'],
    ['wedding', 'It’s only the fourth this month.', '“What are you doing this weekend?”', '“Why do you need new shoes?”'],
    ['pakka', 'Is that a yes or a noise?', '“See you at seven?”', '“Are you sure?”'],
    ['chalo', 'Stand up. That’s the whole message.', '“Shall we go?”', 'Look at your watch.'],
    ['matlab', 'Say it right the first time.', '“What did you mean yesterday?”', '“Explain it again.”'],
    ['jugaad', 'It works. Don’t ask how.', '“How did you fix that?”', '“We don’t have a bottle opener.”'],
    ['tension', 'Don’t take any.', '“Have you started packing?”', '“Your boss is calling.”'],
    ['scene', 'Say “plan”. It’s the same length.', '“What are we doing tonight?”', '“Are the others coming?”'],
    ['same to same', 'Once was enough.', 'Order what they order.', '“Do these two look alike?”'],
    ['cousin', 'Everybody is one. Say who.', '“Who was that?”', '“Whose house are we going to?”'],
    ['what to do', 'Nothing, apparently.', '“It’s raining.”', '“The shop is closed.”'],
    ['na', 'Ask like you’re sure of the answer.', '“We’ll be late.”', '“It’s nice here.”'],
  ],
});
