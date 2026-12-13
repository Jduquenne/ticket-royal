# Decisions

Validated by the owner. Newest at the bottom.

## D-001 — Stack (2026-12-08)

Vite 8 + React 19 + TypeScript 7 (strict), from `create-vite` 9.4.0 (`react-ts` template). The template now ships **oxlint** instead of ESLint: kept as-is. Tests with Vitest 5. No backend, no Rust.

## D-002 — Git (2026-12-08)

The agent makes the commits (Conventional Commits, no Co-Authored-By or other signature). It never pushes; push stays with the owner.

## D-003 — i18n (2026-12-08)

Options: homemade typed dictionary (no dependency) vs a library. **Chosen: library** — i18next + react-i18next, French only for now, keys typed through `CustomTypeOptions`.

## D-004 — Maximum size (2026-12-08)

16×16 maximum for now. 32×32 and 64×64 are judged too big to play; deferred (F-11).

## D-005 — Input gesture (2026-12-08)

- Tap/click an empty cell: a cross appears immediately.
- A second tap on that cell within ~250 ms turns the cross into a queen (no delay on the first tap).
- Tap/click a cross or a queen: the cell becomes empty.
- Drag from an empty cell: crosses on every empty cell crossed.
- The browser double-tap zoom is disabled on the board.

## D-006 — Player aids (2026-12-08)

Undo/redo and drag-to-cross: yes. ~~No automatic crosses: the player places them.~~ Superseded by D-011. Timer: optional, off by default, turned on by the player.

## D-007 — Level files (2026-12-08)

Exported JSON contains the grid only, never the solution (no leaks). Levels are proven unique before export, and again on import.

## D-008 — Deployment (2026-12-08)

Local only (`npm run dev`) for now.

## D-009 — Solver (2026-12-08, confirmed by the owner)

Measured on 20 random-region levels per size, question "0, 1 or ≥ 2 solutions?" (`npm run bench`):

| size | propagation (MRV) median / max | SAT (logic-solver) median / max | row bitmask median / max (capped at 200k nodes) |
|---|---|---|---|
| 8 | 0.28 / 1.15 ms | 5.6 / 94 ms | 0.01 / 0.18 ms |
| 12 | 0.37 / 1.01 ms | 8.4 / 10.8 ms | 0.03 / 2.7 ms |
| 16 | 0.78 / 178 ms | 12.3 / 14.5 ms | 2.5 / 4.9 ms, **12/20 gave up** |
| 24 | 1.33 / 1509 ms, 7/20 gave up | — | — |

**Chosen: propagation solver (MRV + "attacks a whole unit" elimination)**, in `src/engine/solver.ts`. It is 15× faster than SAT at the median up to 16×16 and has no dependency. SAT is steadier (no heavy tail) but pays ~10 ms of setup per call. The row bitmask baseline is fast but cannot finish half the 16×16 instances. `logic-solver` stays a dev dependency for the benchmark only.

To revisit if the generator measurements (phase 2) show the heavy tail hurts; options then: randomized restarts, or SAT as a fallback when the node cap is hit.

## D-010 — Generator method (2026-12-08, confirmed by the owner; custom patterns come in phase 5)

The suggested method (grow random regions, then move cells while a second solution exists) was measured first: at 16×16 it took ~8.6 s per level on average and often went round in circles.

**Chosen: constructive growth + repair.** Queens are placed first; each starts a one-cell region and unassigned cells cannot hold a queen, so the solution is unique from the start. Cells are added one by one, only when the solution stays unique (adding cells can only add solutions, so a refused cell/region pair is never retried). Cells nobody can take are assigned at random, then repaired with the original move-cells loop.

The solver gained a pigeonhole rule (k rows/columns/regions whose candidates fit in k units of another kind clear the rest of those units), capped at groups of 4, and support for unassigned cells.

Measured (`npm run bench`, 20 seeds per size): 16×16 median 128 ms, max 761 ms, 20/20 succeeded. The solver's worst case at 16×16 on random levels fell from 178 ms to 7 ms.

## D-011 — Automatic crosses and dead units (2026-12-08)

Replaces the "no automatic crosses" part of D-006, at the owner's request after playing.

