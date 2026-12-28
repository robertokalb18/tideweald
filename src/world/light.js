// v20: the light of the day. An island day begins at dawn, not at midnight: every notice, chapter and "time paused"
// falls on a day boundary, and before this each of them was seen through the grey of midnight. Only the clock and the
// light are shifted; the simulation still counts days from whole numbers of `world.time`.
//
// A leaf module: it imports nothing. Colours are multiplied over the finished map (so the land keeps its own colours
// at night instead of greying out), then the hearths are added back as light.

export const DAWN = 0.25; // a day starts at 06:00
/** The time of day, 0 to 1, where 0 is midnight. */
export const clockOf = (time) => (((time + DAWN) % 1) + 1) % 1;
export const hourOf = (time) => Math.floor(clockOf(time) * 24 + 1e-6) % 24;

// [hour, r, g, b, lamps]: straight lines between the entries.
const SKY = [
  [0, 102, 122, 182, 1],
  [4, 108, 128, 184, 1],
  [5.2, 176, 164, 196, 0.8],
  [6, 255, 228, 200, 0.32],
  [7.5, 255, 243, 226, 0.08],
  [9.5, 255, 255, 255, 0],
  [16, 255, 254, 248, 0],
  [18.2, 255, 228, 188, 0.12],
  [19.8, 238, 182, 158, 0.55],
  [21, 160, 148, 192, 0.92],
  [22.5, 102, 122, 182, 1],
  [24, 102, 122, 182, 1],
];
const WEATHER = {
  rain: [232, 238, 242],
  storm: [178, 188, 206],
  snow: [246, 249, 255],
  drought: [255, 244, 214],
};

/** What a scene of the story asks of the drawing (ui/story-scene.js): the hour it is played at, or null for the island's
 * own clock, and the ships that lie on the river for it. The world itself does not change. */
export const stage = { hour: null, ships: [] };

/** The light at a moment: a colour to multiply the map by and how brightly the hearths show (0 to 1).
 * `calm` (0 to 1) fades the night out at high speeds, where a day passes in a few seconds and would flicker. */
export function lightAt(time, season = 0, weather = 'sun', calm = 1) {
  const h = stage.hour ?? clockOf(time) * 24;
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
  const a = SKY[i],
    b = SKY[i + 1],
    k = (h - a[0]) / (b[0] - a[0]),
    raw = (n) => a[n] + (b[n] - a[n]) * k,
    // snow takes any colour whole: a warm dawn turns it to sand and a blue night to violet, so winter keeps half
    grey = (raw(1) + raw(2) + raw(3)) / 3,
    at = (n) => (season === 3 && n < 4 ? grey + (raw(n) - grey) * 0.5 : raw(n));
  // the north: summer nights stay light, winter snow keeps some brightness
  const night = stage.hour != null ? 1 : calm * (season === 1 ? 0.62 : season === 3 ? 0.86 : 1),
    w = WEATHER[weather] ?? [255, 255, 255],
    mix = (n, m) => Math.round(((255 - (255 - at(n)) * night) * w[m]) / 255);
  return { r: mix(1, 0), g: mix(2, 1), b: mix(3, 2), lamps: at(4) * night };
}
