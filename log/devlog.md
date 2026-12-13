# Devlog

Newest on top.

## 2026-12-13 — Production on GitHub Pages (D-032)

- Owner: a workflow to host the game on GitHub Pages, like earlier projects. Started from the owner's latest one (meals-planning), action versions checked against their repositories, base path from `configure-pages`, `404.html` copy for addresses opened directly.
- Checked locally, not on GitHub (no remote yet): build with `--base=/ticket-royal/` plus the `404.html` copy, served by a small local server that answers like GitHub Pages (unknown path: 404 with `404.html`). Headless Chrome: title screen, "Jouer", rules, Lands, level 1 found by the worker, reload on the level, a level not reached typed in (to the grid), `/editeur` (to the title screen), pixel font loaded; no failed request, no page errors. The workflow file itself has not run yet.
- Found and fixed: on a first visit, closing the rules went back to the title screen instead of the Lands (D-031 put a screen before them).

### Still open
- Owner: create the GitHub repository, add the remote, set Pages to "GitHub Actions", push; then check the first run.
- Owner: the game still says "reine" in 31 French strings while the player sets up tents: rename them to "chapiteau"?
- Owner: try it on the phone (Android back button, taps on a big board).
- Owner: Land names and themes; artist and format for the drawings; tickets once they have a use.

## 2026-12-13 — Title screen, "Ticket Royal" (D-031)

- Owner: a title screen before the campaign, same look, simple. `src/ui/splash/Splash.tsx` at `/`; free play (dev) moved to `/jeu-libre`. Owner picked the name "Ticket Royal" among proposals, and asked for a line about tents and visitors, not queens.
- Checked: `npm run check` (63 tests). Headless Chrome, build and dev server, 393 × 780, 360 × 640, 1280 × 720: title screen fits without scrolling, "Jouer" leads to the Lands and their back button ("Accueil") back to it; `/parcours/niveau/3` still opens directly; `/editeur` leads to it in production and to the editor in dev; dev "Jeu libre" button and back. No page errors. Router checks of D-030 not rerun in full.

### Still open
- See the entry above.

## 2026-12-13 — Addresses for every screen (D-030)

- Owner: a better router, with detailed addresses and no way to open a level not reached by typing its address. Chose our own router with paths. `src/router/` (routes and guards, History API); the campaign's screen, level and replay now come from the address; settings close when their screen is left.
- Checked: `npm run check` (63 tests, 10 new on addresses and guards). Headless Chrome, 37 checks, all as expected, no page errors. Build: first visit goes to the rules then the Lands; at level 12, `/parcours/niveau/49`, `/niveau/13`, `/land/3` lead to Land 1's grid, `/niveau/012`, `/niveau/-1`, `/editeur`, `/couleurs`, unknown and `/` to the Lands, without a new history entry; level 12 and the replay of level 3 open by address and survive a reload; browser back and forward through Lands, grid, level; in-app back goes back in history; rules from the settings come back to the level with the settings closed; browser back with the settings open. Dev server: free play at `/`, Parcours and back, `/editeur`; a replay and a level won by hints, "next" replaces the address and back then leads to the grid.
- Found and fixed while checking: the settings opened again when coming back from the rules.

### Still open
- Hosting: the host must serve `index.html` for every address (D-030).
- Owner: try it on the phone (Android back button, taps on a big board).
- Owner: Land names and themes; artist and format for the drawings; tickets once they have a use.

## 2026-12-13 — Top bar title centered on the column

- Owner: "Parcours" is not aligned with the "Choisis ton land" banner. Cause: the title took the room left between the two sides, and the Land select's right side (star total and gear) is wider than its left (back button), so the title sat 37–38 px left of the column's center. The bar is now three columns whose two sides share the same width.
- Checked: `npm run check` (53 tests). Headless Chrome, dev server, 393 × 780, 360 × 640, 1280 × 720: title center vs column center on free play, Land select, level grid, level (hearts and stars), settings: within 1 px, except the Land select at 360 px wide, 4 px left (there the right side needs more than half the free room). No title cut.

## 2026-12-13 — No visible scrollbar, anywhere (D-029)

- Owner: no scrollbar on the level grid either, nor anywhere in the future. Global rule in `base.css`, the Land select's own rule removed, convention written.
- Checked: `npm run check` (53 tests). Headless Chrome with classic scrollbars, 393 × 700 and 1280 × 600, dev server: free play, its settings, colors, editor, Land select, level grid, level, the level's settings, rules: no visible scrollbar; every screen that is too long still scrolls with the wheel. No page errors.