- Option "Croix automatiques autour des reines", **off by default**, remembered with the other preferences.
- When on, a new queen crosses every empty cell it rules out (row, column, region, touching). These crosses are drawn lighter than the player's own.
- Removing a queen removes the automatic crosses no remaining queen rules out; the player's own crosses always stay. Undo removes a queen and its crosses in one step.
- A row, column or region with every cell crossed and no queen is marked (dashed red outline and "!" badge), **whether the option is on or off**. It tells the player a cross or a queen is wrong without revealing the solution.
- A queen on a wrong cell that breaks no rule is not flagged: checking it would need the solution (D-007, no leaks).

## D-012 — Pattern editor (2026-12-08)

For themed grids (a date, an Easter egg…) designed by the owner, who is the only one generating levels.

- **Free brush**: pick a region number, click or drag to paint cells, eraser to clear. No ready-made digits for now.
- Each painted region must be connected; a "16" is two regions ("1" and "6").
- **The generator places the queens**: exactly one queen in each painted region, then grows the other regions around the remaining queens until the solution is unique (D-010). The seed gives variants of the same drawing.
- **The owner picks the color+pattern** of each painted region among the 12; other regions keep the automatic coloring (no two neighbours alike).
- **Editor is a screen in the app** (an "Éditeur" button next to the game): draw, generate, play-test, export the JSON.
- A drawing that cannot lead to a unique solution is reported as such after a bounded number of attempts, never searched forever.

## D-013 — Editor picks the seed (2026-12-08)

The owner sees no value in choosing seeds in the editor and hit "no level found" at 16×16. The editor has no seed field: "Générer autour du dessin" tries random seeds one after the other (up to 20) until one gives a level, with progress and cancel. The seed found is shown for information. "Générer une autre grille" gives another variant. If 20 seeds fail, the message asks to retouch the drawing. The game screen keeps its seed field (D-010).

## D-014 — Editor work survives a reload (2026-12-08)

Asked by the owner: a page reload (including the dev server reloading after a change) lost the drawing, and playing a created level needed an export then an import.

- The editor saves its drawing (size, zones, colors) and the last created level in localStorage (`queens.editor`) on every change, and restores them on load. A damaged save is ignored; the saved level is re-proven unique before use.
- The generated preview comes back only if the drawing has not changed since; the created level itself stays until the next generation.
- The screen is kept in the URL hash (`#editeur`, `#couleurs`), so a reload stays on it.
- The game screen has a "Jouer ma grille créée" button that plays the last created level directly.
- Not saved: a game in progress (marks, timer).

## D-015 — Drawing help in the editor (2026-12-08)

The owner found pixel art at 16×16 hard (tried a face). Constraints explained: at most N zones in all, each connected with one queen, so a picture can only have a few parts. Owner chose all four helps:

- **Muted background** (checkbox, on by default, saved with the drawing and in the level file as `"background": "muted"`): generated regions take 6 pale styles (engine indexes 12–17, with patterns), never alike between neighbours; the owner's zones keep vivid colors. Falls back to an unused vivid style if six are not enough.
- **Tools**: brush, paint bucket (fill), rectangle, left-right mirror (the mirror paints the same zone). "Tout effacer" resets the cells and the zones (owner request).
- **Templates**, computed for the board size and checked to allow a queen placement at every size: digits (typed text, as large as fits), heart, star, egg (3 bands), tree, face (from 10×10; head as an outline, eyes two rows tall).
- **"Faisable ?"**: 0.7 s after the drawing rests, one trial generation (seed 1, 15 attempts) in a worker, cancelled when the drawing changes: "Faisable", "Difficile" or "Impossible" (no queen placement at all; generation also stops at once in that case).

## D-016 — Difficulty from human-like deductions (2026-12-08)

Owner go for a logic solver and a measurement first. Difficulty of a level = the hardest deduction a player needs, solving step by step without guessing:

1. **Facile**: a row, column or region with one possible cell gets the queen; a queen rules out its row, column, region and touching cells.
2. **Moyen**: a unit whose possible cells all lie in one unit of another kind (a region inside one row, a row inside one region…) clears the rest of that unit; a cell whose queen would leave some unit with no possible cell is ruled out.
3. **Difficile**: 2 or 3 units of one kind whose possible cells lie within 2 or 3 units of another kind clear the rest of those.
4. **Très difficile**: groups of 4, or one step of hypothesis: a cell whose queen leads, by tiers 1–3, to a unit with no possible cell is ruled out.

