// The words nobody can say, in South Africa (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '09-24': ['braai', 'Light it. Don’t name it.', '“What’s the plan for today?”', '“What should I bring?”'],
    '12-26': ['beach', 'Point at the towels.', '“Where is everybody?”', '“What do you want to do today?”'],
  },
  words: [
    ['just now', 'So, when?', '“When are you leaving?”', '“Did you call them?”'],
    ['shame', 'It covers everything.', 'Show them a baby animal.', '“I burnt my tongue.”'],
    ['lekker', 'Say how it tasted.', '“How’s the food?”', '“How was the weekend?”'],
    ['now now', 'That’s not a time.', '“When will it be ready?”', '“Are you coming?”'],
    ['eish', 'Breathe out. Say nothing.', '“The power’s out.”', '“We’re out of coffee.”'],
    ['robot', 'It’s a traffic light today.', '“Where do I turn?”', '“Why have we stopped?”'],
    ['howzit', 'Say good morning like a newsreader.', 'Walk in.', 'Phone them.'],
    ['load shedding', 'It’s just dark.', 'Switch off a light.', '“Why is it so quiet?”'],
    ['is it', 'You heard it the first time.', '“I saw a leopard once.”', '“They moved to Durban.”'],
    ['yoh', 'Be amazed in silence.', 'Show them something very big.', '“Guess how long I waited.”'],
    ['sharp', 'Say goodbye in a full sentence.', '“See you at six.”', 'Put your jacket on.'],
    ['bakkie', 'It’s a car with a view.', '“How are we moving the couch?”', '“What do they drive?”'],
  ],
});
