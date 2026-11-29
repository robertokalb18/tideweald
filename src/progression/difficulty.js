// v18: how hard the campaign is. A leaf: imports nothing (campaign.js, frontier.js and the title card read it).
// Chosen on the title card when an expedition begins and saved as story.difficulty ('gentle' or 'hard'; absent
// means steady, so every older save is a steady game). It changes pressure and planning room, never the rules:
// how long the fleet can wait, and how strong the raids are.
export const DIFFICULTY = {
  gentle: {
    name: 'Gentle',
    deadline: 28,
    raids: 0.8,
    text: 'The fleet can wait until Day 28, and raids are a fifth weaker.',
  },
  steady: {
    name: 'Steady',
    // v19.4: Day 15 (20 in v19): with Skip ahead stopping for ripe harvests the fleet landed on Day 12 with days to
    // spare, and the first act's race was gone (fourth review).
    deadline: 15,
    raids: 1,
    text: 'The fleet can wait until Day 15. The game as it is meant to be played.',
  },
  hard: {
    name: 'Hard',
    deadline: 13, // the fleet cannot land before Day 12 (campaign.js)
    raids: 1.2,
    text: 'The fleet can wait only until Day 13, and raids are a fifth stronger.',
  },
};
/** @param {{ story?: { difficulty?: string } }} w */
export const difficultyOf = (w) => DIFFICULTY[w.story?.difficulty ?? 'steady'] ?? DIFFICULTY.steady;