A level that these do not solve needs guessing: no rating ("hors niveau"). Size and number of steps also matter; how to combine them is decided after the measurement.

## D-017 — Campaign mode with tiers and lives (2026-12-08)

A "Parcours" mode next to free play (free play and the editor stay as they are, without lives).

- **Paliers of 10 levels**, the same pattern each time: facile, facile, moyen, facile, moyen, facile, moyen, difficile, difficile, très difficile. Difficulty is not a ramp: after each très difficile, the next palier starts easy again.
- **Sizes per tier**: facile 6–9, moyen 8–12, difficile 10–14, très difficile 13–16 (easy levels only exist on small boards, see the phase 6 measurement). Levels of one tier in a palier use different sizes, and sizes slide up their range from palier to palier.
- **Lives per level**: 3, and 1 for très difficile. A queen on a wrong cell (not in the solution) costs a life; the queen is removed and the cell gets a red cross (it cannot be played again).
- **At 0 lives**: the level restarts (same grid, board cleared, lives back) and the **win streak** goes back to 0. Each level won adds 1 to the streak.
- The level grid is deterministic: level n always gives the same grid (seeds tried in a fixed order until the rating matches the tier). Progress (current level, streak) is kept in the browser.
- The game knows the solution (from the generator) to detect wrong queens. Level files still never contain it (D-007); online, the check would be on a server.
- **Every 5th level shows its number** (owner, same day), drawn with the digit template on the smallest board from the level's size up to 16×16 where it fits and queens can be placed (it may exceed the tier's size range). Seeds are capped at 20 for drawn levels (200 otherwise); if none gives the tier, the closest rating is kept. Numbers that cannot be drawn (loops of 0, 6, 8, 9 trapping cells, 4+ digits) give a plain level.
- Implementation: `engine/campaign.ts` (levels, progress rules); the next level is searched in a worker while the current one is played. Drawing templates moved from `ui` to `engine` for this.

## D-018 — Campaign hints at the cost of a life (2026-12-08)

Owner request: a hint button in the campaign; a hint costs a life and must really unblock the player, not tick a random cell.

- The hint is the **next deduction of the logic solver (D-016) from the player's own board**: the easiest one available (one possible cell left; a unit confined to another; a cell that would empty a unit; a group of 2–4 units; a cell leading to a contradiction). It is shown on the board (cells that explain it framed in blue, cells to act on circled in orange, shapes not color alone) with a sentence explaining why.
- A cross the player put on a solution cell is pointed out first ("this cross is wrong").
- Queens on the board are always right in the campaign (wrong ones are refused), so the player's board is a valid start for the solver.
- Cost: one life, **never the last one** (button disabled at 1 life, so never in très difficile levels). The hint stays shown until the board changes; asking again needs a new life.
- **Owner's tests only**: with the dev server (`npm run dev`) hints are free and available at 1 life, button "Indice (gratuit en test)". A build always charges a life (`import.meta.env.DEV` is false there; checked that the build only uses the paid label).
- The logic solver now describes each deduction before applying it; ratings and campaign grids are unchanged (checked on 30 campaign levels and 120 ratings).

## D-019 — Stars, 3 lives everywhere, rules and teaching (2026-12-08)

After a simulated playtest (three player profiles on levels 1–30: a beginner is stuck from the first medium level; even an expert must guess in très difficile with 1 life and no hint), the owner accepted all proposals and chose:

