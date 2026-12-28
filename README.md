# Tideweald

A hand-coloured northern sea chart you can build on: a phone-first settlement game.
The story follows Norse settlers around 985, scattered from Erik the Red's fleet (see `docs/MILESTONE-1B.md`).

This tree was **recovered from the published v16.11 build** on 8 November 2026, after the v15–v16.10 source was lost.
It plays exactly like v16.11 apart from the Milestone 1 changes listed below, and it is now the source of truth.

## Quick start

```sh
npm install
npm test             # 37 Node tests plus the 9 ported v14 suites (93 pass, 2 skipped)
npm run typecheck    # type-checks the modules written since the rebuild
npm run build        # writes dist/
npm run serve        # http://localhost:8080
npm run test:browser # with the server running: browser smoke test
node tests/browser/raid.mjs   # with the server running: stages a raid and screenshots it
node tools/balance-raids.mjs  # raid balance tables (about a minute)
node tests/browser/story.mjs  # with the server running: the title, the scenes and a village tale on three phones
node tests/browser/layout.mjs # with the server running: how much of the map the interface leaves visible
```

Open `http://localhost:8080/?diagnostics` to see the performance overlay. It shows frame rate, frame times, simulation cost, sprite cache, heap, entity counts and the last save's main-thread time.

## Layout

| Folder | What lives there |
|---|---|
| `src/core` | Simulation clock (fixed steps), diagnostics, developer API |
| `src/world` | Map grid, catalog of everything buildable, world creation, seasons, ecosystem, wildlife, villagers and soldiers |
| `src/economy` | Workshops and production; supply chains (`chains.js`) and needs tiers (`needs.js`) |
| `src/settlement` | Bridges and the placement tools |
| `src/military` | Threats, guards and upkeep (`frontier.js`); raids fought on the map (`battle.js`) |
| `src/progression` | 48 chapters and their scenes (`story.js`), village tales (`tales.js`), council decisions, campaign flow, orders and the folio collection |
| `src/render` | Canvas renderer: terrain tiles, sprite atlases, chart ornaments, roads, the v16.11 folio sprites |
| `src/ui` | React UI: the `Home` screen, panels, island canvas, dialogs, settings |
| `src/persistence` | Save format, compression (in a worker), backups, native-app file helpers |
| `src/audio` | Soundtrack player and sound effects (41 pieces; see `docs/MUSIC.md`) |
| `src/vendor` | Recovered third-party code (see `src/vendor/LICENSES.md`) |
| `public` | `index.html`, `compact.css`, `extras.css`, `story.css`, art atlases, music, fonts, icons |
| `src/styles` | `app.css` source: Tailwind's frozen output plus the game's own CSS (`game.css`) |
| `art-source/folio` | The code that paints the v16.11 folio sprite sheet |
| `art-source/v20` | The code that paints the portraits, the landing camp and the title picture |
| `tests` | Node tests with golden fixtures captured from the live v16.11 game |
| `tools/recovery` | How this tree was recovered, kept for the record |

The story is on one page in `docs/STORY.md`; the latest changes are in `docs/V20.md`.

## What recovery could and could not bring back

- **Recovered:** every module of game code, split into 52 files by domain, with 547 module-level names restored from the names the build kept (for example `advanceWorld`, `renderIsland`, `CHAPTERS`).
- **Still terse:** variables *inside* functions keep their one-letter build names, and React components call `jsx()` instead of JSX syntax. Rename and convert each module as it is next edited.
- **Not recovered:** TypeScript types and comments. The stylesheet was split into Tailwind's output and the game's own CSS in v16.19 (`docs/ENGINEERING.md`).
- **Equivalence evidence** (see `docs/MILESTONE-1.md`): 48 chapters, 8 council decisions and the full catalog are identical. A busy v16.11 save loads byte-for-byte, and 20 simulated days produced identical worlds before the fixed-step change.

## Milestone 1 changes beyond v16.11

1. **Fixed-step simulation** (`src/core/simulation.js`): the world always advances in whole 0.025-day steps, so 1x, 3x, 10x and skip-ahead give identical results (`tests/simulation.test.js`). At 1x the world now updates every 2.25 s of real time instead of every 0.25 s; movement and animation are unaffected.
2. **Saving no longer stalls the game:** the island is serialised in 6 ms slices (`serializeWorldAsync`) and compressed in a Web Worker. In the headless measurement the longest frame during a save fell from 150 ms to 17 ms.
3. **Diagnostics overlay** (`?diagnostics`).

