# Art guide (D-023, D-024)

Every drawing of the park theme can be redrawn by an artist without touching the layout or the game logic. This page lists them. All are original; never copy a sprite, interface or character from another game.

## Style

- Old-school cartoon pixel art of the late-1990s PC park management genre: chunky dark outlines (`#2b1a10` / `#4a2e1a`), bright fairground colors, a little humour.
- Interface: cream paper (`#fbf1dc`, panels `#fff7ea`), dark brown ink (`#4a2e1a`), yellow accents (`#ffc93c`).
- The board must stay readable first: nothing is drawn on a cell except the marks.

## Where the drawings are

| Drawing | File | Size | Notes |
|---|---|---|---|
| Visitors (4 poses: stand, step, arms up, sick) | `src/ui/park/people.tsx` | 14 × 18 pixels | Rows of letters, one letter per color; hats are overlays. Looks (hair, skin, clothes) in `src/ui/park/sprites.ts` |
| Emotes (sick, scream, dizzy, love, angry, hungry, sleepy, laugh) | `src/ui/park/people.tsx` | 9 × 9 pixels in a 13 × 14 bubble | Shown above a visitor |
| Kiosk (the queen, seen from above) | `src/ui/board/Queen.tsx` | 40 × 40 units | Must read on all 12 region colors |
| Isometric pavilions | `src/ui/board/IsoBoard.tsx` | one cell | Volume with the zone color on the roof |
| Land scenes (fair, mine, ghost, space, water) | `src/ui/park/LandScenes.tsx` | 96 × 32 pixels | Shown on the Land cards; a few parts move |
| Land colors | `src/ui/park/lands.ts` | — | Background, dark shade, accent per Land |
| Star, medal, padlock | `src/ui/park/icons.tsx` | 11 × 11, 9 × 10, 9 × 9 pixels | |
| Mascot (living ticket, 4 moods) | `src/ui/park/Mascot.tsx` | 64 × 64 units | Placeholder drawing; idle, talk, happy, oops |
| Heart, button icons (gear, back, bulb, undo, redo, restart, play) | `src/ui/park/icons.tsx` | 9 × 8 pixels; 24 × 24 units | Line icons take the text color |
| Victory screen (rays, confetti, fireworks) | `src/ui/campaign/Victory.tsx`, `src/styles/victory.css` | — | Colors and timings in the CSS |
| Path above and below the flat board | `src/ui/park/ParkPath.tsx` | 560 × 76 units | Visitors stand on it; wide and low so they stay small |
| Path around the isometric board | `src/ui/board/IsoBoard.tsx` (`GRASS`, `SAND`, `WALK`) | in cells | Grass, then sand; visitors on the back sides only |

## How to redraw

- **Pixel grids** (visitors, emotes, icons): each sprite is a list of text rows, one character per pixel, `.` for transparent, each letter a color of the palette next to it. An artist can draw on a grid of the same size and give the rows, or a PNG at 1 pixel per pixel that we convert.
- **Scenes and kiosk**: plain SVG shapes. An artist can give SVG or PNG files instead; the component then shows the image (not built yet: we add it when the first images exist).
- Animations (walking, bubbles, spinning wheel) are CSS classes in `src/styles/` (`park-*`, mostly `park.css`, `lands.css`, `victory.css`); they work with any drawing.