- **3 lives on every level**, très difficile included (replaces "1 life" of D-017). Hints still cost a life and never the last one.
- **Stars per level**: 3 minus one per wrong queen and one per hint, at least 1 for a win. All lives and no hint = 3 stars. The best stars of each level are kept; a level already won can be **replayed** to improve them; a replay does not change the streak or the current level.
- A currency for another gameplay is considered by the owner but not decided: nothing built; stars are kept per level so they can feed it later.
- **"Comment jouer"** panel: rules, gestures, F/M/D/TD, lives, hints, stars; shown on the first visit of the campaign, then with a "?" button.
- **First palier = learning**: hints are free there (no life lost) but still cost a star.
- **Technique cards**: the first time a player meets a medium, hard and très difficile level, a short card explains the new kind of reasoning.
- Why the hint button is disabled is written on screen (not only on mouse hover).
- **Très difficile grids need at most 2 tier-4 deductions** (owner, after a second playtest: level 30 needed 5 and forced every profile to guess). Drawn très difficile levels try up to 60 seeds; a too hard grid counts as one tier off in the fallback; a drawing that gives no grid in its first 10 seeds is dropped for a plain level (level 100 loses its "100": its drawing almost never generates, 2 grids in 120 seeds, none très difficile).

## D-020 — A goal for stars: palier gate and medals (2026-12-08)

Owner: stars need a goal. Options shown (gate, medals, stars as currency); owner chose the recommendation:

- **Gate**: a palier opens only when the previous one has **20 stars of 30**. The first palier (learning, free hints) is exempt: palier 2 always opens. Locked: a screen says how many stars are missing and lists the previous palier's levels to replay.
- **Medals per palier**: bronze 20, silver 25, gold 30 (emoji and word, not color alone), shown under the palier track and in the level list.
- Playtest numbers behind the threshold (simulated, D-019 rules): a normal player gets 25–27 stars per palier, an expert 28–30, a beginner who never learns 18 in palier 1.
- Stars as a currency stay an open idea of the owner.

## D-021 — Amusement park theme (2026-12-08)

The owner wants the game to be their own, not a themeless copy of Queens: the theme is **an amusement park** (their passion; the "rollercoaster theme" idea F-32 from phase 0). After an analysis of star-progression puzzle games, the proposal is in `docs/game-design.md`: themed pieces, a park-building meta paid with tickets earned from stars, one new rule per zone of the park, healthy pacing without energy. Every detail there is still for the owner to decide.

## D-022 — Isometric board as an option (2026-12-08)

The owner wanted to see the park theme in the style of isometric park management games (pixel art, buildings on tiles), without copying any existing game's art. Three views were tried on the owner's phone (Xiaomi Mi 9T, about 393 CSS px wide):

- **Isometric**: ground drawn as the flat grid under one isometric matrix (colorblind patterns stay centred), each queen an entrance pavilion in volume (walls below one tile height, roof apex inside the cell behind, so only neighbour cells are covered: a neighbour of a queen never holds one), touching a pavilion targets its own cell. In portrait a diamond has a quarter of a flat cell's area (44 × 22 px at 8×8, 22 × 11 px at 16×16): wrong cells were easy to hit. In landscape with a fullscreen button (status, address and navigation bars hidden, landscape locked) the owner found it playable.
- **3/4 view** (square cells, pixel-art pavilion seen from the front): as precise as the flat board, but little volume. **Dropped.**

Decision:
- The isometric board stays as an **option**, next to the flat board, because it will not please every player. For now a "Vue" select in the free play preferences, marked "(essai)"; it moves to the settings menu in the art direction and UI/UX phase.
- On a phone held in landscape, the isometric board takes the whole height; a floating button switches to fullscreen and locks landscape.
- The flat board stays the default.

## D-023 — Lands of 50 levels, level grid, old-school cartoon pixel art (2026-12-08)

After playing the animated mockup (branch `mockup/park-ui`, `#maquette`) on their phone, the owner found it clean but without soul: generic "cute mobile game", the average of AI images. Decisions:

- **Lands**: the campaign is split into themed worlds called "Lands", **50 levels each** (5 paliers of 10; the palier gate D-020 and medals stay). Finishing a Land opens the next one, with its own color and park theme.
- **Level choice**: no drawn map (every new zone would need a new illustration). A **Land select screen** (cards with color, small scene, stars, progress, locked Lands) and, inside a Land, a **grid of level tiles** grouped by paliers. It stays animated (tiles, visitors walking around, emotes).
- **Art direction**: the owner's own taste, the late-1990s PC isometric theme park management genre: hand-placed cartoon pixel art, chunky outlines, fairground colors, **tiny visitors with exaggerated emotes and humour** (sick and throwing up after a ride, arms up screaming on a coaster, dizzy, heart eyes, angry, hungry, sleepy). It is a genre, not a copy: no sprite, interface, character or logo of RollerCoaster Tycoon or any other game; prompts for image AIs never name a game.
- Still open: the owner's answers on soul (favourite park memory, era and tone, palette, characters, drawing some sprites themselves), the Land names and themes, sound.