## Milestone 2 changes (v16.13): raids you can fight

Raids now land on a beach or river bank, march along a route shown on the map, and are fought there by guards in
the chosen formation, with towers and palisade gates that count only where they stand. The Army panel forecasts
the result with the same rules. Details, balance tables and review notes: `docs/MILESTONE-2.md`.

## Milestone 3 changes (v16.14): one look

An art bible (`docs/ART-BIBLE.md`), Norse longhouses throughout, fenced yards, three water depths, hearth smoke
in the cold seasons, and a compact layout for phones held sideways (78% of the map visible, up from 72%).
Details: `docs/MILESTONE-3.md`.

## Milestone 4 changes (v16.15): chains and needs

Bakeries, smokehouses, boatbuilders and forges need a supplier within 8 tiles (or work at half rate); a supplied
boatyard and forge give the island boats and tools. Longhouses rise through three needs tiers that add residents
and rent and show on the house. Details: `docs/MILESTONE-4.md`.

## Milestone 5 changes (v16.16): pacing, finale and free build

Chapters end as soon as their goals are met (no 3-day floor). Chapter 48 ends with the covenant finale and a
choice to keep taking commissions or carry the island into free build, which now has its own rules for threats
and upkeep. Details: `docs/MILESTONE-5.md`.

## Milestone 6 changes (v16.17): fog and discoveries

New campaign islands start charted only around the haven; buildings, roads and towers chart the rest, and twelve
discoveries reward exploring. Technologies and Milestone 7 are not built yet. Details: `docs/MILESTONE-6.md`.

## v16.18: lore, voyages and the Red Sail jarl

Twelve crafts to learn (Market → Lore), trade voyages by knarr (Market → Voyages), and a rival jarl whose
strength scales the raids, answered with tribute or longships (Army). Details: `docs/MILESTONE-7.md`.

## v16.19: finishing the audit

Footpaths, roof snow, fighting poses and a tighter upright-phone layout; the v14 test suites ported and running;
type checking for new modules; the stylesheet split into editable sources. Details: `docs/ENGINEERING.md` and
`docs/MILESTONE-3.md`.

## v17: the river's year

The settlement's river now has a calendar: a thaw flood (spring Days 5–7), low water (Days 22–25) and ice
(Days 39–48). The low bank bears 30% more for farms but floods; river fishing rises and falls with the water;
longships land close on the flood, far at low water and not at all on ice. Also: the next objective and the
daily change are shown on a sideways phone, the Build menu holds back buildings you cannot yet supply, and the
resource bar opens the ledger. Direction and rules: `docs/DIRECTION.md`; findings and checks: `docs/V17.md`.

## v17.1: one scale

Plants, animals and map decor now share one scale measured in settler heights: mushrooms, flowers and grass
are below a settler's chest, rune stones are a little taller than a settler, deer and cranes no longer tower
over people, orchard trees are shorter than forest trees, and the longhouse is a sixth larger. Rules, the
before-and-after table and what resizing cannot fix: `docs/SCALE.md`.

## v17.2

The longhouse is the first card in the Build menu, and finished buildings are drawn a little more colourful
(30% more saturation, on the map and on their cards).

## v18: acting on the review

Every critique in the magazine-style review of v17.2.2 was acted on, or left with a reason. The first act has
stakes (the fleet deadline costs families, the charter stops paying, surplus food spoils), the flood leaves
mud, the campaign's Build menu is a settler's menu, the setting's anachronisms are renamed and the cross is
painted off the rune stone and hof, two council decisions come in the first act, and there is a difficulty
choice. Point by point: `docs/V18.md`.

## v19: acting on the second review

The fleet deadline is tight enough to feel (Day 20 on Steady), timber and stone have limits, an undefended raid
takes about a quarter of the stores, the first raid comes with six days' warning, the river's bank is worth its
lost week again, Skip ahead interrupts only for what matters, panels dock beside the map on a phone, the hofs
and the threshing floor are redrawn as Norse buildings, and eight more chapters ask for situations rather than
counts. Point by point: `docs/V19.md`.
