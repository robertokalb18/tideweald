# Claude handoff

Read README.md and docs/MILESTONE-1.md first. The audit and roadmap live in the "Tideweald project audit" doc.

Rules carried over from earlier versions:
- Preserve the mobile-first design, the 25 public-domain music pieces with their provenance (`public/music/credits.txt`), and save compatibility. No real purchases.
- Any new static map visual must be part of a tile fingerprint (see `render/world-draw.js`).
- Use the `--safe-*` CSS variables, not `env(safe-area-inset-*)`.
- Browser tests are not physical-device tests. Do not claim device frame rates without a device.

New rules from Milestone 1:
- `npm test` must pass before publishing. The golden fixtures in `tests/fixtures` came from the live v16.11 game; do not regenerate them to make a failing test pass.
- Keep the simulation fixed-step: change the world only inside `step()` calls made by `advanceWorld`.
- Data modules (catalogs, chapter text) must not import from modules that import them back. A cycle once made `CATALOG` undefined when the game was entered from another module.
- The setting is Norse settlers of 985 (Milestone 1b, done in v16.12). Keep new text in that world: no chapels, cogs, guild charters or later-medieval terms. Offline hosting is deferred.
- Milestone 2, "Raids you can fight", is in v16.13 (`docs/MILESTONE-2.md`); its playtest gate is still open.
- Raids are fought in `military/battle.js`. Keep it deterministic (no Math.random, no wall-clock), inside `step()`,
  and keep its only import the `world/grid.js` leaf. The Army forecast must keep using the same code as the fight.
- Milestone 3, "One look", is in v16.14 (`docs/MILESTONE-3.md`). New art follows `docs/ART-BIBLE.md`.
  `tests/browser/layout.mjs` must keep at least 75% of the map visible on a phone held sideways.
- Milestone 4, chains and needs, is in v16.15 (`docs/MILESTONE-4.md`). Chains and tiers are derived from the
  buildings and never saved; keep it that way unless a save format change is planned with a migration.
- Milestone 5 (pacing, finale, free-build rules) is in v16.16 (`docs/MILESTONE-5.md`). The campaign test compares
  chapters with v16.11 minus the removed day floor; any other change to chapter mechanics must be deliberate
  and named in that test the same way, never by regenerating the fixture.
- Milestone 6, fog and discoveries, is in v16.17 (`docs/MILESTONE-6.md`); fog exists only on islands with
  `world.sight` (new campaigns).
- On 9 November 2026 the owner asked for the whole audit to be finished before playtesting, so technologies and
  Milestone 7 are built ahead of the playtest gates. Tune them from the playtest notes.
- Lore (`progression/lore.js`), voyages (`economy/voyages.js`) and the jarl (`military/rival.js`) are in v16.18
  (`docs/MILESTONE-7.md`). `lore.js` and `rival.js` import nothing; keep them leaves.
- v16.19: `npm test` also runs the ported v14 suites (`tests/v14`); adapt a ported test only where the game changed
  on purpose, and say so beside the line. Run `npm run typecheck` for new modules (add them to `tsconfig.json`).
  Styles live in `src/styles/game.css` (built into `dist/app.css`); `src/styles/tailwind.css` is frozen output.
- v17: the direction, the three pillars and the exclusion list are in `docs/DIRECTION.md`; new systems must serve a
  pillar. The river's year (`world/river.js`) is a pure function of island time: save nothing for it except
  `frontier.surge`, keep its imports to `grid.js` and `seasons.js`, and keep the flood from changing terrain or
  walkability. Draw its map layers as paths (a scaled full-island image cost a frame; see `docs/V17.md`).
- v17.1: sizes of plants, animals and map decor live in `render/scale.js` (a leaf) and are held to the proportion
  rules in `docs/SCALE.md` by `tests/scale.test.js`. After changing a sprite sheet or rectangle, re-run
  `tools/measure-sprites.py`. Do not give a new sprite a size anywhere else.
- v18 (`docs/V18.md`): difficulty lives in `progression/difficulty.js` (a leaf; saved as story.difficulty, absent means
  steady). The campaign test names every chapter goal and council decision changed since v16.11 (`V18_GOALS`,
  `V18_ADDED`, `V18_COUNCIL`); change chapters only that way. In the campaign, Clear ground must not change
  terrain or remove buildings.
