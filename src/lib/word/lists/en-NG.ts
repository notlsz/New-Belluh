// The words nobody can say, in Nigeria (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  words: [
    ['abeg', 'Ask nicely. In full.', 'Take the last piece of meat.', '“Guess what I heard.”'],
    ['wahala', 'Say what the matter is.', '“How’s everything?”', '“Why are you frowning?”'],
    ['traffic', 'Everybody knows.', '“Why are you late?”', '“How was the drive?”'],
    ['I’m coming', 'You’re walking away.', '“Where are you going?”', '“Food is ready.”'],
    ['sha', 'The sentence ended one word ago.', '“Did you like it?”', '“So, are you going?”'],
    ['how far', 'Say hello like a newsreader.', 'Walk in.', 'Call them.'],
    ['jollof', 'And don’t bring up Ghana.', '“What’s for lunch?”', '“Whose is better?”'],
    ['light', 'They’ve taken it. Everybody can see.', 'Switch off the lamp.', '“Why is it so hot in here?”'],
    ['network', 'Say you weren’t listening.', 'Call them and speak softly.', '“Can you hear me?”'],
    ['abi', 'Ask like you know the answer.', '“We’re late.”', '“It’s tomorrow.”'],
    ['owambe', 'It’s a party. Dress like it.', '“What are you doing on Saturday?”', '“Why are you dressed like that?”'],
    ['no vex', 'Say what you did.', '“You didn’t call me back.”', 'Frown at them.'],
  ],
});
