// The words nobody can say, in Britain (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import en from './en.ts';

export default on(en, {
  dated: {
    '12-26': ['leftovers', 'Nobody has to know what’s in the sandwich.', '“What’s for lunch?”', 'Open the fridge and stare.'],
    '01-25': ['haggis', 'Eat first. Ask later.', '“What are they having in Scotland tonight?”', 'Read them a poem in a terrible accent.'],
    '11-05': ['bonfire', 'Stand near it and point.', '“Why does your coat smell of smoke?”', '“What are we doing tonight?”'],
  },
  words: [
    ['sorry', 'You’ll last eleven minutes.', 'Stand exactly where they want to walk.', '“I think that was my foot.”'],
    ['lovely', 'It covers everything from soup to sunsets.', '“How’s the tea?”', '“I’ve booked us a table.”'],
    ['right', 'Slap your knees and just get up.', '“Shall we get going?”', 'Look at your watch.'],
    ['not bad', 'That’s a rave review.', '“How was your day?”', '“What did you think of dinner?”'],
    ['tea', 'This will be the longest day of your life.', 'Put the kettle on and say nothing.', '“What can I get you?”'],
    ['cheers', 'You weren’t even drinking.', 'Hold the door for them.', 'Pass them anything at all.'],
    ['knackered', 'You slept nine hours.', '“Shall we go out tonight?”', '“How was work?”'],
    ['quite', 'Is that a yes or a no? Nobody knows.', '“Are you hungry?”', '“Did you like the film?”'],
    ['brilliant', 'It was a parking space.', '“I found your keys.”', '“The bus is here.”'],
    ['to be fair', 'Do it without announcing it.', 'Complain about somebody you both know.', '“They’re always late, aren’t they?”'],
    ['weather', 'Twenty-four hours. You can do it.', 'Look out of the window and sigh.', '“Do I need a coat?”'],
    ['fancy', 'Say “want”. It’s allowed.', '“Shall we get a takeaway?”', '“What do you want to do tonight?”'],
    ['could be worse', 'That’s what hope sounds like here.', '“How’s the week going?”', '“It’s raining again.”'],
    ['queue', 'Just stand there. You know how.', '“Why is that taking so long?”', 'Suggest brunch on a Sunday.'],
    ['anyway', 'You’ve been leaving for twenty minutes.', 'Ring them and don’t hang up.', '“So, that’s the whole story.”'],
    ['mate', 'They have a name.', '“Who are you texting?”', 'Hand them the remote.'],
    ['a bit', 'Everything is, apparently.', '“Is it cold in here?”', '“Was that too spicy?”'],
    ['cheeky', 'It’s a pint. It has no personality.', '“Shall we stop for one on the way?”', '“I ordered pudding.”'],
    ['proper', 'It used to mean something.', '“Is that pizza any good?”', '“How cold is it out?”'],
    ['sort of', 'Commit.', '“Are you listening?”', '“Do you know the rules?”'],
    ['gutted', 'Say it like somebody from anywhere else.', '“They’ve sold out.”', '“We lost.”'],
    ['rubbish', 'Say what you’d do instead.', '“What did you think of the ending?”', '“Which bin goes out tomorrow?”'],
    ['alright', 'It was never a question.', 'Walk into the room.', '“How’s the new office?”'],
    ['no worries if not', 'Ask like you mean it.', '“What do you need?”', 'Wait for them to want a favour.'],
  ],
});