## D-024 — Park style in the game, drawings kept replaceable (2026-12-08)

The owner validated the second mockup (branch `mockup/park-ui`): "the layout is right; the drawings and the art direction must stay improvable, by an artist's drawings". They asked to bring the style into the game. Done in two steps, while the owner was away:

- **Skin** of every screen: cream and dark brown, chunky buttons with a hard shadow, pixel font (Pixelify Sans, OFL, bundled, no network) for titles and buttons. The pixel font's 5 reads like an S: numbers that matter (stars, level numbers) use a plain bold font.
- **Queen = festival kiosk seen from above** in the flat view (`src/ui/Queen.tsx`). The isometric view keeps its pavilions.
- **Visitors on paths above and below the board**, in free play and the campaign, reacting to the game: a new queen makes them cheer, a mistake (wrong queen in the campaign, conflict in free play) makes them sick or angry, a win keeps them cheering. Decorative only: never on a cell, never catch a touch, hidden from screen readers, still with reduced motion.
- **Campaign**: opens on the Land select (5 themed Lands, then the themes again with a number), then the 50-level grid of a Land (paliers, stars, medals, replay, current level, padlocks), then the level, which has a button back to the grid. The grid replaces the list of won levels. Engine: only `LAND_LENGTH`, `landOf`, `landFirst`, `landStars`; the palier gate (D-020) is unchanged.
- **Kept on purpose**: the 12 region colors and the colorblind patterns (validated for color vision deficiency); the plot grounds of the mockup are not used in the game.
- **Drawings are replaceable**: every drawing lives in `src/ui/park/` (and `Queen.tsx`), apart from layout and logic; `docs/art-guide.md` lists them with their sizes for an artist.
- Still for the owner: Land names and themes; whether an artist redraws the sprites (and in which format: our pixel grids, or PNG images); the rest of the mockup (victory screen, settings menu, mascot, tickets).

## D-025 — Screens laid out as in the mockup (2026-12-08)

The owner compared the game with the mockup: the level screen kept the old layout (title, buttons, palier strip "levels shown at the top", text lines), there was no settings screen and no victory screen. They chose to bring the mockup's layout in, **with the mascot, without tickets** (tickets have no use yet).

- **Every screen** starts with the same bar: round back button, title, gear for the settings. The Land select also shows the total stars.
- **Level**: bar "← Level N ⚙", hearts and stars as pills (timer pill if on), the board between its paths, sized so the whole level fits a phone screen, then the mascot with a speech bubble, then a big Hint button (with its cost) and icon buttons (undo, redo, empty the board). The palier strip and the text lines are gone: the grid shows the palier; tips, hints, mistakes, the tier and size, the palier goal and the replay note are said by the mascot. Out of lives: one big "restart the level" button.
- **Settings**: a screen drawn over the current one (a level in progress stays as it is): flat or isometric board with a small picture of each, switches for colorblind mode, auto crosses, timer. From the campaign: the rules. From free play: play my created grid, export, import, colors, pattern editor (moved there from the page).
- **Victory** (campaign): drawn over the level after the visitors cheered (1.4 s): stars popping in, fireworks, confetti, visitors with arms up, mascot, streak (or best stars of a replayed level), "replay this level" and "next level".
- **Mascot**: the mockup's living ticket, a placeholder drawing in `src/ui/park/Mascot.tsx`; same mood as the visitors.
- **Owner's follow-up**: every screen is exactly the window height (100dvh): the top bar stays, longer screens (Lands, grid) scroll under it, and on a level the board takes the height left by the other parts (a size container), so a level never scrolls. One centered column (30rem, the mockup's phone); on a computer (mouse, window from 900 px) 46rem, Land cards two by two and a palier's 10 levels on one row; a level in isometric view gets up to 80rem (the board is twice as wide as tall), the hint button stays at most 28rem. "The board matters most": visitors smaller (paths 560 × 76 instead of 360 × 76). Isometric view: the straight strips are replaced by a sandy path all around the diamond inside the board, with visitors on the two back sides only, so they never hide a cell. Free play: size, seed and buttons on one row, the help said by the mascot; its tools are in the settings.
- Sound, vibration and "confirm before closing" switches of the mockup are not shown: they do not exist in the game. The fullscreen button moved to the bottom corner (the gear holds the top one).

