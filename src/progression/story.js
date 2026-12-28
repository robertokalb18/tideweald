// v20: the story, told in scenes. Each chapter opens with a few lines of talk over the map; this file holds the words
// and nothing else. A leaf: it imports nothing and changes nothing. docs/STORY.md has the plot in one page, with what
// each person knows and when.
//
// A line is [who, text], or [who, text, 'glad'] (small Una has a grin and a grave face; faceAt picks the portrait);
// `who` is a key of CAST, or null for the teller. A line may also be a function of the facts
// (storyFacts) that returns a line, a list of lines or null, so that the choices a player made come back later.

export const CAST = {
  thora: { name: 'Thora', role: 'who leads the haven', face: 0 },
  ivar: { name: 'Ivar', role: 'forester, Orm’s brother', face: 1 },
  astrid: { name: 'Astrid', role: 'skipper of the Wayfarer', face: 2 },
  hallvard: { name: 'Hallvard Red-Sail', role: 'jarl of the Red Isle', face: 3 },
  hild: { name: 'Old Hild', role: 'who keeps a lamp', face: 4 },
  una: { name: 'Una', role: 'who asks questions', face: 5 },
  unaGrown: { name: 'Una', role: 'captain of the watch', face: 6 },
  colman: { name: 'Brother Colman', role: 'hermit, keeper of hens', face: 7 },
  runa: { name: 'Runa', role: 'who came in a skiff', face: 8 },
};

/** The portrait of a person at a moment of the story: people grow up, grow old and take their helmets off. */
export function faceAt(who, chapter, mood) {
  if (who === 'una' && mood !== 'glad') return 9;
  if (who === 'hallvard' && chapter >= 35) return 10;
  if (who === 'thora' && chapter >= 40) return 11;
  return CAST[who].face;
}
/** What the scenes may ask about the island. */
export function storyFacts(w) {
  const s = w.story,
    choice = (id) => s.decisions?.find((d) => d.id === id)?.choice,
    tale = (id) => s.tales?.find((t) => t.id === id)?.choice;
  return {
    missed: s.missed ?? 0,
    deadline: s.convoyDay,
    choice,
    tale,
    raids: w.frontier?.raidsRepelled ?? 0,
    ship: tale('ship') === 'b' ? 'Sea-Stag' : 'Hild',
  };
}
const when = (test, a, b = null) => (f) => (test(f) ? a : b);

