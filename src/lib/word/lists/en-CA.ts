// The words nobody can say, in Canada, in English (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '12-26': ['sale', 'You don’t need another toaster.', '“Why is the mall so full?”', '“What’s in the bag?”'],
    '07-01': ['Canada', 'It knows.', '“What’s the long weekend for?”', '“Where are you from?”'],
    '2027-10-11': ['turkey', 'There’ll be enough for a week.', '“What’s in the oven?”', '“What’s for lunch tomorrow?”'],
  },
  words: [
    ['sorry', 'A hard day for the whole country.', 'Bump into them.', '“You’re standing on my foot.”'],
    ['eh', 'Let the sentence end where it ends.', '“Cold out, isn’t it?”', '“Good game last night.”'],
    ['no problem', 'Then why bring one up?', '“Thanks for dinner.”', 'Let them hold the door for you.'],
    ['two hours', 'Everything is, by car.', '“How far is it?”', '“When do we get there?”'],
    ['cold', 'It’s only minus fourteen.', 'Open a window.', '“How is it out there?”'],
    ['toque', 'Point at your head.', '“What are you wearing out?”', '“What should I knit you?”'],
    ['just', 'Ask for it. All of it.', '“What do you need?”', '“Why are you calling?”'],
    ['snow', 'It’s white and it’s everywhere.', '“Look outside.”', '“Why are we late?”'],
    ['hockey', 'Talk about anything else for one evening.', '“What’s on tonight?”', '“Why are they all shouting?”'],
    ['washroom', 'Raise your hand, like in school.', '“Where are you going?”', '“Anything before we leave?”'],
    ['for sure', 'So that’s a maybe.', '“Are we on for Friday?”', '“Could you pick up milk?”'],
    ['shovel', 'Do it. Quietly. At six.', '“It came down all night.”', '“Where’s the car?”'],
    ['cottage', 'Not before the May long weekend.', '“What are we doing this summer?”', '“Where is everybody on Fridays?”'],
    ['beauty', 'It was a parallel park.', '“Check out this sunset.”', 'Park very well.'],
  ],
});
