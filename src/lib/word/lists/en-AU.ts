// The words nobody can say, in Australia (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '12-25': ['prawns', 'Peel. Eat. Repeat.', '“What’s for lunch?”', '“What’s in the esky?”'],
    '12-26': ['cricket', 'It’s on for five days. You can manage one.', '“What are you watching?”', '“Who’s winning?”'],
  },
  words: [
    ['no worries', 'You had a few.', '“Thanks for picking me up.”', '“Could you grab the milk?”'],
    ['yeah, nah', 'Which one is it?', '“Do you want to go on Saturday?”', '“Did you like it?”'],
    ['heaps', 'Count them.', '“Did you have fun?”', '“Are there any left?”'],
    ['reckon', 'Say what you think, not how you think it.', '“What should we do?”', '“Will it rain?”'],
    ['mate', 'They have a name.', 'Hold the door for them.', 'Get their attention from behind.'],
    ['arvo', 'Three more syllables. You’ll live.', '“When’s the barbecue?”', '“What are you doing later today?”'],
    ['too easy', 'Then do it again.', '“Could you send me that?”', '“Thanks for fixing the door.”'],
    ['hot', 'It’s thirty-eight. They know.', 'Open the door and come straight back in.', '“What’s it like outside?”'],
    ['keen', 'Be excited in a full sentence.', '“Movie tonight?”', '“Want to come on Saturday?”'],
    ['beach', 'Point at the towels.', '“What do you want to do on Sunday?”', 'Put sunscreen on and wait.'],
    ['brekkie', 'It’s the most important word of the day.', '“What do you feel like?”', '“Where are we meeting?”'],
    ['far out', 'Find another way to be amazed.', '“Guess how long the drive is.”', '“It’s forty tomorrow.”'],
    ['good on ya', 'Clap. It’s the same.', '“I finished it.”', '“I ran five k.”'],
    ['flat out', 'Then sit down.', '“How’s work?”', '“Got a minute?”'],
    ['avo', 'On toast, in silence.', '“What are you having?”', '“What’s green and never ripe?”'],
    ['sunscreen', 'Put some on their back instead.', '“Ready to go?”', '“Why is your nose white?”'],
    ['traffic', 'It’s a car park. They’re in it too.', '“Why are you late?”', '“How was the drive?”'],
  ],
});