- v19 (`docs/V19.md`): store limits are `storeCapacity` in `military/frontier.js` (campaign only). Chapter changes since
  v16.11 are named in the campaign test (`V18_GOALS`, `V19_GOALS`, `V18_ADDED`); keep adding them there. The hof,
  great hof and threshing floor sprites come from `tools/art-edits-v19.py` (run once on the v18 sheets).
- v19.2 (`docs/MUSIC.md`): 16 pieces from before 1700 follow the 25, made by `tools/music/second_set.py` from the
  LilyPond copies in `tools/music/sources`. The owner wants public domain and old: new pieces must come from editions
  marked Public Domain and be written before 1700 (`tests/music.test.js`). Keep every written note and add none;
  re-run `tools/music/verify.py` after changing `ly2notes.py`.
- v19.3 (`docs/V19-3.md`): fixes from the third review. Skip ahead also stops for a harvest that would finish a Collect
  goal (`harvestWouldFinish`) and once for an affordable building goal left ten days (`goalWithinReach`); chapter 5 asks
  for a guard hall (`V19_3_ADDED` in the campaign test); the raider count comes from `bandSize` in `battle.js`.
- v19.4 (`docs/V19-4.md`): Steady's fleet deadline is Day 15 (Hard 13, Gentle 28). With a raid near, `nextGoal` puts an
  unbuilt guard hall first. All 41 MP3s are rendered by `tools/music/synth.py` (consort.py for the 25, second_set.py for
  the 16); change instruments there, keep the MP3 bit rate and lengths, and never change the frozen scores in
  `tools/music/consort/`.
- v19.5 (`docs/V19-5.md`): the first raid is a scouting party (strength 7). Raid warnings and the Army sheet say what
  the forecast needs (`holdingPlan`, `holdingAdvice`, `formationForecasts` in `frontier.js`, all on `battle.js`'s own
  code). Each formation has a situation (`home`, `brace`, `surf` in `FORMATIONS`); fallen raiders carry silver
  (`raiderSilver`). The fight's pace (`battlePace`) and camera (`watch`) are UI only; the world still steps fixed.
- v19.5.1: the owner asked for the Cobblestone road back by name (v18 had renamed it Flagstone). It stays "Cobblestone"
  in the catalog and the chapter goals; the v18 anachronism test no longer bans it.
- v19.6 (`docs/V19-6.md`): the advice names the best formation (`bestFormation`, `forecastValue` in `frontier.js`).
  Weather severity is fixed by the threat's number (`weatherSeverity`, `WEATHER_TAKES`); never random. Paused notices
  that name a place carry a button (`noticeAction` in `home.js`); add a pattern there for a new "open X" notice. Clear &
  build is campaign only (Clear patch levels ground elsewhere).
- v19.7 (`docs/V19-7.md`): battle orders (`ORDERS` in `battle.js`: horn, fall back) are read from `frontier.horn` /
  `frontier.fallBack` inside step() and forecast by `orderForecasts`; never act on them outside step(). The river
  market (`RIVER_MARKET` in `river.js`) is a pure function of time; save nothing for it. Portraits come from
  `tools/portraits/cartoon.py` (public-domain sources and credits in `public/art/credits.txt`). Run
  `node tools/autoplay.mjs` after changing chapters, unlocks or the economy: it must still finish the campaign.
- v20 (`docs/V20.md`, `docs/STORY.md`): the story is told in scenes (`progression/story.js`, a leaf) and village tales
  (`progression/tales.js`, a leaf), played by `ui/story-scene.js`. Keep `docs/STORY.md` true when the words change: who
  knows what and when, and the voice. Scenes and tales are told by the UI, never inside step(); only `story.told` and
  `story.tales` are saved. A day begins at 06:00 (`world/light.js`, a leaf): use `clockOf`/`hourOf`, never `time % 1`, for
  the time of day. `render/camp.js` saves nothing. Styles for all of it are in `public/story.css`. The art is painted by
  `art-source/v20` (`node art-source/v20/render.mjs faces camp title`, then `python3 art-source/v20/post.py`). Chapter
  changes are named in the campaign test (`V20_ADDED`, `V20_GOALS`). `tools/autoplay.mjs` must finish on all three
  difficulties. Run `tests/browser/story.mjs` after touching the scenes or the title. The jarl stops at `RIVAL.most`, and
  `makeTruce` (chapter 37 opening) is the only thing the story does to him. Sizes of the camp are in `scale.js`.
