// v20: village tales. Small matters that come to the council between chapters: two ways to answer, a small effect, and
// people who remember (story.js and later tales ask what was chosen). Written, not generated: every tale is told once,
// in this order, when the haven is ready for it. A leaf: it imports nothing.
//
// A tale is a choice of the player's, like a council decision: telling one changes the world outside step(), and only
// `story.tales` ([{ id, choice, day }]) is saved. Nothing is random and nothing is hidden: the effect is on the button.
//
//   from   first chapter (counted from 0) it may come in, `to` the last (Hild dies, Una grows up); needs(w) anything else
//   hour   the light it is told in, when that is not the island's own
//   a, b   { say: the button, then: [who, line] or several, do: { gold, food, timber, stone, morale, jarl } }
//          purse: this share of the haven's gold, when that is more than the gold in `do` (rich havens are asked for more)

export const TALE_GAP = 11; // days between tales, at the least

export const TALES = [
  {
    id: 'lamp',
    title: 'Oil for a lamp',
    from: 4,
    to: 22,
    at: 'bank',
    hour: 20.4,
    lines: [
      ['hild', 'The lamp wants oil. It’s only a small lamp.'],
      ['ivar', 'It’s only a small store. That’s food, Hild. We are eating that.'],
      ['hild', 'I don’t need supper every night. At my age it only keeps you awake.'],
    ],
    a: { say: 'Give her the oil', do: { food: -15, morale: 3 }, then: ['hild', 'I’ll tell him it was you. When he comes.'] },
    b: { say: 'The oil is for eating', do: { morale: -2 }, then: [null, 'She nods, and says that is quite right. The lamp is lit that night all the same. Nobody asks with what.'] },
  },
  {
    id: 'pup',
    title: 'A visitor on the bank',
    from: 4,
    to: 30,
    at: 'bank',
    lines: [
      ['una', 'There’s a seal pup on the bank and it’s by itself and it bit me and its name is Egil.', 'glad'],
      ['ivar', 'That’s a good skin.'],
      ['una', 'HIS NAME IS EGIL.'],
    ],
    a: { say: 'Put Egil back in the water', do: { food: 30, morale: 2 }, then: ['una', 'He came back! He brought his whole family. There’s fish jumping everywhere to get away from them.', 'glad'] },
    b: { say: 'It’s a good skin', do: { gold: 45, morale: -3 }, then: ['ivar', 'She hasn’t spoken to me for a week. It’s been very quiet. I don’t like it.'] },
  },
  {
    id: 'dice',
    title: 'A debt at dice',
    from: 5,
    at: 'hall',
    lines: [
      ['astrid', 'Two brothers have diced away their family’s barley for the month. To Ketil. Ketil says a debt’s a debt.'],
      ['thora', 'And the family?'],
      ['astrid', 'The family says a supper’s a supper.'],
    ],
    a: { say: 'The dice go in the river', do: { morale: 3 }, then: ['astrid', 'Ketil fished them out again. I’ve thrown Ketil in after them.'] },
    b: { say: 'A debt is a debt', do: { gold: 40, morale: -2 }, then: ['thora', 'Then the brothers can cut turf until it’s paid. Their mother may eat at my fire.'] },
  },
  {
    id: 'wedding',
    title: 'The first wedding',
    from: 6,
    to: 30,
    at: 'hall',
    lines: [
      ['una', 'Sigrid off the Wayfarer’s going to marry the boy with the ears.', 'glad'],
      ['thora', 'All boys have ears, Una.'],
      ['una', 'You’ll see.', 'glad'],
    ],
    a: { say: 'Feast the whole haven', do: { food: -90, gold: -60, morale: 8 }, then: ['una', 'Told you. When he danced you could feel the wind off them.', 'glad'] },
    b: { say: 'A quiet blessing', do: { morale: 2 }, then: ['thora', 'We’ll feast them double when their first child is walking. Somebody remember that I said so.'] },
  },
  {
    id: 'crusts',
    title: 'Bread under a bed',
    from: 8,
    to: 24,
    at: 'camp',
    lines: [
      ['ivar', 'I know where the bread’s been going. Runa has a month of crusts under her bed. The boy has more in his boots.'],
      ['thora', 'Has anyone gone short?'],
      ['ivar', 'No. That’s not what it is. She counts them. I heard her counting.'],
    ],
    a: { say: 'Say nothing, and bake more', do: { food: -25, morale: 2 }, then: [null, 'By and by the pile stops growing. One day the birds have it all.'] },
    b: { say: 'Ask for it back', do: { food: 20, morale: -2 }, then: ['runa', 'Of course. I should have asked. It won’t happen again.'] },
  },
  {
    id: 'skald',
    title: 'A poet at the door',
    from: 9,
    at: 'hall',
    lines: [
      [null, 'A skald has come off a trader’s boat. He offers the haven forty verses in its own praise, for silver.'],
      ['astrid', 'Forty?'],
      ['ivar', 'Ask him what it costs for ten.'],
    ],
    a: { say: 'Pay for all forty', do: { gold: -80, morale: 5 }, purse: 0.03, then: ['ivar', 'He’s put me in it. I’m “the grey oak”. I’m not grey.'] },
    b: { say: 'Hand him an axe', do: { timber: 35, food: -10 }, then: ['astrid', 'He split wood for three days and complained in very good verse. I’ve kept some of it.'] },
  },
  {
    id: 'boy',
    title: 'One in the reeds',
    from: 9,
    to: 32,
    needs: (w) => (w.frontier?.raidsRepelled ?? 0) > 0,
    at: 'bank',
    lines: [
      ['una', 'There’s a Red Sail in the reeds. His leg’s the wrong shape. He’s only about as old as Sigrid’s brother.'],
      ['ivar', 'His people would pay to have him back.'],
      ['una', 'He asked if I was going to eat his bread. I said no. He gave me half.'],
    ],
    a: { say: 'Mend him and send him home', do: { food: -30, jarl: -5 }, then: ['una', 'I gave him the other half back as well. He looked at it for ages.'] },
    b: { say: 'Hold him for ransom', do: { gold: 130, jarl: 4 }, then: [null, 'The silver comes in a week, by night, in small old coins from many places. It is a great deal for one boy.'] },
  },
  {
    id: 'stone',
    title: 'The stone in the wood',
    from: 10,
    at: 'wood',
    lines: [
      ['ivar', 'I found a stone in the wood, standing up by itself. Cut all over. Not runes. Nothing I can read.'],
      ['astrid', 'It’d make a fine corner for the quay.'],
      ['ivar', 'Somebody was here before us, Astrid. They were here, and they aren’t now.'],
    ],
    a: { say: 'Leave it standing', do: { morale: 3 }, then: ['ivar', 'I’ve cleared the ivy off it. Seemed only polite.'] },
    b: { say: 'It’s good stone', do: { stone: 70, morale: -2 }, then: ['astrid', 'It took eight men to shift it. Nobody will tie up at that corner. I’ve stopped asking why.'] },
  },
  {
    id: 'hen',
    title: 'The case against the Abbess',
    from: 13,
    at: 'hall',
    lines: [
      [null, 'Ketil brings a charge before the Thing. Colman’s hen has eaten his seed barley, and when he spoke to her about it, she struck him.'],
      ['colman', 'She denies nothing. She is prepared to do it again.'],
      ['thora', 'Is this really what we built a council for?'],
    ],
    a: { say: 'The hen walks free', do: { food: -15, morale: 5 }, then: ['colman', 'She was gracious in victory. Then she struck him again.'] },
    b: { say: 'An egg a day, for a year', do: { food: 45, morale: 2 }, then: ['colman', 'She has paid the fine each morning, in Ketil’s boots.'] },
  },
  {
    id: 'whale',
    title: 'A whale on the bar',
    from: 16,
    at: 'harbor',
    lines: [
      ['astrid', 'There’s a whale aground on the bar. More meat than we could eat by midwinter.'],
      ['runa', 'They’ll have seen the birds, from the Red Isle. They’ll be rowing for it now.'],
      ['ivar', 'Then we’d best be quick. Or slow.'],
    ],
    a: { say: 'Take half, and leave the rest', do: { food: 150, jarl: -5 }, then: ['astrid', 'They came at dusk. They cut their half to the very line, and not a finger over it.'] },
    b: { say: 'Take all of it', do: { food: 280, jarl: 3 }, then: ['runa', 'They sat out there in the boats until it was gone. Then they went home.'] },
  },
  {
    id: 'mast',
    title: 'The old oak',
    from: 14,
    at: 'wood',
    lines: [
      ['astrid', 'There’s one oak up there that would make a keel, a mast and half a harbor.'],
      ['ivar', 'I know the one. It was old when nobody lived here. I eat my dinner under it.'],
      ['astrid', 'You could eat your dinner somewhere else.'],
    ],
    a: { say: 'Leave him his oak', do: { morale: 3 }, then: ['ivar', 'I went and told it. Don’t look at me like that.'] },
    b: { say: 'Cut it', do: { timber: 170, morale: -3 }, then: ['ivar', 'Three hundred rings. I counted. Then I planted three hundred acorns, and it doesn’t come out even.'] },
  },
  {
    id: 'names',
    title: 'Ninety names',
    from: 20,
    at: 'hall',
    hour: 19,
    lines: [
      ['ivar', 'I mean to cut a stone for the ones we lost in the gale. Ours, off our own ships.'],
      ['runa', 'There were ninety on the Red Isle. Nobody has cut them a stone.'],
      ['ivar', 'Some of those are still alive. Some of them have tried to kill me.'],
    ],
    a: { say: 'Cut every name', do: { stone: -80, gold: -60, morale: 6 }, then: ['ivar', 'It took me until the snow. Hallvard son of Hild is between Halfdan and Helga. I’ve cut him the way his mother had it.'] },
    b: { say: 'Only our own dead', do: { stone: -25, morale: 2 }, then: ['runa', 'It’s a good stone. There’s room at the bottom, if you ever want it.'] },
  },
  {
    id: 'cup',
    title: 'A trader’s cup',
    from: 17,
    at: 'market',
    lines: [
      ['astrid', 'There’s a trader with a cup he bought out west. Horn, silver at the lip. There’s a beast on it, with four toes.'],
      ['thora', 'What does he want for it?'],
      ['astrid', 'More, now that he’s seen your face.'],
    ],
    a: { say: 'Buy Orm’s cup', do: { gold: -150, morale: 4 }, purse: 0.04, then: ['thora', 'He never washed it, either. Put it there. No. There.'] },
    b: { say: 'It’s only a cup', do: {}, then: ['thora', 'I know what he looked like, Astrid. I don’t need to be told by a cup.'] },
  },
  {
    id: 'fever',
    title: 'Fever off a ship',
    from: 18,
    at: 'harbor',
    lines: [
      ['colman', 'There’s fever on the trader’s ship. Nine sick. They want to come ashore.'],
      ['astrid', 'If I turn them off, the word goes round every port that we did it.'],
      ['colman', 'And if you don’t, it goes round every bed that we have.'],
    ],
    a: { say: 'Nurse them in the old barn', do: { food: -70, timber: -40, morale: 4 }, then: ['colman', 'All nine are living. One of them has asked to stay. He says it’s the first place that has ever asked him how he slept.'] },
    b: { say: 'Leave food, and keep them off', do: { food: -40, gold: -90 }, then: ['astrid', 'They took the food, and buried two on the point. The traders won’t come for a while. I don’t blame them. I don’t blame us.'] },
  },
  {
    id: 'sail',
    title: 'The corner that isn’t red',
    from: 20,
    at: 'camp',
    lines: [
      ['runa', 'I’ve something I ought to have shown you. It’s off the Sea-Stag’s sail. He cut the corner off before he dyed it, and he kept it, and I stole it when I left.'],
      [null, 'It is a hand’s breadth of undyed wool, with one blue stripe.'],
      ['thora', 'I wove that.'],
    ],
    a: { say: 'Hang it in the hall', do: { morale: 5 }, then: ['ivar', 'It looks small, up there. I suppose everything does.'] },
    b: { say: 'Send it back to Hallvard', do: { jarl: -7, morale: 1 }, then: ['runa', 'I told the fishermen to put it into his own hand. They say he went inside and shut the door.'] },
  },
  {
    id: 'sleep',
    title: 'Asleep on watch',
    from: 21,
    at: 'light',
    hour: 22,
    lines: [
      ['astrid', 'I found one of the watch asleep under the tower. With the fire half down.'],
      ['una', 'It’s Bersi. His baby doesn’t sleep. You can hear it from the river.'],
      ['astrid', 'I once saw what comes of a fire nobody answered. I’d like to see less of the other kind.'],
    ],
    a: { say: 'Somebody take the baby a night', do: { morale: 4 }, then: ['colman', 'I took the first turn. She slept like a stone. It is the kale on my breath, I think: they are overcome.'] },
    b: { say: 'He digs ditches for a month', do: { food: 45, morale: -2 }, then: ['astrid', 'He’s a good digger. He falls asleep in the ditches as well.'] },
  },
  {
    id: 'bear',
    title: 'A white bear, nearly tame',
    from: 24,
    to: 35,
    at: 'harbor',
    lines: [
      ['astrid', 'There’s a man at the quay with a white bear. He says kings give a ship for one.'],
      ['thora', 'What does it do?'],
      ['astrid', 'At the moment it’s eating his hat.'],
    ],
    a: { say: 'We are having the bear', do: { gold: -400, morale: 9 }, purse: 0.08, then: ['una', 'We gave him to a king who wanted one, in the end. The king’s written. He says thank you, and is it supposed to do that.', 'glad'] },
    b: { say: 'We are not having the bear', do: { morale: 1 }, then: ['astrid', 'He’s gone off south with it. He looked worried. The bear didn’t.'] },
  },
  {
    id: 'stream',
    title: 'Two farms, one stream',
    from: 25,
    at: 'valley',
    lines: [
      ['ivar', 'Two farms in the valley and one stream, and both of them say that God gave it to them.'],
      ['colman', 'He mentioned nothing to me.'],
      ['thora', 'How wide is it?'],
      ['ivar', 'I stepped over it.'],
    ],
    a: { say: 'Turn and turn about', do: { food: 60, morale: 2 }, then: ['ivar', 'One has it by day and one by night. They meet at dawn to hand it over. They’ve started bringing breakfast.'] },
    b: { say: 'Dig a second stream', do: { stone: -60, gold: -120, morale: 4 }, purse: 0.03, then: ['ivar', 'Now they’re arguing about which is the better one. I walked home.'] },
  },
  {
    id: 'thralls',
    title: 'What the trader sells',
    from: 26,
    at: 'harbor',
    lines: [
      [null, 'A trader opens his hold. There are three people in it, roped together at the wrist. He names a price for each.'],
      ['runa', 'Thora.'],
      ['thora', 'I see them.'],
    ],
    a: { say: 'Pay him, and cut the rope', do: { gold: -300, morale: 6 }, purse: 0.05, then: ['thora', 'That’s the price. Now hear the rest. If that hold ever opens on this quay again, you will leave here on foot.'] },
    b: { say: 'Cut the rope, and pay him nothing', do: { morale: 4, jarl: 3 }, then: ['astrid', 'He says he’ll take his trade to the Red Isle. I told him to mind the rocks. I didn’t tell him which.'] },
  },
  {
    id: 'soup',
    title: 'Limpet soup',
    from: 30,
    at: 'hall',
    lines: [
      ['una', 'The Red Isle women have made supper for everybody. To say thank you.', 'glad'],
      ['ivar', 'What’s in it?'],
      ['una', 'Limpets. And… rope?'],
      ['runa', 'It’s seaweed. It is meant to be like that.'],
    ],
    a: { say: 'Sit down, all of you, and eat', do: { morale: 6, jarl: -2 }, then: ['ivar', 'I had two bowls. I’ll thank you not to ask me anything until tomorrow.'] },
    b: { say: 'Put real food beside it', do: { food: -60, morale: 2 }, then: ['runa', 'They noticed. They ate what you brought. They were very polite.'] },
  },
  {
    id: 'lantern',
    title: 'A light on the point',
    from: 32,
    at: 'light',
    hour: 21.5,
    lines: [
      ['astrid', 'Somebody is signalling from the point at night. I waited up. It’s one of the Red Isle women.'],
      ['runa', 'Her husband rows for Hallvard. She lifts the lantern once for each of the children. So he can count them.'],
      ['astrid', 'So can Skeggi.'],
    ],
    a: { say: 'Let her. And tell him to come in', do: { jarl: -7, morale: 2 }, then: ['runa', 'He came in over the bar in a washtub. An actual washtub. He won’t talk about it.'] },
    b: { say: 'No lights on the point', do: { jarl: 2, morale: -3 }, then: [null, 'She hands over the lantern without a word. The children stand on the wall in the evenings now, in a row, in the last of the light.'] },
  },
  {
    id: 'statue',
    title: 'A likeness of Thora',
    from: 36,
    at: 'hall',
    lines: [
      ['colman', 'The council wishes to put up a likeness of you, Thora. In oak. Twice the height of a man.'],
      ['thora', 'Doing what?'],
      ['colman', 'Pointing, I believe.'],
    ],
    a: { say: 'Oh, let them', do: { gold: -900, timber: -80, morale: 7 }, purse: 0.08, then: ['unaGrown', 'They’ve got your nose wrong. And you’re pointing at the bog.'] },
    b: { say: 'Build a bath-house instead', do: { gold: -900, stone: -80, morale: 9 }, purse: 0.08, then: ['thora', 'There. That is what I look like. Warm.'] },
  },
  {
    id: 'ship',
    title: 'What to call her',
    from: 37,
    at: 'harbor',
    lines: [
      ['unaGrown', 'The big ship’s nearly done. She needs a name. I’ve thought about it, and I can’t choose.'],
      ['ivar', 'Don’t name a ship for a man who never finished anything.'],
      ['unaGrown', 'Or for a woman who never went to sea?'],
    ],
    a: { say: 'Call her the Hild', do: { morale: 5 }, then: ['unaGrown', 'Then she’ll wait for people. That’s a good thing in a ship.'] },
    b: { say: 'Call her the Sea-Stag', do: { morale: 5 }, then: ['thora', 'It’s time that name came into a harbor.'] },
  },
  {
    id: 'quiet',
    title: 'A complaint about bells',
    from: 39,
    at: 'fields',
    lines: [
      ['colman', 'I’ve been given a bell. For the hours. I had thought, softly, before dawn.'],
      ['ivar', 'I heard it.'],
      ['colman', 'And?'],
      ['ivar', 'I heard it, Colman.'],
    ],
    a: { say: 'Let him ring it', do: { food: 80, morale: -1 }, then: ['ivar', 'The whole valley’s at work an hour sooner. They all hate it. I’ve never seen so much barley.'] },
    b: { say: 'After sunrise, please', do: { morale: 4 }, then: ['colman', 'The hens do it for me. I’m told that this is worse.'] },
  },
  {
    id: 'oar',
    title: 'Astrid comes ashore',
    from: 41,
    at: 'harbor',
    lines: [
      ['astrid', 'I missed the channel this morning. By a boat’s length. In clear weather.'],
      ['thora', 'Anybody can.'],
      ['astrid', 'I can’t. I’ve never minded the dark, Thora, but I would like to know what I’m for, when I’m not for that.'],
    ],
    a: { say: 'Give her the fire-tower to keep', do: { morale: 5 }, then: ['astrid', 'You’d trust me with the light?'] },
    b: { say: 'Find her a younger pair of eyes', do: { gold: -150, morale: 4 }, purse: 0.03, then: ['astrid', 'She’s nine. She’s Bersi’s, the one who never slept. She sees a rock before the rock does.'] },
  },
];

