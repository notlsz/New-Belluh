// The words nobody can say, in New Zealand (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '12-25': ['pavlova', 'Don’t start on where it’s from.', '“What’s for dessert?”', '“Who invented it?”'],
    '12-26': ['bach', 'The small place by the sea. Nobody say it.', '“Where is everybody?”', '“Where are you for New Year?”'],
  },
  words: [
    ['sweet as', 'As what?', '“See you at seven?”', '“I’ll bring the chips.”'],
    ['yeah, nah', 'Which one is it?', '“Do you want to go on Saturday?”', '“Did you like it?”'],
    ['no worries', 'You had a few.', '“Thanks for picking me up.”', '“Could you grab the milk?”'],
    ['heaps', 'Count them.', '“Did you have fun?”', '“Are there any left?”'],
    ['chur', 'Say thanks in two words.', '“Here you go.”', 'Let them go first.'],
    ['jandals', 'Point at your feet.', '“What are you wearing to the beach?”', '“Where did you leave your shoes?”'],
    ['tramping', 'Just start walking.', '“What are we doing this weekend?”', '“Why the boots?”'],
    ['windy', 'You’re holding on to a lamp post. They can tell.', '“How is it out there?”', '“What happened to the washing?”'],
    ['eh', 'Let a statement be a statement.', '“Good game.”', '“Nice day for it.”'],
    ['munted', 'It’s broken. Say that.', 'Hand them something that doesn’t work.', '“Is the car okay?”'],
    ['keen', 'Be excited in a full sentence.', '“Movie tonight?”', '“Want to come on Saturday?”'],
    ['mate', 'They have a name.', 'Hold the door for them.', 'Get their attention from behind.'],
    ['dairy', 'It’s the shop on the corner.', '“Where did you get that?”', '“We’re out of milk.”'],
  ],
});
