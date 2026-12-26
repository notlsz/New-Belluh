// The words nobody can say, in the Philippines, in the English people mix there (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '09-01': ['Christmas', 'It’s September. It’s started.', '“What’s that song in the mall?”', '“How many days left?”'],
    '12-24': ['lechon', 'It’s looking at you.', '“What smells so good?”', '“What’s on the table?”'],
  },
  words: [
    ['kahit ano', 'Pick one. Out loud.', '“What are you craving?”', '“What movie do you want?”'],
    ['on the way', 'You’re still in the shower.', '“Where are you na?”', '“Are you close?”'],
    ['traffic', 'Everybody knows.', '“Why are you late?”', '“How was the trip?”'],
    ['charot', 'So, were you joking?', '“Do you miss me?”', '“Are you serious?”'],
    ['bahala na', 'Make a plan. A small one.', '“What are we doing on Saturday?”', '“What if it rains?”'],
    ['kilig', 'Hold still. They’ll see it.', 'Take their hand without warning.', '“Why are you smiling?”'],
    ['sayang', 'Let it go. Eat the last one.', '“They’re sold out.”', 'Leave one lumpia on the plate.'],
    ['sana all', 'Be happy for them. Quietly.', '“They got engaged.”', '“I’m off tomorrow.”'],
    ['hala', 'Whatever it is, breathe.', 'Gasp at your phone.', '“Where did you put the tickets?”'],
    ['diba', 'Ask like you aren’t sure.', '“It was good.”', '“I told them on Monday.”'],
    ['pasalubong', 'Bring it. Don’t announce it.', '“What’s in the bag?”', '“I’m back!”'],
    ['merienda', 'It’s four o’clock. Just bring it.', '“Are you hungry?”', '“What time is it?”'],
    ['seen', 'They know you read it.', '“Did you get my message?”', '“Why didn’t you reply?”'],
    ['rice', 'There’s always more.', '“What are we missing?”', '“Extra what?”'],
    ['selfie', 'Just hold up the phone.', '“Look at that sunset.”', 'Gather everybody.'],
    ['besh', 'They have a name.', '“Who are you texting?”', 'Tell them some news.'],
  ],
});