const day = (w) => Math.floor(w.time + 1e-8) + 1;
export const toldTale = (w, id) => w.story.tales?.find((t) => t.id === id);

/** The tale that is waiting to be told now, or null. Never one that the stores could give no answer to. */
export function taleDue(w) {
  const s = w.story,
    f = w.frontier ?? {};
  if (s.mode !== 'campaign' || !s.started || !s.settled || s.told == null) return null;
  // chapters come first, and nobody brings a quarrel to the hall while raiders are at the door
  if (s.told < Math.min(s.chapter, 47) + 1 || f.battle || (f.pending && f.pending.dueDay - day(w) <= 1)) return null;
  if (w.time - s.levelStarted < 1.5) return null;
  const last = s.tales?.at(-1)?.day;
  if (last != null ? day(w) - last < TALE_GAP : w.time - s.levelStarted < 3 && s.chapter < 5) return null;
  return TALES.find((t) => s.chapter >= t.from && s.chapter <= (t.to ?? 1e9) && !toldTale(w, t.id) && (!t.needs || t.needs(w)) && (!taleShort(w, t, 'a') || !taleShort(w, t, 'b'))) ?? null;
}

/** What answering a tale changes: { gold, food, timber, stone, morale, jarl }, with gold scaled to a rich purse. */
export function taleEffect(w, tale, choice) {
  const o = tale[choice],
    e = { ...o.do };
  if (o.purse && e.gold < 0) e.gold = -Math.max(-e.gold, Math.round((w.wallet.gold * o.purse) / 10) * 10);
  if (e.jarl && !w.frontier?.rival) delete e.jarl;
  return e;
}
/** What is missing to choose it, e.g. "needs 60 gold", or ''. */
export function taleShort(w, tale, choice) {
  const e = taleEffect(w, tale, choice);
  return ['gold', 'food', 'timber', 'stone']
    .filter((k) => e[k] < 0 && Math.floor(w.wallet[k]) < -e[k])
    .map((k) => `needs ${-e[k]} ${k}`)
    .join(', ');
}
/** The effect in words for the button: "−90 food, −60 gold, morale +8". */
export function effectText(e) {
  const sign = (n) => (n < 0 ? `\u2212${-n}` : `+${n}`),
    out = ['food', 'timber', 'stone', 'gold'].filter((k) => e[k]).map((k) => `${sign(e[k])} ${k}`);
  e.morale && out.push(`morale ${sign(e.morale)}`);
  e.jarl && out.push(e.jarl < 0 ? 'the jarl\u2019s ships grow fewer' : 'the jarl gathers more ships');
  return out.length ? out.join(' \u00b7 ') : 'no cost';
}
/** The player's answer. Returns the lines that follow, or null when it cannot be chosen. */
export function answerTale(w, id, choice) {
  const tale = TALES.find((t) => t.id === id);
  if (!tale || (choice !== 'a' && choice !== 'b') || toldTale(w, id) || taleShort(w, tale, choice)) return null;
  const e = taleEffect(w, tale, choice);
  for (const k of ['gold', 'food', 'timber', 'stone']) if (e[k]) w.wallet[k] = Math.max(0, w.wallet[k] + e[k]);
  e.gold > 0 && (w.earned += e.gold);
  e.gold < 0 && (w.spent += -e.gold);
  if (e.morale) w.frontier.morale = Math.max(0, Math.min(100, w.frontier.morale + e.morale));
  if (e.jarl && w.frontier.rival) w.frontier.rival.strength = Math.max(8, w.frontier.rival.strength + e.jarl);
  w.story.tales = [...(w.story.tales ?? []), { id, choice, day: day(w) }];
  w.story.events.push({ day: day(w), title: tale.title, text: `${tale[choice].say}. ${cap(effectText(e))}.` });
  w.story.events.length > 60 && w.story.events.shift();
  w.revision++;
  const then = tale[choice].then;
  return (Array.isArray(then[0]) ? then : [then]).map(([who, text, mood]) => ({ who, text, mood }));
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