// `at` is where the map looks while the scene is played (placeOf in ui/story-scene.js); `hour` is the light it is played
// in, when that is not the island's own; `ships` what lies on the river meanwhile (sceneShips in render/camp.js).
export const SCENES = [
  // Act 1. The crossing
  {
    at: 'camp',
    lines: [
      [null, 'Summer, 985. Twenty-five ships follow Erik the Red west from Iceland. On the ninth night the gale comes.'],
      [null, 'By morning there are six sails in sight. By evening there are two. One of them runs aground on an island no saga names.'],
      ['thora', 'Everyone off who can walk. Get the children to the fire. Una, stay where I can see you.'],
      ['una', 'Is this Greenland?'],
      ['ivar', 'No. It has trees.'],
      ['thora', 'Astrid is out there in the Wayfarer with six families, and she will not risk the bank until there is food on it. So: a field first. Barley, near the water.'],
      ['hild', 'Not too near. I knew a river as sweet as this one. It took two cows and a barn, and it only wanted a wet spring.'],
    ],
  },
  {
    at: 'beam',
    lines: [
      ['ivar', 'You brought the beam.'],
      ['thora', 'Orm had it half carved when Erik’s call came. I could not burn it, and I could not leave it.'],
      ['ivar', 'My brother never finished a thing he loved. He said it was bad luck.'],
      ['thora', 'He will finish it when the Sea-Stag comes in.'],
      ['ivar', 'Then it will want a hall to go into, and a hall wants a wood that is still standing. I plant before I cut, Thora. Three trees. Humour me.'],
    ],
  },
  {
    at: 'bank',
    lines: [
      ['una', 'Old Hild has put a lamp on the river bank. She says it’s for Halli.'],
      ['thora', 'Her son. He sailed with Orm. He rows the third bench on the Sea-Stag.'],
      ['una', 'Is he coming?'],
      ['thora', 'Hold this post straight for me, Una.'],
      ['ivar', 'There’s a sail to the south. Only the one. It’s Astrid, keeping her distance.'],
      ['thora', 'Then give her something to steer for. Three longhouses, and a place to trade between them. People who trade stop asking when they are going home.'],
    ],
  },
  {
    at: 'bank',
    ships: 'wayfarer',
    hour: 19.5,
    lines: [
      ['astrid', 'Thora! I have six families on salt fish and rainwater, and a hull that weeps. Give me a day!'],
      (f) => ['thora', `Day ${f.deadline}. Can you hold them until then?`],
      ['astrid', 'Until then. After that I lose a family every time I turn back. They keep looking east, and I cannot make them stop.'],
      ['thora', 'You were nearest him that night. Did you see what became of the Sea-Stag?'],
      ['astrid', 'It was dark, Thora. It was very dark. Get your stores in.'],
    ],
  },
  // Act 2. The first hearths
  {
    at: 'camp',
    lines: [
      when((f) => f.missed > 0,
        [null, 'The Wayfarer comes in with empty benches. Nobody says the names of the families who went east.'],
        [null, 'The Wayfarer comes in with every bench full. Somebody laughs, for the first time since the gale.']),
      when((f) => f.missed > 0, ['astrid', 'That is everyone who would wait.'], ['astrid', 'That is all of them.']),
      ['thora', 'All but the Sea-Stag.'],
      [null, 'Astrid looks at the river, and does not answer.'],
      ['ivar', 'Every mouth here eats from today. A granary, then, before anything with a prettier roof.'],
      ['astrid', 'And beds for a watch. We passed red sails, two days south. They did not hail us. They counted us.'],
    ],
  },
  {
    at: 'bank',
    ships: 'fleet',
    lines: [
      ['astrid', 'Red sails again, at the river mouth, before it was light. Three ships.'],
      ['thora', 'Whose?'],
      ['astrid', 'Nobody can say. Men off wrecks. Men with no land. They take the grain first and the silver second.'],
      ['ivar', 'Grain first. Then they’re hungry.'],
      ['thora', 'So shall we be, if we let them. Put a tower where it can see the bend. And the council has to settle what we do about the nights.'],
    ],
  },
  {
    at: 'fields',
    lines: [
      ['hild', 'Flail, toss, sweep. My Halli could clear a floor by noon, and sing the whole time. Badly.'],
      ['una', 'What does he look like?'],
      ['hild', 'Like trouble. He has his father’s helmet, and it comes down over his eyes.'],
      ['ivar', 'One good floor for the whole valley, then, and no singing. And these go in the ground beside it.'],
      ['una', 'Pips?', 'glad'],
      ['ivar', 'Apple. Orm was eating it the morning we sailed. He spat them at me, and I kept them out of spite.'],
    ],
  },
  {
    at: 'bank',
    ships: 'skiff',
    lines: [
      [null, 'A skiff comes up the river without a sail. There is a young woman at the oars, and a small boy asleep against her knees.'],
      ['runa', 'We can work. He doesn’t eat much. We came off a wreck.'],
      ['ivar', 'What wreck? There’s been no wind for a week.'],
      ['runa', 'An old one.'],
      ['astrid', 'You’re safe here. I’m Astrid.'],
      [null, 'The girl’s hand goes still on the bread.'],
      ['thora', 'I was cold on this bank once, and nobody asked whose daughter I was. Make room. And train two for the watch, so that nobody who sleeps here has to listen for oars.'],
    ],
  },
  // Act 3. Sails on the horizon
  {
    at: 'wood',
    lines: [
      ['runa', 'You leave trees standing.'],
      ['ivar', 'And where you come from they don’t?'],
      ['runa', 'There were forty on the whole island. We burned them the first winter. The second winter we burned a ship.'],
      ['ivar', 'What island is that?'],
      ['runa', 'It hasn’t got a name either.'],
      ['ivar', 'Then here is the only law I care about. Nobody cuts without planting, and never all of one kind. I want it said aloud, at the Thing stone, with witnesses.'],
    ],
  },
  {
    at: 'bank',
    lines: [
      ['ivar', 'All spring that river took things from me. It’s time it carried something back.'],
      ['una', 'Runa says they had no river where she lived. They caught the rain in a sail.'],
      ['ivar', 'What colour of sail?'],
      ['una', 'She didn’t say. She looked at the floor.'],
      ['thora', 'Leave the girl be, Ivar. Build your wheel. And settle this business of weirs, before the fish go by and settle it for us.'],
    ],
  },
  {
    at: 'harbor',
    lines: [
      ['astrid', 'A boat’s in from the western banks. They saw fires on an island out there. People, Thora. Off our own fleet, from the way they shouted.'],
      ['thora', 'What did they shout?'],
      ['astrid', 'A name. The wind had it.'],
      ['thora', 'What name?'],
      ['astrid', 'I said the wind had it. Look to the docks and the river. If they come in, they’ll come in hungry.'],
      [null, 'She has never before walked away from a question of Thora’s.'],
    ],
  },
  {
    at: 'harbor',
    ships: 'red',
    lines: [
      [null, 'A red-sailed ship lies off the bank at first light. One man wades ashore with no weapon and stands a rune-stick in the sand.'],
      ['astrid', 'It’s a demand. One part in three of everything that passes the harbor. To their jarl.'],
      ['thora', 'Read me the rest.'],
      ['astrid', 'That is the rest.'],
      ['una', 'No, it isn’t. I can read those. It says: To Astrid, who keeps her course.'],
      ['thora', 'What does he mean by that?'],
      ['astrid', 'That he’s heard of me. Half the sea has. We pay nothing, Thora. Give me a real harbor and a wall behind it.'],
    ],
  },
  // Act 4. The broken coast
  {
    at: 'fields',
    lines: [
      [null, 'Astrid comes home with seed from the south, and with a man she found living on a rock with a book and eleven hens.'],
      ['colman', 'Twelve. One was shy.'],
      ['ivar', 'What does a man eat on a rock?'],
      ['colman', 'Kale. You build a wall, do you see, and the stone remembers the sun all night, and the kale is none the wiser. I’ll show you. I ask only for a corner, and quiet in the mornings.'],
      ['una', 'What’s that one called?'],
      ['colman', 'That is the Abbess. Do not get between her and a worm.'],
    ],
  },
  {
    at: 'fields',
    lines: [
      ['una', 'There’s blossom all over the apples, and hardly any apples.'],
      ['colman', 'And no bees. Somebody must carry the one to make the other, child. The Lord gave that work to the smallest, for they complain the least.'],
      ['una', 'Runa’s boy catches butterflies. Then he lets them go. He says it’s bad luck to keep a thing that’s trying to leave.'],
      ['ivar', 'That’s an odd thing for a boy to say. Who taught him that?'],
      ['una', 'A man called Orm.'],
      [null, 'Ivar puts down the spade.'],
    ],
  },
  {
    at: 'wreck',
    lines: [
      ['thora', 'Runa. Your boy knows my husband’s name.'],
      ['runa', 'There’s an Orm on every ship.'],
      ['thora', 'There’s a wreck in the bay this morning. A trader. She’d been patched, out west, with somebody else’s planking. Look at it.'],
      [null, 'It is carved. The beast on it has four toes, like the beast on the beam.'],
      ['runa', 'He was alive, that first winter. Ask her. Ask Astrid why nobody came.'],
      ['astrid', 'The wreck’s casks are split, and there’s tar running down the meadow to the river. That first, or we lose the grazing. Then I’ll tell you. I swear it, Thora.'],
    ],
  },
  {
    at: 'light',
    hour: 20.6,
    lines: [
      ['astrid', 'The ninth night. There was a fire on a headland, away to the west. A big one. The kind you light to be seen.'],
      ['astrid', 'I had six families in the bilge and a cracked yard. If I turned, I might bring off thirty more. Or drown everyone I had. I kept my course.'],
      ['thora', 'You told me it was dark.'],
      ['astrid', 'It was. That’s how I saw it.'],
      [null, 'Nobody speaks. After a while Hild gets up and goes out to her lamp.'],
      ['thora', 'I would have given the same order. I’ll forgive you for it, but not today.'],
      ['thora', 'Today you will build me a fire, on the highest ground we have. And nobody at sea will ever look at it and wonder whether we are coming.'],
    ],
  },
  // Act 5. The northern covenant
  {
    at: 'hall',
    hour: 21.2,
    lines: [
      ['runa', 'We call it the Red Isle. It’s rock, and birds. Five ships broke on it, and ninety of us walked ashore. Orm shared out the food. He cut it smaller and smaller, and he cut his own the smallest.'],
      ['thora', 'And this jarl?'],
      ['runa', 'There was no jarl then. There was a boy off the third bench. After Orm, somebody had to say who ate. He dyed the Sea-Stag’s sail with madder, so that we’d never again be a ship nobody saw.'],
      ['thora', '“After Orm.”'],
      [null, 'It is the only thing she says all evening.'],
      when((f) => f.tale('crusts') === 'a', ['runa', 'You knew about the bread under my bed. All this time. You never said a word.']),
      ['colman', 'If one soul on those ships could have read the sky that night, they’d have found this river. Teach the children to read it. It’s no comfort, I know. It’s only what there is to do.'],
    ],
  },
  {
    at: 'fields',
    lines: [
      ['ivar', 'No rain for four days, by Colman’s reckoning and by my knee. Water first. Talk after.'],
      ['una', 'Thora hasn’t looked at the beam. Not once.'],
      ['ivar', 'He left it half done, and now it will always be half done. Some people are like that, Una. You go on reaching for the other half.'],
      ['thora', 'I can hear you both. Where do you want the ditch?'],
    ],
  },
  {
    at: 'market',
    lines: [
      ['astrid', 'Three crews from the gale have farms to the south. They want to trade with us, and to swear help in a bad year. I told them what I did.'],
      ['thora', 'You didn’t have to.'],
      ['astrid', 'I thought they should know it before they shook my hand.'],
      ['thora', 'And?'],
      ['astrid', 'Two of them shook it.'],
      ['thora', 'That’s more than I’d have wagered. You have the scales, Astrid. Settle the trading law.'],
    ],
  },
  {
    at: 'beam',
    hour: 18.6,
    lines: [
      ['hild', 'What do they call him, this jarl? Nobody will say it in front of me. You all go quiet, like cows.'],
      ['runa', 'Hallvard. Hallvard Red-Sail.'],
      ['hild', 'Big helmet. Sings.'],
      ['runa', 'He doesn’t sing.'],
      [null, 'The old woman sits down on the end of the beam. After a time she lays her hand flat on the carving.'],
      ['hild', 'Put this up. Put it up high. I want a roof here big enough for my son to be ashamed under.'],
      ['thora', 'It isn’t finished.'],
      ['ivar', 'Nor are we. Lift.'],
    ],
  },
  // Act 6. A home for generations
  {
    at: 'wood',
    lines: [
      ['una', 'If Halli’s the jarl, why does he steal from his own mother?'],
      ['hild', 'He doesn’t know I’m here, little one. He thinks this is Astrid’s town.'],
      ['una', 'Somebody should tell him.'],
      ['hild', 'I do. Every night. He was never a boy who looked where you pointed.'],
      ['ivar', 'On that rock they ate everything that moved, and then there was nothing that moved. I’d like us to try it the other way.'],
      ['colman', 'Leave a corner for the useless creatures. You’ll find in time that they were holding up the roof.'],
    ],
  },
  {
    at: 'light',
    hour: 19.4,
    lines: [
      ['astrid', 'Look at the gulls. All of them inland, and sitting down. Four days of it, and a tide behind.'],
      ['runa', 'There are ships out there. Red ones. They’ll be caught against the bar.'],
      ['thora', 'How many men?'],
      ['runa', 'Forty. Fifty.'],
      ['ivar', 'Then let the sea have them. They’d burn us in our beds.'],
      ['astrid', 'The fire stays lit, Ivar. Every night, whoever’s sail it is. I’ve kept my course once.'],
    ],
  },
  {
    at: 'hall',
    lines: [
      [null, 'Nineteen men come up the beach alive, steering by the fire-tower. They sit in the Thing hall with their backs against the wall and eat without looking up.'],
      ['thora', 'How many of you at home?'],
      [null, '“Sixty,” says the eldest. “It’ll be fewer now.”'],
      ['ivar', 'Feed them, and they’ll be back in spring with axes.'],
      ['thora', 'They may. Load the grain all the same. Somebody lit a fire once and watched a sail go by. I won’t be that sail.'],
      ['hild', 'Wait. If you’re going there. Give him these.'],
    ],
  },
  {
    at: 'bank',
    hour: 20.8,
    lines: [
      ['hild', 'Did they take the parcel?'],
      ['una', 'They took everything, Hild. The grain, and the salt. And your mittens.'],
      ['hild', 'Good. He loses them.'],
      [null, 'She does not come in from the bank that night. Una finds her in the morning, sitting straight up, like somebody listening for oars. The lamp is still burning.'],
      when((f) => f.tale('lamp') === 'b', [null, 'There is butter in it. She had been feeding it her own.']),
      ['una', 'Who’s going to keep it now?'],
      ['thora', 'You are. We all are. And Ivar will raise a hof on this shore, so there is somewhere to say her name.'],
    ],
  },
  // Act 7. Beyond the old shore
  {
    at: 'valley',
    lines: [
      ['una', 'I went right over the second ridge! There’s a whole valley in there, and nobody’s in it.', 'glad'],
      ['thora', 'You went alone?'],
      ['una', 'I had a spear.'],
      ['ivar', 'She’s right about the ground. Black to the elbow.'],
      ['thora', 'Then we’ll go in. Slowly. Nobody settles that valley without full stores at their back and a way home.'],
      ['una', 'I’ll show you the way. I left marks.', 'glad'],
    ],
  },
  {
    at: 'bank',
    lines: [
      ['una', 'Somebody’s left a parcel at the river mouth. It’s wrapped in red wool.'],
      [null, 'There is a mitten in it. One.'],
      ['ivar', 'What sort of a message is that?'],
      ['thora', 'He kept the other.'],
      [null, 'For a time there is only the river.'],
      ['ivar', 'Roads. I came to talk about roads. The carts are in to the axle, and the valley’s no use to anyone if you have to swim there.'],
    ],
  },
  {
    at: 'fields',
    lines: [
      ['thora', 'The valley has its ground cleared, and the first crop will be late. First crops are.'],
      ['colman', 'Runa’s baking for them. She measures every loaf. She can’t help it.'],
      ['runa', 'Orm cut the bread with a cord, so it’d be fair. I took it with me. It should be yours.'],
      [null, 'Thora runs it through her fingers. There are nine knots, for nine children.'],
      ['thora', 'Keep it. Use it. Only, Runa: here you may cut them bigger.'],
    ],
  },
  {
    at: 'market',
    lines: [
      ['astrid', 'Coast and valley have been shouting about grain since breakfast. I’ve sailed with worse, but they were drunk.'],
      ['thora', 'What do they want?'],
      ['astrid', 'The valley wants its own lofts. The coast wants one great store. They’re both afraid of the same winter.'],
      ['una', 'What did they do on the Red Isle?'],
      ['runa', 'One store, and one man with the key. It’s a good way. While the man is Orm.'],
    ],
  },
  // Act 8. The hungry winter
  {
    at: 'fields',
    lines: [
      ['ivar', 'The geese went over early. I don’t care for it.'],
      ['colman', 'Nor do the hens, and they have never been wrong about anything but me.'],
      ['thora', 'No harvest feast, then. It goes in the loft. They can curse me at midwinter with their mouths full.'],
    ],
  },
  {
    at: 'bank',
    hour: 19.6,
    lines: [
      ['una', 'There’s a boat frozen in below the bend! They’re walking. There are women, and little ones. They’re off the Red Isle!'],
      ['thora', 'How many?'],
      ['una', 'Eleven. One of them’s called Una too.'],
      ['runa', 'If the mothers are leaving him, there’s nothing left in the store.'],
      ['thora', 'Then light every hearth we have. Let them see it from the ice. Let them see it before they can count us.'],
    ],
  },
  {
    at: 'wood',
    lines: [
      ['ivar', 'There’s a shipbuilder at the landing. He’ll give iron saws for timber. Good ones. He wants a great deal of timber.'],
      ['thora', 'What’s he building?'],
      ['ivar', 'Long. Narrow. In a hurry. We both know who buys those.'],
      ['astrid', 'If he doesn’t get it here, he’ll get it from the next wood.'],
      ['ivar', 'That’s what every axe says.'],
    ],
  },
  {
    at: 'hall',
    hour: 22,
    lines: [
      ['runa', 'You’ve never asked me how it ended.'],
      ['thora', 'No.'],
      ['runa', 'There were nine children on the rock. He told us he’d eaten already. He told us that for twenty days. It was Halli who found him.'],
      [null, 'The fire has burned low. Thora gets up and puts a log on it, and then another.'],
      ['thora', 'There are families on the windward shore with no roof. Bring them in. All of them.'],
      ['thora', 'And hear me. Nobody in this place is ever to say that they have eaten already.'],
    ],
  },
  // Act 9. The Red Sail blockade
  {
    at: 'harbor',
    ships: 'fleet',
    lines: [
      [null, 'He comes himself this time, with eleven ships, and lies just out of bowshot.'],
      ['hallvard', 'You have my people in there! Women, and children. I want them back, and a toll for the trouble.'],
      ['thora', 'They walked here, Hallvard. Over the ice.'],
      ['hallvard', 'I fed them when nobody came!'],
      ['thora', 'I know who fed them. I was married to him.'],
      [null, 'Along eleven ships, nobody rows.'],
      ['hallvard', 'A toll, or the harbor. Choose.'],
    ],
  },
  {
    at: 'harbor',
    ships: 'red',
    hour: 19.4,
    lines: [
      when((f) => f.choice('redsail') === 'b',
        ['astrid', 'So we pay. It sticks in my throat. But traders can count, and they like a quiet sea.'],
        ['astrid', 'So it’s walls. Good. Now I have to talk traders into a harbor with that many spears on it.']),
      ['astrid', 'He didn’t know you were here, Thora. I watched him. All these years he thought he was robbing me.'],
      ['una', 'Does he know about Hild?'],
      ['astrid', 'He asked. After the others had turned about. He shouted across the water: who keeps the lamp?'],
      ['una', 'What did you say?'],
      ['astrid', 'I said, come and see.'],
      when((f) => f.tale('sail') === 'b', ['una', 'He’s got the piece of sail. It was on his mast. The bit that isn’t red.']),
    ],
  },
  {
    at: 'light',
    hour: 21,
    lines: [
      ['runa', 'That isn’t him out there. It’s his captains. Skeggi, and the ones who came late and were never hungry. They’re tired of a jarl who sits and looks at a light.'],
      ['thora', 'Does it matter to the wall who is climbing it?'],
      ['una', 'It matters to me. I want to know who I’m hitting.'],
      ['thora', 'You are hitting nobody. You are carrying water.'],
      ['una', 'For now.'],
    ],
  },
  {
    at: 'harbor',
    ships: 'red',
    lines: [
      [null, 'One ship, with no shields on the rail. Hallvard stands in the bow, his helmet under his arm. He is younger than anyone had thought.'],
      ['hallvard', 'No toll. No raids, while I can hold them. It’s what I have to offer. It may not be much.'],
      when((f) => f.tale('boy') === 'a', ['hallvard', 'You sent a boy home to me with his leg mended. I haven’t slept well since.']),
      when((f) => f.tale('names') === 'a', ['hallvard', 'My name is on your stone. With the drowned.']),
      ['astrid', 'You know what I did.'],
      ['hallvard', 'I know. It was I who lit it.'],
      [null, 'It is Astrid who looks away first.'],
      ['astrid', 'There’s a shore south of you with nothing in its boats. We’re sending grain. Your ships are faster than mine.'],
      ['hallvard', 'You’d put grain in my ships?'],
      ['thora', 'Orm would have.'],
    ],
  },
  // Act 10. A council of shores
  {
    at: 'hall',
    lines: [
      ['unaGrown', 'Four shores have come, and nobody will sit beside the Red Isle.'],
      ['thora', 'Then you sit there.'],
      ['unaGrown', 'I’ve already put my cloak on the bench.'],
      ['colman', 'And the matter before us is who shall speak: those who know the most, or those with the most to lose. In my experience neither of them listens. But we must have one or the other.'],
    ],
  },
  {
    at: 'mill',
    lines: [
      ['ivar', 'The inland river will turn a second wheel. I’d like to see it before my knees go altogether.'],
      ['runa', 'My boy wants to carve. He’s been at your doorpost.'],
      ['ivar', 'I saw. The beast has five toes.'],
      ['runa', 'Is that wrong?'],
      ['ivar', 'Orm gave them four.'],
      [null, 'He thinks about it for a while.'],
      ['ivar', 'Tell him five is right. It’s his beast.'],
    ],
  },
  {
    at: 'market',
    lines: [
      ['astrid', 'Thirty years I’ve weighed silver with my thumb off the scale, and nobody’s ever thanked me.'],
      ['colman', 'Did you want thanks?'],
      ['astrid', 'I wanted a scale that’d weigh the other thing.'],
      ['colman', 'There isn’t one. You carry it, and you pick up something useful in the other hand. I’m told it helps with the balance.'],
      ['astrid', 'Fair weights in five trading places, then, and people living round every one of them. That’s useful.'],
    ],
  },
  {
    at: 'hall',
    lines: [
      ['unaGrown', 'The Red Isle asks whether it may put in to the common store, as well as take out.'],
      ['thora', 'What have they got?'],
      ['unaGrown', 'Salt. Feathers. Forty pairs of hands.'],
      ['thora', 'Then it isn’t our store any more.'],
      ['unaGrown', 'Is that a no?'],
      ['thora', 'It’s “build it bigger”.'],
    ],
  },
  // Act 11. The year of trial
  {
    at: 'fields',
    lines: [
      ['ivar', 'Three wells dry since the new moon. I’ve never seen that river show its stones before.'],
      ['colman', 'On my rock I’d have called it a judgement. Here I think it’s a dry summer.'],
      ['unaGrown', 'There are no wells at all on the Red Isle.'],
      ['thora', 'Send casks with the next boat. And let us settle whose water this is, before somebody settles it with a spade.'],
    ],
  },
  {
    at: 'harbor',
    hour: 21,
    lines: [
      ['astrid', 'Half the quay is in the bay, and the other half is thinking about it.'],
      ['unaGrown', 'Hallvard put in ahead of the storm. He asked for rivets.'],
      ['astrid', 'Did you give him any?'],
      ['unaGrown', 'I gave him a hammer. He mended the quay for three days and never said a word. At night he sat on the bank, by the lamp. He thought nobody saw.'],
      ['astrid', 'And who did?'],
      ['unaGrown', 'Everybody. We all went to bed early.'],
    ],
  },
  {
    at: 'hall',
    lines: [
      ['thora', 'No feast this year. We count what is left when everyone has eaten, and that is the only number I want to hear.'],
      ['runa', 'Skeggi’s taken the key to the store on the Red Isle. He feeds the men who’ll fight for him.'],
      ['thora', 'And Hallvard?'],
      ['runa', 'He has four ships that still answer him. Skeggi has the rest.'],
      ['colman', 'Hunger is a poor sort of jarl. It never holds a Thing.'],
    ],
  },
  {
    at: 'light',
    lines: [
      ['unaGrown', 'The guard I’m swearing in today was born here. She’s never been seasick in her life.'],
      ['astrid', 'Then swear her in quickly. Skeggi has burned two farms on the south shore, and he did it under red sails, so that everyone will say it was Hallvard.'],
      ['thora', 'Was it?'],
      ['astrid', 'Hallvard was mending my quay.'],
      ['unaGrown', 'Then every district gets a watch of its own. Nobody on this island lights a fire and waits.'],
    ],
  },
  // Act 12. The living realm
  {
    at: 'wood',
    lines: [
      ['unaGrown', 'You planted these before you cut anything. I held the bucket.'],
      ['ivar', 'You held it upside down.'],
      ['unaGrown', 'You can’t see through them now.'],
      ['ivar', 'I only did it to keep my hands busy. It turns out that’s how you make a forest.'],
      ['colman', 'The council would have it as law: no family may own the river, or the last meadow. It was carried by every voice. The hens abstained.'],
    ],
  },
  {
    at: 'harbor',
    lines: [
      [null, 'A letter comes, on good calfskin, from Brattahlid in Greenland.'],
      ['astrid', 'It’s Erik’s people. Fourteen ships got through. They thought the rest of us were at the bottom.'],
      ['thora', 'What do they want?'],
      ['astrid', 'There’s land farther west. They want ships for it, and people who know how to begin.'],
      ['unaGrown', 'We know how to begin.'],
      ['astrid', 'I’m too old for it. I would like to be asked twice, though.'],
    ],
  },
  {
    at: 'bank',
    hour: 19,
    lines: [
      ['unaGrown', 'I’ve put my name down. For the west.'],
      ['thora', 'I know. You’ve packed my good kettle.'],
      ['unaGrown', 'Are you angry?'],
      ['thora', 'I’m counting. It’s what I do instead. A second hof. Beds for eight score. Stores that will outlast me.'],
      ['thora', 'I won’t leave you an island that needs me, Una. That’s all I ever wanted to build.'],
      ['runa', 'Skeggi’s calling in everything that floats. He means to finish it before the ships sail.'],
    ],
  },
  {
    at: 'harbor',
    ships: 'fleet',
    lines: [
      [null, 'Red sails, from one side of the bay to the other. In front of them, alone, comes one ship with a bare mast, rowing hard.'],
      ['unaGrown', 'Hold! Hold your arrows! He’s cut it down. He’s cut down his own sail!'],
      ['hallvard', 'Skeggi’s behind me with all the rest. I’ve four crews, and nothing red left to my name. I’d like to stand on this side.'],
      ['thora', 'Why?'],
      ['hallvard', 'There’s a light on your bank. I told my men it was a star. I’ve been steering by it for years.'],
      ['thora', 'There’s a place in the shield wall. Third from the left. It’s been empty a while.'],
    ],
  },
];

