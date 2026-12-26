// The words nobody can say, in Ireland (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '12-26': ['leftovers', 'It’s all sandwiches from here.', '“What’s for dinner?”', 'Open the fridge and stare.'],
    '03-17': ['shamrock', 'Wear it. Don’t mention it.', '“What’s that on your jacket?”', '“Why is everything green?”'],
  },
  words: [
    ['grand', 'It never is.', '“How are things?”', '“Was the food nice?”'],
    ['bye', 'You normally say it nine times.', 'Ring them.', 'Put your coat on and stand at the door.'],
    ['sure look', 'That’s not a sentence.', '“It’s raining again.”', '“What can you do?”'],
    ['tea', 'You’ll be offered some within the hour.', 'Fill the kettle, then leave the room.', '“What can I get you?”'],
    ['craic', 'Go and have some instead.', '“Any news?”', '“How was last night?”'],
    ['c’mere', 'They’re right beside you.', 'Stand at the far end of the room.', 'Have news, and keep it to yourself.'],
    ['now', 'Put the plate down in silence.', '“Is dinner ready?”', 'Wait for them to hand you something.'],
    ['the immersion', 'You left it on. Say nothing.', '“Is there hot water?”', '“Did we forget something?”'],
    ['notions', 'Have them quietly.', '“Shall we get the oysters?”', 'Order something with oat milk.'],
    ['giving out', 'Say what’s wrong. Once.', '“What did they say to you?”', 'Leave every light on.'],
    ['I will, yeah', 'Everybody knows what that means.', '“Will you hang the washing out?”', '“Are you going running tomorrow?”'],
    ['soft day', 'It’s raining. Call it that.', 'Look out of the window.', '“Do I need a jacket?”'],
    ['deadly', 'Just say it was good.', '“How was the gig?”', '“I got us tickets.”'],
    ['banjaxed', 'It’s broken. Try to stay whole.', 'Hand them something that doesn’t work.', '“Is the printer working?”'],
    ['go on', 'They’ll have a second one without being asked.', 'Refuse a biscuit.', '“I couldn’t eat another thing.”'],
    ['class', 'It was only a sandwich.', '“How was it?”', '“Look what I found.”'],
    ['at all', 'The sentence was finished.', '“Are you cold?”', '“Did you sleep?”'],
    ['sorry', 'You even say it to doors.', 'Stand exactly where they want to walk.', '“Is this seat taken?”'],
  ],
});
