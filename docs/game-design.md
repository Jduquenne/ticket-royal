# Game design: the amusement park theme (draft for the owner)

Status: **proposal**, nothing built. The owner chose the amusement park theme (D-021); every point marked **Owner** is a decision still to take. Written 2026-12-08.

## 1. Vision

*Solve logic puzzles to build your own amusement park.*

The puzzle stays a Queens-like logic puzzle (one piece per row, column and region, pieces never touch, one solution found without guessing). The theme gives the pieces a meaning, the stars a use, and the campaign a place: the park itself.

Mechanics of the star-puzzle genre are free to use; the name, world, art and characters must be the owner's own, never imitating an existing game or a real park's brands (no real park names, logos or characters).

## 2. The puzzle, themed

| Today | In the park |
|---|---|
| Queen | An **attraction** placed on a plot |
| Region | A **plot** (parcelle) of the park |
| "Queens never touch" | Rides need room around them for their queue |
| Cross | "Nothing here" (a path, a bench) |
| Red cross (wrong queen) | Unchanged meaning, themed look |

**Owner**: the piece icon. Options: one generic ride icon (simplest); the icon changes per world (carousel in world 1, coaster car in world 3…); one icon per plot color (richer, more art).

**Tried (D-022)**: an entrance pavilion with a pyramid roof in its plot's color, on an isometric board offered as an option next to the flat board.

## 3. The meta: building the park

The genre's strongest loop: stars earned in levels are spent to build something the player cares about.

- **Stars stay a score** (they open paliers, D-020, and give medals). Spending never lowers them.
- **Tickets are the currency**: every star earned also gives tickets (proposal: 1 star = 10 tickets; a gold medal gives a bonus). Tickets buy rides and decorations.
- ~~The park map is the campaign screen~~ (replaced by D-023: Land select and level grid). Where the player builds rides with tickets is open again: for example in the small scene of each Land card, which grows as rides are bought.
- Rides only decorate and grow a **visitor count** (a cosmetic score). No ride changes the puzzle rules, so no "pay to win".
- Later, the owner's other gameplay idea can spend the same tickets.

**Owner**: currency name (tickets?), exchange rate, ride catalogue and prices, whether a ride can be upgraded.

## 4. Lands: one new mechanic per Land

D-023: the campaign is made of **Lands of 50 levels** (5 paliers of 10). The table below was written for zones of a map; read "Land" for "zone". Land names and themes are still for the owner.

Genre lesson: long campaigns stay fresh by adding one new rule per world, introduced gently (a technique card, a first easy level), then mixed with the others. Each variant must keep a unique solution reachable by logic, so the generator, both solvers and the hint must learn it.

| Zone of the park | Variant | Puzzle effect | Engine work |
|---|---|---|---|
| L'entrée (paliers 1–3) | none | learn the base rules | done |
| Le chantier | **Blocked cells** (construction works) | less room, new deductions | small: cells that can never hold a piece |
| La gare du grand huit | **Given pieces** (stations already built) | a starting point; good for teaching | small: pre-placed pieces |
| Le grand plateau | **Double plot**: one big region holds 2 pieces | breaks habits | medium: region count no longer equals size |
| Le train fantôme | **Fog**: some plots hidden until a neighbour is solved | atmosphere | large: what the player sees changes the logic |
| Les montagnes russes | **Linked cells** (a piece here needs one there) | truly new reasoning | large: new rule in every solver |

Recommended order: by engine effort (blocked cells, given pieces, double plot), each measured like the campaign (difficulty spread, generation time) before the next.

**Owner**: zone names, order, which variants at all.

## 4b. Art direction (D-023)

- Old-school cartoon pixel art of the late-1990s PC isometric theme park management genre: hand-placed pixels, chunky outlines, bright fairground colors, slightly cheeky humour.
- Tiny visitors (12–16 px) with exaggerated emotes in bubbles: sick and throwing up, screaming with arms up on a ride, dizzy, heart eyes, angry, hungry, sleepy, laughing.
- Original sprites, interface and characters only; never a copy of an existing game.
- Soul comes from the owner: their park memories, an era and a tone, a palette, characters, maybe sprites they draw themselves.

## 5. Drawn levels

Every 5th level keeps its drawn number; the theme adds more: ride silhouettes, an opening date. Templates come from the existing editor.

## 6. Healthy pacing (no energy)

The owner wants no energy system and worries about players spending too long. Proposals:

- **End of palier = end of a day at the park**: a recap screen (stars, medal, tickets, the new ride), a natural place to stop.
- **Optional closing time**: after a number of levels in a day, "the park is closing": a friendly message suggesting a break, nothing locked.
- Avoid what creates compulsion: daily streaks that are lost, rewards that expire, timed offers.

**Owner**: closing time yes or no, and after how many levels.

## 7. Suggested phases

1. **Theme pass**: ride piece, park words in the UI, park look of the campaign screen. No rule change.
2. **Park map and tickets**: plots per palier, catalogue, building, visitor count.
3. **End of day recap** (and closing time if chosen).
4. **Variants**, one per phase in the chosen order, each with generator, solvers, hint and technique card.

Art (icons, park map) is the largest unknown: drawn by the owner, made as simple vector shapes in code, or commissioned. **Owner** to choose.
