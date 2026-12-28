// Milestone 7: the Red Sail jarl, a rival island run by a small scheduled AI. Every ten days he gathers ships;
// his strength scales the raids. The player can pay tribute for peace or, with Knarr building and a shipyard,
// send longships against him. State: `frontier.rival` (saved). Deterministic, inside step(); imports nothing.

// v20: `most`: his strength stops growing at 110 (raids stop growing with it at 66, and it had run on to 385, far past
// anything longships could answer). `truce`: what is left to him when he makes peace in chapter 36.
export const RIVAL = { start: 20, growth: 4, every: 10, peaceDays: 20, voyage: 6, most: 110, truce: 30 };
const day = (w) => Math.floor(w.time + 1e-8) + 1;

export const createRival = (w) => ({ strength: RIVAL.start, peaceUntil: 0, lastMove: day(w) });
/** How much harder (or softer) raids are, from the jarl's strength: 0.85× to 1.4×. v19.6: steeper (it was
 * 0.85 + strength/200), so "his raids grow harder" is true between chapters too (the sixth test run met two
 * identical raids seventeen days apart while the jarl went from 33 to 43). */
export const rivalFactor = (w) =>
  w.frontier.rival ? Math.max(0.85, Math.min(1.4, 0.8 + w.frontier.rival.strength / 110)) : 1;
export const atPeace = (w) => !!w.frontier.rival && w.frontier.rival.peaceUntil > day(w);
// v20: a jarl can count. A haven with a great deal of silver is asked for more of it.
export const tributeCost = (w) => Math.round(Math.max(120 + (w.frontier.rival?.strength ?? 0) * 4, w.wallet.gold * 0.04));
/** v20: silver draws oars: from 10,000 gold a raid grows with the hoard, by an eighth at most (at 34,000; a quarter
 * was more than eighteen guards could hold in chapter 44). The warning
 * says so, and spending it, on works or on peace, is the answer. (Gold had no use after the middle of the story.) */
export const silverDraw = (w) => (w.story?.mode === 'campaign' ? 1 + Math.min(0.12, Math.max(0, w.wallet.gold - 1e4) / 2e5) : 1);

/** Inside step(), once threats are on: the jarl wakes after the second threat and moves every ten days. */
export function stepRival(w, log) {
  const f = w.frontier,
    d = day(w);
  if (!f.rival) {
    if (f.resolved >= 2) {
      f.rival = createRival(w);
      log?.('The Red Sail jarl', 'The raiders answer to a jarl on an island to the west. Every ten days he gathers more ships. Pay him tribute for peace, or learn Knarr building and send longships against him.');
    }
    return;
  }
  const r = f.rival;
  if (r.expedition && d >= r.expedition.back) {
    const x = r.expedition,
      win = x.power >= r.strength * 0.6,
      lost = win ? Math.floor(x.sent / 4) : Math.ceil(x.sent / 2),
      plunder = win ? Math.round(100 + r.strength * 2) : 0;
    f.garrison += x.sent - lost;
    if (win) (r.strength = Math.max(8, Math.round(r.strength * 0.55))), (w.wallet.gold += plunder), (w.earned += plunder);
    else r.strength += 5;
    delete r.expedition;
    log?.(
      win ? 'The longships return in triumph' : 'The longships come back beaten',
      win
        ? `They burned the jarl’s boat sheds and bring ${plunder} gold. His strength falls to ${r.strength}.${lost ? ` ${lost} guards did not come home.` : ''}`
        : `The jarl was ready for them. ${lost} guards were lost, and his strength rises to ${r.strength}.`,
    );
  }
  if (d - r.lastMove >= RIVAL.every) {
    r.lastMove = d;
    if (r.peaceUntil > d) return;
    if (r.strength >= RIVAL.most) return;
    r.strength = Math.min(RIVAL.most, r.strength + RIVAL.growth + Math.floor(d / 60));
    log?.('The jarl gathers ships', `Word from the fishing grounds: the Red Sail jarl’s strength is now ${r.strength}. His raids grow harder.`);
  }
}

/** Player commands. */
export function payTribute(w) {
  const r = w.frontier.rival,
    cost = tributeCost(w);
  if (!r) return { ok: false, reason: 'No jarl yet' };
  if (atPeace(w)) return { ok: false, reason: 'Already at peace' };
  if (w.wallet.gold < cost) return { ok: false, reason: `Needs ${cost} gold` };
  w.wallet.gold -= cost;
  w.spent += cost;
  r.peaceUntil = day(w) + RIVAL.peaceDays;
  w.revision++;
  return { ok: true, reason: `Peace until Day ${r.peaceUntil}` };
}
export function expeditionStatus(w, knowsKnarr, hasShipyard, shieldwall) {
  const r = w.frontier.rival,
    f = w.frontier;
  if (!r) return { ok: false, reason: 'No jarl yet' };
  if (r.expedition) return { ok: false, reason: `Longships at sea until Day ${r.expedition.back}` };
  if (!knowsKnarr) return { ok: false, reason: 'Learn Knarr building first' };
  if (!hasShipyard) return { ok: false, reason: 'Needs a finished boatbuilders’ yard' };
  if (f.battle || f.pending?.kind === 'raid') return { ok: false, reason: 'Not with raiders on the way' };
  if (f.garrison < 6) return { ok: false, reason: 'Needs at least 6 guards' };
  const sent = Math.ceil(f.garrison / 2),
    power = Math.round(sent * 3 * (shieldwall ? 1.15 : 1) * (f.formation === 'column' ? 1.1 : 1));
  return { ok: true, sent, power, odds: power >= r.strength * 0.6 ? 'likely to win' : 'likely to lose', reason: `${sent} guards, ${RIVAL.voyage} days` };
}
export function sendLongships(w, knowsKnarr, hasShipyard, shieldwall) {
  const s = expeditionStatus(w, knowsKnarr, hasShipyard, shieldwall);
  if (!s.ok) return s;
  w.frontier.garrison -= s.sent;
  w.frontier.rival.expedition = { back: day(w) + RIVAL.voyage, sent: s.sent, power: s.power };
  w.revision++;
  return { ok: true, reason: 'Sailed' };
}
/** v20: the peace of chapter 36: Hallvard keeps what ships he can at home. Called once, as chapter 37 opens; raids by
 * his captains go on, and grow again from there. True when it changed anything. */
export function makeTruce(w) {
  const r = w.frontier.rival;
  if (!r || r.strength <= RIVAL.truce) return false;
  r.strength = RIVAL.truce;
  r.lastMove = day(w);
  return true;
}