## D-026 — Source folders by concern, tests in their own folder (2026-12-13)

The owner read the code and found it badly sorted: tests next to the code, a flat `ui/`, one big French strings file, a flat `engine/`. They asked for a clean layout and approved the proposal as a whole:

- **`tests/`** at the root, same folders as `src/`; `bench/` stays apart (slow, not in `npm test`). An **`@/` alias** to `src/` (tsconfig `paths`, Vite and bench configs, no new dependency) is used by tests and benchmarks only; code inside `src/` keeps relative imports.
- **`engine/`** by concern: `core`, `solve`, `generate`, `play`, `campaign`, `io`. The campaign module (four topics in one file) is split into `levels`, `run`, `progress`, `lands`, with its tests.
- **`worker/`**: one folder per worker with its client.
- **`ui/`** by feature: `board`, `freePlay`, `campaign`, `editor`, `settings`, `shared`; `park` unchanged (D-024). **`app/App.tsx`** only picks the screen; free play moved out of it (`FreePlay`, `FreeGame`, `useFreePlay`), its state still held by the App so a level survives the other screens.
- **`i18n/fr/`**: one file per domain, merged into the same single namespace, so every key and `t()` call stays the same. Real i18next namespaces were not chosen: they would change every call for no gain with one language.
- **`styles/`**: the single CSS file split into one file per area, imported in the former order (later rules override earlier ones).
- **Follow-up** (owner's go, same day): `Editor.tsx` and `Campaign.tsx` split into one component or hook per file (editor canvas, bars, preview, feasibility hook, pure level helpers; campaign rules and level being played).
- **Not done** (on purpose): no barrel `index.ts` files (one more layer with no current need); `solverRowBitmask.ts` stays in `engine/solve/` though only tests and benchmarks use it.

## D-027 — A level screen that never moves: hearts and stars in the bar, a quiet mascot (2026-12-13)

The owner noticed many ways to tap the wrong cell. Cause, measured: the board took the height left by the other parts (D-025), so every change of the mascot's text resized and moved it (213 ↔ 262 px wide, 69 px down, twice per queen on a 393 × 780 phone). They asked for more board height, the hearts and stars on the back/settings row, and found the mascot's talk mostly useless. Choice among three options (mascot only when useful, no mascot on a level, a fixed one-line mascot): **the mascot speaks only when it is useful**.

- **Top bar of a level**: back, hearts, title with a small line under it (tier, "Rejeu" for a replay, timer), stars, gear. Round buttons 42 px there, pills compact; nothing is cut at 360 px wide. Free play: the level's size and seed and the timer under "Jeu libre".
- **Mascot**: only for a hint, a tip (with its "J'ai compris"), a mistake (wrong queen, last heart, queens in conflict), out of hearts, the free play win. Gone: the greeting with tier and size, "Bien joué", the replay explanation, the palier goal (the level grid shows it). Its bubble sits in a slot under the board, over the bottom path: it never pushes the board.
- **The board's size depends on the screen only**: it sits at the top of its area, and the slot under it keeps at least 3.25rem; on a phone in portrait that room was free anyway. Everything that appeared and disappeared around the board is gone or fixed: the hearts/timer row, the notes under the buttons (the hint button's small line says "garde ta dernière vie" instead), and the hint cost stays on one line.
- **Fullscreen** moved from a floating button (it covered the reset button in the isometric view) to the settings, under the board view.
- **Free play**: the gesture help moved from the mascot to the free play settings; the "Parcours" button no longer grows down (it took the board's room).

## D-028 — Free play in development only, the campaign alone in production (2026-12-13)

The owner wants free play available only in development, and the campaign only in production.

- `npm run dev`: unchanged, free play first with its tools (pattern editor, colors, import and export) and the campaign.
- Build (production): the app is the campaign; it opens on the rules (first visit) then the Land select, with no back button to free play. `#editeur`, `#couleurs` lead to the campaign.
- Done with `import.meta.env.DEV`, which the build replaces by `false`: the build drops free play, the editor, the colors screen and the generator worker (JavaScript 380 → 352 KB). Their French strings stay in the single strings object (a few KB).
- The editor and the colors screen were only reachable from free play's settings, so they follow it.

## D-029 — No visible scrollbar, anywhere (2026-12-13)

The owner wants no visible scrollbar on the Land select, the level grid, or any other screen, now or later.

- One global rule in `src/styles/base.css` (`scrollbar-width: none` and the WebKit equivalent on every element) replaces the Land select's own rule. Screens that are too long still scroll with the wheel, a finger or the keyboard.
- Written in `docs/conventions.md` so new screens keep it.

## D-030 — Addresses for every screen, guarded by the progress (2026-12-13)

The owner asked for a better router with detailed addresses, without letting an address open what the game has not unlocked (`/parcours/niveau/49` before level 49). Options proposed: a small router of our own or a library (React Router, TanStack Router); paths or a hash. Choice: **our own router, with paths**.

- Addresses: `/parcours` (Lands), `/parcours/land/2` (a Land's grid), `/parcours/niveau/14` (a level: the current one, or a replay if already won), `/regles`; in development `/` (free play), `/editeur`, `/couleurs` (the old `#editeur`, `#couleurs` are gone). The Land is not in a level's address: it follows from the number. Settings have no address (drawn over a screen).
- Guards (`src/router/routes.ts`, pure and tested): an address never opens more than the buttons would. Rules first until seen; a Land once its first level is reached; a level once reached; anything else goes to the current level's Land, unknown addresses to the Lands, dev-only screens to the Lands in production. The palier gate stays on the level screen, as from the grid. A redirect replaces the address, so the back button does not loop.
- The browser's (and Android's) back button walks back through the screens. In-app back buttons go back in history when that is where they lead, else replace the screen. "Next level" and the replay's "back to level N" replace the address: back then leads to the grid, not to the level just won. A page reload stays on the screen.
- Limit, said plainly: the progress is kept in the browser (localStorage) with no server, so someone with the developer tools can still change it. The router adds no new way in; closing that one needs a server.
- Hosting (D-008, local for now): every address must serve `index.html`. `npm run dev` and `npm run preview` do; a host needs a one-line rewrite rule (GitHub Pages needs a copied 404.html).

## D-031 — A title screen, and the game's name (2026-12-13)

The owner wanted a title screen before the campaign, in the park's look, simple.

- `/` is now the title screen, in production and in development: the game's sign, its line, the fairground scene with the mascot and two visitors, a big "Jouer" button to the Lands (first visit: the rules first, as before). In development a second button opens free play, which moved to `/jeu-libre`. Unknown and dev-only addresses lead to it; the Lands' and free play's back buttons ("Accueil") too. Addresses typed or shared to a screen still open that screen directly.
- Name chosen by the owner: **Ticket Royal** (the mascot is a ticket); also the browser tab's title. Line, chosen by the owner among proposals: "Les visiteurs arrivent. Tes chapiteaux sont prêts ?" (the player sets up tents, not queens).

## D-032 — Production on GitHub Pages (2026-12-13)

The owner wants the game hosted on GitHub Pages; replaces "local only" of D-008.

- `.github/workflows/deploy.yml`: on every push to `master` (or by hand), lint, tests, build, then publish `dist` with the official Pages actions (versions checked on 2026-12-13: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5; Node 22, as on the owner's machine).
- The site lives under `/<repository>/`: the build gets that base from `configure-pages` (`/` with a custom domain), and the router reads it (D-030).
- GitHub Pages cannot send every address to `index.html`: the workflow copies it to `404.html`, so an address opened directly or reloaded still starts the app (with a 404 status, which a game does not mind).
- One-time setup by the owner: a GitHub repository, its remote, Settings > Pages > Source "GitHub Actions", then a push (the agent never pushes).