// Played when the forty-eighth chapter is done, before the covenant is sworn.
export const EPILOGUE = {
  at: 'bank',
  hour: 20.8,
  lines: [
    [null, 'Skeggi’s ships go out on the ebb, and there are fewer of them than came. By evening there is nobody on the river bank but one man without a shield, and a lamp.'],
    ['hallvard', 'She kept it lit.'],
    ['unaGrown', 'Every night. And then we did.'],
    [null, 'He takes a mitten out of his coat and lays it down beside the light. Una puts the other one next to it.'],
    ['thora', 'Orm’s chisel is still up in the rafters, where he left off. My hands shake. Yours don’t.'],
    [null, 'He works until it is light. The beasts he carves have four toes. The last one he leaves for Runa’s boy, and that one has five.'],
    when((f) => f.tale('cup') === 'a', [null, 'Thora has set a place at the high table, with Orm’s cup at it. Nobody drinks from it. Nobody moves it.']),
    when((f) => f.missed > 0, [null, 'A boat has come in from the east as well. The families who would not wait have heard that there is room.']),
    when((f) => f.choice('legacy') === 'b',
      ['colman', 'The first patient in the new infirmary is a hen. She is expected to live, and to be insufferable.'],
      ['colman', 'The first pupil in the new school is seventy years old. He says he has been meaning to learn to read, but there was the kale to see to.']),
    when((f) => f.tale('oar') === 'a',
      ['astrid', 'I’ve the fire-tower to mind. Somebody has to see to it that you can find your way home.'],
      ['astrid', 'They asked me twice. I said no the first time, for the look of it.']),
    (f) => ['unaGrown', `The ${f.ship} sails west on the morning tide. The first thing aboard her is a beam. It’s new. Nobody’s carved a mark on it yet.`],
  ],
};