### Still open
- On a computer, the wheel scrolls a screen only with the mouse over the centered column, not over the cream margins (since D-025); without a scrollbar this may feel stuck. Fix if the owner sees it: let the page itself scroll instead of the column.
- Owner: try it on the phone (taps on a big board, the bubble's place, the bar at your width).
- Owner: Land names and themes; artist and format for the drawings; tickets once they have a use.

## 2026-12-13 — Free play in development only (D-028)

- Owner: free play only in development, the campaign only in production. `App` is `DevApp` (unchanged) under `npm run dev` and `CampaignApp` in a build; the campaign's back button to free play is absent in production.
- Checked: `npm run check` (53 tests). The build has no generator worker any more and none of the free play, editor or colors code (searched for their class names; only French strings remain); JavaScript 380 → 352 KB. Headless Chrome: build opens on the rules then the Lands, no back button, level 1 played, back to the grid and the Lands; `#editeur`, `#couleurs`, `#parcours` all lead to the campaign; dev server still opens free play and `#editeur` the editor; no page errors.

### Still open
- Owner: try it on the phone (taps on a big board, the bubble's place, the bar at your width).
- Owner: Land names and themes; artist and format for the drawings; tickets once they have a use.

## 2026-12-13 — Level screen that never moves (D-027)

- Owner: many ways to tap the wrong cell; why does the board change size all the time? Measured: the board took the height left by the mascot's bubble, whose text changed with every reaction (free play, 393 × 780: 213 ↔ 262 px wide and 69 px down, twice per queen). Owner's choices: hearts and stars on the back/settings row, the mascot only when useful (D-027).
- Done: level bar with hearts, title, tier and timer line, stars; mascot only for hints, tips, mistakes, out of hearts, free play win, in a slot under the board drawn over the bottom path; board sized from the screen only; notes under the buttons removed (hint button says when the last heart blocks it); fullscreen button moved to the settings (it covered the reset button in iso); free play gesture help in its settings; "Parcours" button no longer stretched.
- Board width now (was): campaign 361 px at 393 × 780 (313, 296 with a hint), 328 px at 360 × 640 (200, 166 with a hint); free play 352 px at 393 × 780 (213 to 262), 241 px at 360 × 640 (195).
- Checked: `npm run check` (53 tests). Headless Chrome on the build, 393 × 780, 360 × 640, 1280 × 720, flat and iso, free play and campaign level 11: board size and place measured at start, after a line of crosses, a queen, a conflict, a hint, each tap of the hinted queen, a wrong queen down to the last heart, after the visitors' reaction: never moved. Bubble never over the board nor the buttons; title and line never cut; the page never scrolls. Editor and a replay solved to the victory screen again; settings show the fullscreen button; no page errors. Not tested on the owner's phone; fullscreen itself only checks out on a real phone.

- Then, owner: no visible scrollbar on the Land select. The screen still scrolls (wheel, finger) but hides its scrollbar. Measured in Chrome with classic scrollbars: Land select 0 px at 393 × 780 and 1280 × 720, the wheel still scrolls it; the level grid (unchanged, as a control) keeps its 15 px bar.

### Still open
- Owner: same for the level grid and the other screens that scroll?
- Owner: try it on the phone (taps on a big board, the bubble's place, the bar at your width).
- Owner: Land names and themes; artist and format for the drawings; tickets once they have a use.
- The isometric view on a phone in portrait leaves empty room under the diamond (the board is limited by the width).

## 2026-12-13 — Editor and Campaign split into smaller files

- Owner: go for the next phase (splitting the two big components left by D-026). Behaviour unchanged; code moved, not rewritten.
- Campaign: `Rules.tsx` and `CampaignGame.tsx` (the level being played) out of `Campaign.tsx`, which keeps the screens (Lands, grid, level) and the progress (449 → 228 lines).
- Editor: `Canvas`, `Swatch`, `TemplateBar` (shapes and digits), `ZoneBar` (zones, eraser, styles), `GeneratedPreview`, the `useFeasibility` hook and pure helpers `editorLevel.ts` (compact pattern, used styles, `withLook`) with 3 new tests (582 → 315 lines).
- Fix found on the way: the victory screen of a replayed level showed garbled text instead of its best stars (`★☆` double-encoded since D-025). Now "Ton meilleur : ★★☆".
- Checked: `npm run check` (53 tests). Headless Chrome on the build: editor (brush stroke, new zone, style, delete zone, digits that do not fit, a shape, digits, feasibility check, generate, muted background keeps the preview, export file downloaded, play in free play); campaign (rules from the settings, level 1 replayed and solved with hints up to the victory screen, back to level 2); no page errors. Same checks on the build before this phase to compare.
- Found, not fixed (pre-existing, same on the older build): when a hint is shown, the mascot bubble grows and the board shrinks (313 → 296 px wide at 393 × 780, 200 → 166 px at 360 × 640). The first tap of a double tap clears the hint, so the board grows back in under 50 ms and the second tap can land on another cell: on a phone, placing the queen a hint points at may fail and leave a cross.

### Still open
- ~~Board jump under a hint~~: solved by D-027.
- Owner: test on the phone; Land names and themes; artist and format for the drawings; tickets once they have a use.
- Fullscreen button (iso, bottom right) covers the end of the small note under the buttons on a phone.
- On a small phone (360 × 640) the flat board is 200 px wide: playable for 6 × 6 and 8 × 8, not measured for big boards.

## 2026-12-13 — Source folders by concern (D-026)

- Owner: tests should have their own folder; ui, i18n and above all engine should be better sorted. Proposal approved as a whole, CSS included. One commit per step, files moved with `git mv` and imports rewritten by a script (outside the repo).
- `tests/` mirrors `src/`, with an `@/` alias for tests and benchmarks. `engine/` in `core`, `solve`, `generate`, `play`, `campaign`, `io`; campaign split into `levels`, `run`, `progress`, `lands` (tests too). `worker/` one folder per worker. `ui/` by feature, `app/App.tsx` only routes, free play moved to `ui/freePlay/`. French strings in `i18n/fr/`, one file per domain. CSS in `styles/`, one file per area.
- Checked: `npm run check` after each step (50 tests, as before). French strings: the merged object is identical to the old one, key order included. CSS: the built stylesheet is byte-identical to the one before the split. Headless Chrome on the production build (393 × 780): free play (first level, seeded level, taps, undo), settings, colors screen and back (level kept), editor (digit drawn, grid generated, played in free play), campaign (rules, Land, grid, level 1 from the worker), no page errors. Free play screen compared with the build of the commit before the restructure: same DOM, same sizes.
- Not run: `npm run bench` (slow); the benchmarks typecheck and load with the new imports (`vitest list`).

### Still open
- Owner: test on the phone; Land names and themes; artist and format for the drawings; tickets once they have a use.
- `Editor.tsx` (582 lines) and `Campaign.tsx` (449 lines) are still big; splitting them is code work, not layout.
- Fullscreen button (iso, bottom right) covers the end of the small note under the buttons on a phone.
- On a small phone (360 × 640) the flat board is 200 px wide: playable for 6 × 6 and 8 × 8, not measured for big boards.

## 2026-12-08 — Screens laid out as in the mockup (D-025)

- Owner: "it is not the same as the mockup; where are the settings; why are the levels shown at the top". Brought in the mockup layout with the mascot, without tickets.
- Shared top bar (back, title, gear); level with hearts and stars pills, mascot bubble (tips, hints, mistakes, tier, palier goal, replay note), big Hint button and icon buttons; palier strip and text lines removed. Settings screen over the current one (view with pictures, switches, rules or free play tools). Victory screen. The flat board shrinks so the level fits a phone screen. Fullscreen button moved to the bottom corner.
- Checked: `npm run check` (50 tests). Headless Chrome at 393 × 780: free play, Lands, grid, level 1, settings over the level, switch to isometric and back, level 1 solved through the free hints up to the victory screen, next level; no page errors. Not tested on the owner's phone.

- Owner's follow-up on PC: top bar and content not aligned (content was 30rem, the bar 720 px); wider on a computer; always the window height; the board first, smaller visitors; in isometric, the path on the diagonal sides. Done: 100dvh screens with a sticky bar and a size container for the board; 46rem column with mouse and a wide window (Lands two by two, levels 10 per row); visitors about 35 % smaller; sandy path around the diamond, visitors on the back sides. Measured in headless Chrome at 393 × 780, 360 × 640, 1280 × 720, 1920 × 1040: page height = window height, level without scroll in flat and iso, bar and content aligned; flow up to the victory again without page errors.

- Then, owner: on PC the isometric board can be much wider. A level in isometric view gets a column up to 80rem on a computer: board 1248 px wide at 1920 × 1040 (was 704); at 1280 × 720 the height limits it. Hint button capped at 28rem.

### Still open
- Owner: test on the phone; Land names and themes; artist and format for the drawings; tickets once they have a use.
- Fullscreen button (iso, bottom right) covers the end of the small note under the buttons on a phone.
- On a small phone (360 × 640) the flat board is 200 px wide: playable for 6 × 6 and 8 × 8, not measured for big boards.

## 2026-12-08 — Park style in the game (D-024)

- Mockup v2 on `mockup/park-ui`: Land select with animated pixel scenes, 50-level grid by paliers, pixel visitors with 8 emotes around the board (isometric and top view, on paths), pixel font. Owner: "the layout is right; the drawings can be improved later by an artist". Then, in the game (master):
- Skin: cream and brown, chunky buttons, Pixelify Sans 5.3.1 (OFL, bundled) for titles and buttons; numbers in a plain bold font (the pixel 5 reads like an S, checked at weights 400 to 700).
- Queen drawn as a kiosk seen from above; visitors on paths above and below the board, reacting (new queen, mistake, win), in free play and the campaign.
- Campaign: Land select, then the Land's level grid, then the level; `landOf`, `landFirst`, `landStars` with tests.
- Checked: `npm run check` (50 tests). Headless Chrome at phone size (393 px): free play with a conflict (crowd reacts), isometric view, campaign with fake progress at level 24 (Lands, grid, level 24 opened, level 12 replayed from the grid), no page errors. Not tested on the owner's phone yet; not measured: performance of the animated visitors on a big board.

### Still open
- Owner: Land names and themes; artist and format for the drawings (`docs/art-guide.md`); victory screen, settings menu, mascot, tickets from the mockup.
- Isometric view in the game: paths are straight above and below the board; the mockup has a path all around the diamond, not ported yet.
- Landscape fullscreen hides the paths (no room).

## 2026-12-08 — Art direction mockup and Lands (D-023)

- Owner generated concept images (ChatGPT, Gemini) into `moodboard/` (git-ignored, never shipped). Mockup built from both on branch `mockup/park-ui`, route `#maquette`: island map with zones and animated path, 6×6 isometric park board from the real generator (one ground per plot, kiosks that drop and bounce, mascot reacting, hearts breaking), victory (stars, fireworks, confetti, tickets, cheering visitors), settings with the view choice. Checked in headless Chrome at phone size, a level solved through hints, no page errors.
- Owner played it on their phone: clean but no soul, "a project made by AI". Direction given: Lands of 50 levels chosen from a grid (no drawn map), old-school cartoon pixel art of the late-1990s park management genre, visitors with funny emotes. Recorded as D-023; new image prompts given (no game named).

### Still open
- Owner's answers on soul (park memories, era, tone, palette, characters, drawing sprites), Land names and themes, sound.
- Second mockup in the new style after the owner's new concept images.
- Branch `mockup/park-ui` is not merged: it is a mockup, not game code.

## 2026-12-08 — Park theme and isometric board (D-021, D-022)

- Owner wants the game to be their own: analysis of star-progression puzzle games, theme chosen: amusement park. Proposal in `docs/game-design.md` (park-building meta with tickets, one new rule per zone, healthy pacing).
- Isometric mockup on a canvas, then an experiment in the app: `IsoBoard` (ground under one isometric matrix, colorblind patterns kept, entrance pavilions in volume with a hit test on the building, back-to-front drawing).
- Owner tested on their phone over the local network (`npx vite --host`; in PowerShell `npm run dev -- --host` loses the `--`). Portrait: board too small, wrong cells easy to hit (a diamond is a quarter of a flat cell). A 3/4 view with square cells was tried, then dropped. Landscape with the board first and a fullscreen button (hides the bars, locks landscape): playable.
- Decision D-022: isometric board as an option ("Vue" select, flat by default); the 3/4 view removed, a saved "top" view falls back to flat.
- Checked in headless Chrome: 8×8, 16×16, colorblind, campaign, touch taps on cells and on a pavilion roof, no page errors. Fullscreen and orientation lock only checked by the owner on their phone.

### Still open
- Phone layout: board small, controls take most of the screen (art direction and UI/UX phase).
- In landscape the campaign hearts and hint button are below the board (scroll to reach them).
- Colorblind patterns look busy on the isometric board on a small screen.
- The fullscreen button floats over the board corner; no real menu yet.
- `public/image.png` (owner's screenshot) must not ship: delete it.

## 2026-12-08 — Palier gate and medals (D-020)

- Engine: `palierStars`, `medalFor` (20/25/30), `lockedBy` (first level of a palier from 3 on, previous palier under 20 stars). Tests for sums, medals and the gate.
- UI: locked screen with the missing stars and the previous palier's levels to replay; line under the palier track (stars, medal, goal); level list grouped by palier with medals; rules panel mentions the gate and medals.
- Browser check: level 21 with palier 2 at 17 stars → locked; replay level 11 at 3 stars → 19, still locked; replay level 19 at 3 stars → 21, bronze, level 21 opens. No page errors.

### Still open
- Levels won before stars existed count 0 stars: an existing save past palier 2 may be locked until those levels are replayed.

## 2026-12-08 — Second playtest and très difficile cap

- Same simulation with the D-019 rules, levels 1–40: beginner 55 stars, 3 stars on 16/40, guesses on 17/40 (all after palier 1; the simulated beginner never learns); normal 103 stars, 3 stars on 28/40, guesses on 1/40; expert 114 stars, 36/40, guesses on 1/40. The one guess for both: level 30 (5 moves-ahead deductions, others 1).
- Owner chose to cap très difficile grids at 2 such deductions. Drawn "30": 1 valid grid in about 12 seeds, so drawn très difficile levels try up to 60 seeds; a drawing with no grid in its first 10 seeds is dropped (level 100: drawing lost, now a plain très difficile).
- Levels 1–30: only level 30 changed (seed list compared). Levels 10–100 by tens: all très difficile with 1–2 such deductions; search 0.1–10.7 s (level 30 7.7 s, level 100 10.7 s), done in the background while the previous level is played.
- Playtest after the change: normal 104 stars, guesses on 0/40; expert 116 stars, 0/40; beginner unchanged.

### Still open
- Level 100 is no longer drawn; long numbers with loops often cannot be drawn with a playable très difficile grid.
- On a reload at a drawn très difficile level the wait can reach about 10 s (Node timing; browser not measured).

## 2026-12-08 — Playtest, stars and teaching (D-019)

- Owner asked for a playtest of the campaign as a beginner, a normal and an expert player. Simulated with the logic solver (each profile limited to tiers 1, 1–2, 1–3; a hint when stuck), campaign levels 1–30, old rules (1 life in très difficile, no hint there):
  - beginner: stuck from level 3 (first medium, 9 hints needed); 18 of 30 levels impossible without guessing;
  - normal: medium fine, hard 1–2 hints, très difficile 2–5 hints with no hint allowed: 3 of 30 impossible;
  - expert: only très difficile blocks (1–5 steps of tier 4): 3 of 30 impossible.
  - Screen review: rules and gestures not explained in the campaign; F/M/D/TD and the disabled hint explained only on mouse hover.
- Owner accepted every proposal and chose 3 lives everywhere plus stars (all lives, no hint = 3 stars); a currency is an open idea, not built.
- Engine: `Run` (lives, red crosses, hints, stars lost) inside `Progress` with `stars`, `seenRules`, `seenTips`; `runWrongQueen`, `runHint` (free in palier 1), `starsFor`, `afterWin`, `afterReplayWin`. Old saves are read (level and streak kept, stars unknown).
- UI: `? Comment jouer` panel (9 points, shown on the first visit), technique card on the first medium, hard and très difficile level, stars in the palier track and on win, `Niveaux réussis` list to replay a level (streak and current level untouched), hint label `offert, −1 ★` in palier 1, the reason for a disabled hint written under the buttons.
- With the new rules, from the same simulation: palier 1 finishable by everyone (free hints); très difficile levels 10, 20, 30 need 3, 2, 5 hints for the normal profile and 1, 1, 5 for the expert: with 2 paid hints possible, level 30 still needs a guess for both (not re-simulated, computed from the table).
- Browser check (headless Chrome): first visit shows the rules; level 1 free hint keeps 3 lives, stars 3 → 2, win `★★☆`; old save at level 3 read (2 lives, 1 red cross, levels 1–2 marked ✓), medium card shown then closed; replay of level 1 without hint → 3 stars, streak and level 3 unchanged; level 20 très difficile: 3 lives, a paid hint → 2. No page errors.

### Still open
- Very hard levels can still need more than 2 hints (level 30): to watch in real play.
- Stars of levels won before this change are unknown (shown ✓, ☆☆☆ in the list until replayed).
- Currency idea of the owner: not designed.

## 2026-12-08 — Campaign hints (D-018)

- Owner was stuck on campaign level 8 (screenshot); the next step needed was a cell that would empty a region, then a group (rows 1, 3, 5 only in 3 regions). Owner asked for a hint button costing a life, that really unblocks.
- `logicSolver.ts`: each technique now returns a described `Deduction`, then `applyDeduction`; `nextDeduction` exported. Same ratings and campaign grids as before (diff on 30 campaign levels and 120 ratings with step counts: identical).
- `hint.ts`: `findHint(level, solution, marks)`: wrong cross first, else the next deduction from the player's board, else (not expected) the queen of the tightest row. Test: levels 6×6 to 14×14 solved by following hints only, no hint ever crosses a solution cell.
- UI: `💡 Indice (−1 vie)`, disabled at 1 life and while a hint is shown; blue inner frames for the reason, orange dashed circles for the cells to act on, a sentence below the board. A first try with a blue wash over cells mixed with region colors into new-looking colors: replaced by frames.
- Browser check (headless Chrome): owner's level 8 position replayed: hint 1 = "a queen on the circled cell would empty this region" (the same cell as the manual hint), 3 → 2 lives; after crossing it, hint 2 = "rows 1, 3 and 5 only have room in 3 regions" with 9 cells circled, 2 → 1 life, button then disabled; reload keeps 1 life. No page errors.

- Owner request: free hints for the owner's tests only: free on the dev server (`import.meta.env.DEV`), paid in any build.

### Still open
- Not tried by the owner; sentences may need rewording after use.
- Hints are not available in très difficile levels (1 life): by design of "never the last life", to confirm with the owner.

## 2026-12-08 — Fix: two regions looked like one (muted background)

- Owner report (screenshot, campaign level 5, 9×9 with "5"): two separate regions shared the pale grey with dots, two others the pale cream with stripes; the board read as 7 regions instead of 9.
- Cause: with the muted background, the coloring only kept neighbours apart and reused one of the 6 pale styles for far-apart regions, instead of the vivid fallback D-015 describes.
- Fix: with the muted background every region gets its own style, pale ones first, then vivid ones the owner did not use (6 + 12 always cover 16 regions). Test: every region distinct for sizes 6, 9, 10, 16. Browser: level 5 shows 9 colors for 9 regions, level 50 (14×14) 14 for 14.

### Still open
- On big boards several background regions now take vivid colors and compete with the drawing (level 50: a large orange region). More pale styles would avoid it: owner decision.
- Free play from 13×13 on still reuses vivid styles for far-apart regions (12 styles for up to 16 regions): same risk of confusion, not changed.

## 2026-12-08 — Phase 7: campaign mode (D-017)

- Owner design: paliers of 10, difficulty not a ramp (easy again after each très difficile), 3 lives per level and 1 for très difficile, wrong queen removed with a red cross, 0 lives = restart and lost streak, sizes sliding up over paliers; and the level number drawn every 5th level.
- `engine/campaign.ts`: `campaignStep` (tier, size, lives, text), `drawingFor`, `campaignLevel` (seeds in a fixed order until the logic rating matches), progress rules (`afterWrongQueen`, `afterWin`, `afterRestart`). Templates moved to the engine.
- UI: `#parcours` screen with level, palier track (F/M/D/TD, done ✓), hearts, streak and record; `useGame` takes a queen guard; blocked cells drawn as a red framed cross; progress in localStorage `queens.campaign` (lives and red crosses too, so a reload does not give lives back).
- Search time per level (`bench/campaign.bench.test.ts`, Node): levels 1–20 mostly under 0.3 s; level 20 (drawn "20", TD 13×13) 4 s; drawn TD levels 100 and 210 found no TD grid in 40 seeds (25–33 s) and fell back to difficile, so drawn levels are now capped at 20 seeds (not re-measured after the cap); level 105 could not be drawn at 11×11, now drawn at 12×12. The next level is searched while the current one is played.
- Numbers drawable (digits fit and queens can be placed): 17 of 19 multiples of 5 below 100, 136 of 180 from 100 to 995, 36 of 201 from 1000 to 2000.
- Browser check (headless Chrome, built app): level 1 (6×6) 3 wrong queens → hearts 2 then 0, red crosses, same blocked cell costs nothing, "Plus de vies" then restart with 3 hearts; solved → "Niveau 1 réussi", streak 1; reload → level 2, streak kept; levels 5 and 10 show "5" and "10" (about 1 s to prepare); level 10 one wrong queen → 0 lives, streak 0. No page errors.

### Still open
- Not played by the owner; tier thresholds and sizes untested with players.
- Drawn TD levels at 15–16 may be rated difficile instead (fallback); worst search time with the 20-seed cap not measured.
- 4-digit levels are rarely drawn (36 of 201).

## 2026-12-08 — Phase 6: logic solver and difficulty measurement (D-016)

- Owner asked what makes a level hard and whether easy/medium/hard/very hard levels can be made; go for a logic solver and a measurement first.
- `src/engine/logicSolver.ts`: solves step by step with the easiest deduction available (tier 1 singles; tier 2 confinement and cells that would empty a unit; tier 3 groups of 2–3 units; tier 4 groups of 4 and one-step hypothesis checked with tiers 1–3). Rating = hardest tier used; stuck = needs guessing. Test: on 48 generated levels (5×5 to 10×10) every solved level gives the true solution.
- Measurement (`bench/difficulty.bench.test.ts`, 100 generated levels per size, current generator):

| size | easy | medium | hard | expert | needs guessing | rating median / max ms | mean steps |
|---|---|---|---|---|---|---|---|
| 6 | 11 | 81 | 6 | 2 | 0 | 0 / 1 | 11 |
| 8 | 3 | 79 | 15 | 3 | 0 | 0 / 3 | 15 |
| 10 | 3 | 45 | 47 | 5 | 0 | 0 / 4 | 20 |
| 12 | 0 | 37 | 53 | 10 | 0 | 1 / 13 | 24 |
| 14 | 0 | 26 | 54 | 20 | 0 | 1 / 26 | 27 |
| 16 | 0 | 15 | 48 | 37 | 0 | 2 / 663 | 33 |

- Reading: no generated level needed guessing in 600; difficulty grows with size; "easy" (singles only) almost never happens past 8×8 and never past 10×10, so an easy big level cannot be had by drawing seeds, the generator would have to be steered. Rating is cheap (a few ms), so rating every generated level is affordable.

### Still open
- Owner to decide how to turn this into levels (tiers per size, combine with size and steps) and whether to steer the generator for easy big levels.
- Tier thresholds are untested with players.

## 2026-12-08 — Drawing help in the editor (D-015)

- Owner feedback: pixel art at 16×16 is hard (tried a face). All four helps chosen; plus "Tout effacer" must also delete zones.
- Muted background (6 pale styles + patterns, file field `background`), fill/rectangle/mirror tools, split zone named in the error, templates (digits, heart, star, egg, tree, face), feasibility line, full reset.
- Engine: queen placement now checks that every painted zone still has a free column on a remaining row (the old "last row" check let the random search waste its budget: a tree at 11×11 found nothing in 200k nodes, a placement exists); generation stops at once with `no-queen-placement` when no placement exists (it used to run its 50 attempts).
- Bug found by the browser check: editing during a generation did not cancel it, so its result (or failure) landed on the new drawing. Editing now cancels it.
- Template generation, 10 seeds each (ok / median ms):

| template | 10×10 | 12×12 | 16×16 |
|---|---|---|---|
| heart | 10/10, 13 | 10/10, 103 | 10/10, 149 |
| star | 10/10, 9 | 10/10, 21 | 10/10, 286 |
| egg (3 bands) | 10/10, 36 | 10/10, 87 | 10/10, 3042 |
| tree | 10/10, 10 | 10/10, 44 | 10/10, 612 |
| face | 10/10, 79 | 10/10, 219 | 6/10, ~4400 |

  Face at other sizes: 11×11 0/10, 13×13 7/10, 14×14 9/10, 15×15 3/10. The editor tries up to 20 seeds, and the feasibility line says "Difficile" for these.
- Browser check (headless Chrome): heart 12 and "16" 12 shown "Faisable" in 0.1 s; "16" replaced the heart after a confirmation; "Tout effacer" leaves 1 zone and no painted cell; two one-cell zones on one row shown "Impossible" and Generate stops at once; face 11 "Difficile", face 12 generated. Rectangle, fill and mirror checked cell by cell. No page errors.

### Still open
- Face template weak at 11×11 and 15×15 (odd sizes); not investigated further.
- The muted palette is not checked by eye by the owner ("Voir les couleurs" now shows the 6 background styles too).

## 2026-12-08 — Editor work survives a reload (D-014)

- Owner feedback: every dev-server reload lost the drawing; wanted a direct way to play the created level instead of export/import.
- `ui/editorStorage.ts` (load with validation and uniqueness re-check, save); the editor saves on every change; screen kept in the URL hash; "Jouer ma grille créée" button on the game screen.
- Browser check (headless Chrome, real reloads): drawing, zone color and preview survive a reload in the editor; after an edit the preview is gone (also after reload) but the created level stays; on the game screen, after a reload, "Jouer ma grille créée" loads the 10×10 motif level. Button disabled when nothing was created. No page errors.

### Still open
- A game in progress is not saved across reloads (owner to say if wanted).

## 2026-12-08 — Editor tries seeds by itself (D-013)

- Owner feedback: the editor is good, but at 16×16 a seed sometimes gives no level and choosing seeds brings nothing. The seed field is gone from the editor; generation tries up to 20 random seeds in a row (progress shows "graine k sur 20"), then asks to retouch the drawing.
- Browser check: the "16" in 10×10 generates on the first seed, the button becomes "Générer une autre grille", export and play unchanged. No page errors.

### Still open
- The 20-seed path on a hard 16×16 drawing was not run in the browser: per the benchmark, the hardest sample (doubled "16", 16/20 seeds) would fail 20 seeds in a row with a probability around 1e-14, at about 2–5 s per failed seed.

## 2026-12-08 — Phase 5: pattern editor (D-012)

- Owner confirmed D-009 and D-010, then asked for themed grids (a "16" on December 16, an Easter egg) drawn by hand. Decisions in D-012.
- Engine: `pattern.ts` (validation, free groups, target queens with one per painted region and at least one per group of free cells); `generateLevel({ pattern })` keeps painted regions as ids 0..k-1 and never changes them; a target whose start already has a second solution is redrawn (up to 200 times per attempt). Without a pattern the generator gives exactly the same levels as before (65 size/seed pairs compared).
- File format version 2: optional `styles` (owner's colors for the painted regions); version 1 still read. `regionStyles` keeps chosen styles.
- UI: "Éditeur de motifs" screen (brush, eraser, zones, 12 swatches always showing their pattern, live validation message, generate with seed/🎲/cancel, preview, play, export).
- Benchmark (`bench/patterns.bench.test.ts`, 20 seeds, default limits):

| drawing | ok | median ms | max ms |
|---|---|---|---|
| "16" 10×10 / 12×12 / 14×14 / 16×16 | 20/20 each | 8 / 50 / 140 / 557 | 52 / 127 / 301 / 1753 |
| "25" 10×10 → 16×16 | 20/20 each | 14 → 802 | 120 → 2337 |
| "16" doubled, 16×16 (80 painted cells) | 16/20 | 2230 | 4937 |
| egg 8 / 12 / 16 | 20/20 each | 3 / 44 / 146 | 21 / 205 / 1502 |
| egg in 3 bands 8 / 12 / 16 | 20/20, 20/20, 19/20 | 9 / 77 / 876 | 45 / 304 / 5699 |

- Two causes of failure found and fixed before that table: an enclosed free pocket (the hole of a "6") that no free region could reach, and starts with a second solution (horizontal bands).
- Browser check (headless Chrome): draw a "16" in 10×10, a stray cell shows "Une zone est coupée en morceaux", eraser clears it, color picked for zone 2, generated in 56 ms with seed 1612, drawing kept exactly, export contains `"styles": [0, 5]`, "Jouer cette grille" opens it in the game. No page errors. Fixed on the way: choosing the eraser hid the color row and made the canvas jump.

### Still open
- A pocket enclosed by a drawing becomes a 1-cell region (a given queen); paint it to avoid that. Region sizes in general are still uneven.
- Not checked by the owner yet: the editor itself, on PC and tablet.

## 2026-12-08 — Automatic crosses and dead units (D-011)

- Owner feedback after playing every size by mouse: all fine; asked for optional automatic crosses around a queen, and whether a wrong queen misleads the player.
- Engine: new mark `AUTO_CROSS`, `addAutoCrosses`, `pruneAutoCrosses`, `deadUnits` (tested). UI: option checkbox (off by default), lighter automatic crosses, dead units outlined in dashed red with a "!" badge.
- Browser check (headless Chrome, 6×6): option off by default; a queen on (2,2) adds 18 automatic crosses, removing it leaves 0; undo removes queen and crosses in one step; dragging across a full row shows one dead marker. No page errors.
- Housekeeping: a benchmark worker from the night (24×24 run without caps, then left running) used a CPU core for ~9 h; stopped. The solver benchmark no longer runs 24×24.

### Still open
- The lighter automatic cross is not checked by eye yet (owner).
- Pending from earlier: D-009/D-010 confirmation, palette by eye, real tablet, region sizes, phase 5 questions.

## 2026-12-08 — Phase 4: import / export

- `src/engine/levelFile.ts`: format `{ format: "queens-level", version: 1, size, regions: rows }`. No solution, no seed (a seed regenerates the solution), file name without seed. Export and import both prove uniqueness (node cap 2M; error `too-hard` if hit). Each failure has a code and a French message.
- Tests: round trip, broken JSON, wrong format/version/cell count, several solutions (import and export), no solution.
- Browser check: export downloads `queens-8x8.json`, re-import after generating another level restores the same grid, a 6×6 striped file is refused with "Cette grille a plusieurs solutions." No page errors.

### Still open
- Phase 5 (pattern editor) needs owner decisions before starting (see the end-of-night summary).

## 2026-12-08 — Phase 3: game interface

- Engine: `game.ts` (marks, conflicts, win), `coloring.ts` (unique style per region up to 12, greedy coloring above, tested: no two neighbours alike on 60 generated 13–16 levels).
- UI: one SVG board (region colors, thin cell lines, thick region borders), gesture D-005 in `useGame` (double tap = one undo step, drag = one undo step), undo/redo/reset, conflicts shown by a dashed red frame **and** a "!" badge (not color alone), win message, optional timer (off by default), colorblind mode with 12 patterns (remembered in localStorage), palette preview screen ("Voir les 12 couleurs"). Queen = `Queen.tsx` only.
- Checked in headless Chrome (puppeteer, outside the repo): levels 6, 9 and 12 played to "Bravo" by mouse (each confirmed unique by an independent brute force in the script); touch emulation on a tablet viewport: tap, double tap, tap on queen, drag all behave as D-005. 16×16 seed 42 generated in ~0.2 s through the worker. No page errors.
- **Not verified**: a real tablet (owner); colors and patterns by eye (owner, palette screen).

### Still open
- Region sizes are uneven: 1-cell regions (a given queen) appear, and at 16×16 one region can be very large. Shapes/difficulty to discuss with the owner.
- Design left for later, as asked.

## 2026-12-08 — Phase 2: generator

- First version (grow regions, move cells while a 2nd solution exists) failed often from 10×10 (stuck cells) and took ~8.6 s per 16×16 level once fixed with a "shrink towards the stuck cell" move. A greedy "move the most frequent cell" variant was slower (randomness avoids loops); dropped.
- Solver: pigeonhole rule (groups up to 4, tuned by measurement: 2, 3, 4, 6 tried) cut nodes ~20×; unassigned cells (-1) supported.
- Generator rewritten as constructive growth + repair (D-010). `npm run bench` generator table:

| size | ok | median ms | max ms | mean attempts | mean checks |
|---|---|---|---|---|---|
| 4 | 20/20 | 1 | 3 | 1.0 | 12 |
| 8 | 20/20 | 3 | 6 | 1.0 | 67 |
| 12 | 20/20 | 19 | 150 | 1.3 | 231 |
| 14 | 20/20 | 51 | 313 | 1.8 | 493 |
| 16 | 20/20 | 128 | 761 | 1.9 | 713 |

- Web Worker (`src/worker/`): one worker per generation, progress every 20 checks, cancel = terminate. Not exercised in a browser yet (comes with the UI).
- Tests: every size 4–16 × 3 seeds gives a valid level whose only solution is the target; same seed → same level.

### Still open
- D-009 and D-010 provisional until the owner confirms.
- Region shapes not reviewed visually yet.

## 2026-12-08 — Phase 1: solver and benchmark

- `src/engine/solver.ts`: backtracking on the most constrained unit (row, column or region), bitset propagation: a cell that attacks every candidate of an open unit is removed. Counts solutions up to a limit (2 proves uniqueness), optional node cap.
- `src/engine/solverRowBitmask.ts`: row-by-row bitmask baseline. `bench/satSolver.ts`: MiniSat via logic-solver.
- Tests: both engine solvers match a brute-force reference on 160 random levels (4×4 to 7×7).
- Benchmark (`npm run bench`, table in D-009): propagation wins up to 16×16 (median < 1 ms) but has a heavy tail (178 ms worst at 16, gives up on 7/20 at 24). Confirms D-004.

### Still open
- D-009 is provisional until the owner confirms.
- Heavy tail of the solver: re-measure on the generator workload.

## 2026-12-08 — Phase 0: framing

- Scaffolded with `create-vite` 9.4.0 (`react-ts`): Vite 8.4, React 19.3, TypeScript 7.0, oxlint 1.94 (the template replaced ESLint with oxlint).
- Added Vitest 5.1.2, i18next 27.2.11, react-i18next 18.0.3. Strict TS + `noUncheckedIndexedAccess`.
- Wrote AGENTS.md, docs (spec, architecture, conventions, roadmap, decisions D-001 to D-008) and `.claude/settings.json` (denies push and history rewrites).
- `npm run check` green on the skeleton.

### Still open
- Rollercoaster theme: what replaces the queen (front car suggested) — owner to decide later.
- Owner overnight go (2026-12-08): build phases 1 to 4 without stopping, functional game first, design later.
