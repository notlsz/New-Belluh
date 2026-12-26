// The words nobody can say, in Singapore and Malaysia (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '2027-02-05': ['reunion', 'Just pass the fish.', '“Why is everybody here?”', '“What are we eating tonight?”'],
    '2027-02-06': ['ang pow', 'Take it with both hands.', '“What’s in the red envelope?”', '“So, when are you two getting married?”'],
  },
  words: [
    ['can', 'One syllable does all your work.', '“Dinner at seven?”', '“Help me with this?”'],
    ['anything', 'It’s not on the menu.', '“What do you want to eat?”', '“Which one do you prefer?”'],
    ['lah', 'You don’t even hear yourself.', '“Come, we go.”', 'Argue about where to eat.'],
    ['on the way', 'You haven’t left the house.', '“Where are you?”', '“Reach already?”'],
    ['chope', 'Put a packet of tissues on it.', '“Is that seat taken?”', 'Walk into a full food court.'],
    ['paiseh', 'Take the last piece. Look them in the eye.', 'Leave one dumpling on the plate.', '“Sing something for us.”'],
    ['shiok', 'Close your eyes and chew.', '“How’s the laksa?”', 'Turn the aircon on.'],
    ['aiyah', 'Drop something and breathe.', 'Drop a spoon.', '“We just missed the bus.”'],
    ['never mind', 'You do.', '“What did you say?”', '“Shall I go back for it?”'],
    ['queue', 'It’s long. It must be good.', '“Why are those people standing there?”', '“Is it worth it?”'],
    ['aircon', 'Go and stand under it.', '“Why do you have a jacket?”', '“How is it outside?”'],
    ['see first', 'Everybody knows what that means.', '“Are you coming on Saturday?”', '“Shall we book it?”'],
    ['already', 'It’s finished. The sentence as well.', '“Have you eaten?”', '“Did you call them?”'],
    ['then how', 'Then solve it.', '“We forgot the tickets.”', '“It’s raining.”'],
    ['makan', 'Just bring the food.', '“What time is it?”', '“Where are we meeting?”'],
    ['tired', 'Everyone is. Find a better word.', '“How was work?”', '“Shall we go out tonight?”'],
  ],
});