/** The lines of a scene for this island: [{ who, text }]. `n` is a chapter from 0; 48 is the epilogue. */
export function sceneLines(w, n) {
  const scene = n === SCENES.length ? EPILOGUE : SCENES[n];
  if (!scene) return [];
  const f = storyFacts(w),
    out = [],
    add = (l) => {
      if (typeof l === 'function') return add(l(f));
      if (!l) return;
      if (Array.isArray(l[0])) return l.forEach(add);
      out.push({ who: l[0], text: l[1], mood: l[2] });
    };
  scene.lines.forEach(add);
  return out;
}
export const scenePlace = (n) => (n === SCENES.length ? EPILOGUE : SCENES[n])?.at;
export const sceneFleet = (n) => SCENES[n]?.ships ?? null;
export const sceneHour = (n) => (n === SCENES.length ? EPILOGUE : SCENES[n])?.hour ?? null;

/** Which scene is still to be played: the chapter's index, or -1. `story.told` counts the scenes already played; saves
 * from before v20 have none, and pick the story up at their next chapter (adoptStory). */
export function sceneDue(w) {
  const s = w.story;
  if (s.mode !== 'campaign' || !s.started || s.told == null) return -1;
  const n = Math.min(s.chapter, SCENES.length);
  return n >= s.told && (n < SCENES.length || s.finale) ? n : -1;
}
export function markTold(w, n) {
  w.story.told = Math.max(n + 1, w.story.told ?? 0);
}
/** A campaign saved before v20: the story goes on from its next chapter. True when it has just been taken up. */
export function adoptStory(w) {
  const s = w.story;
  if (s.mode !== 'campaign' || !s.started || s.told != null) return false;
  s.told = Math.min(s.chapter, SCENES.length) + 1;
  return true;
}
