# Notebook covers

Seven covers for the Field Notebook, each on the real homepage. Open `index.html` (it works from disk).

- Keys: 1–7 the covers, 0 today's, ← → to step, A all eight side by side, R to play a cover again.
- `?v=5` opens on a cover; `?v=all` opens on all of them.

| # | Cover | After (numbers on `../cover-references/`) |
| --- | --- | --- |
| 1 | One shape: a notebook stood open like a tent, one filled brush shape | 1, 9, 12, 37 |
| 2 | Pressed: a mark for each project, pressed in without ink, found by the lamp | 27, 31, 32 |
| 3 | Handmade: the title in the brush, filling the board | 13, 14, 21 |
| 4 | Used: pencilled name, changed year, a pen tried until it ran, rubbed corners | 5, 7, 28 |
| 5 | Strokes: a ruled grid that comes loose, combed by the cursor, ringing back | 10 |
| 6 | Sewn: thread along the hinge, a blind title, a paper band | 28, 29, 30 |
| 7 | Cat: its tail is the ribbon; it watches the cursor and shuts its eyes when stroked | 36, 37 |

## Round two

`round-2.html`, asked for on 2026-12-26: One shape and Strokes, taken further. Keys: 1–3 the covers, 0 today's, B flips to the cover it came from and back, A all of them beside the ones they came from, R replays.

| Key | Cover | What changed |
| --- | --- | --- |
| 1 (`?v=8`) | One shape | The drawing is 20% smaller. The title is in Handmade's letters, at half the size first tried. Title and drawing share one dry brush, and the board has Used's rubbed corners and worn cloth. |
| 2 (`?v=9`) | Strokes, lighter | The strokes are ink thinned with paper and a little finer (0.86 of a unit, from 0.98). They come up to paper near the cursor. |
| 3 (`?v=10`) | Strokes, pressed | No colour: grooves pressed into the cloth, lit by the lamp, and they still turn under the cursor. |

## Round three

`round-3.html`, also 2026-12-26: three notebooks that read as notebooks, for One shape, and three new placings for Strokes, lighter. Keys: 1–6 the covers, 0 today's, B flips to round two's version and back, A all of them, R replays.

| Key | Cover | What it is |
| --- | --- | --- |
| 1 (`?v=11`) | Standing | The same pose, built like a book: two boards, a block of pages against each, a groove by the spine, a clean foot. |
| 2 (`?v=12`) | Shut | A closed notebook at an angle: label, elastic, page edges, ribbon. |
| 3 (`?v=13`) | Spiral | A ring-bound pad, one page written on, its corner lifting. |
| 4 (`?v=14`) | Spread | The strokes are the lines written in an open notebook, and its edges. The cursor combs them. |
| 5 (`?v=15`) | Field | The strokes stand in rows that run to one point on the horizon. The cursor parts them and they sway back. |
| 6 (`?v=16`) | Rings | Rings from one touch, thinning as they go. Near the cursor the strokes circle it. |

The drawings and placings are in `src/round3.ts`. In a filled shape the strokes are laid `wet` (`src/brush.ts`): where two lap there is one coat, so the seams don't read as planks.

## Round four

`round-4.html`, also 2026-12-26: five new covers, and two more versions of Wheat, each learned from one landscape on `../landscape-references/` (02, 04, 09, 31, 40, and later 01). Field, the site's cover at the time, is Today. **Wheat and train was picked and is now in the site** (`site/src/interactions/wheatDrawing.ts`). Keys: 1–7 the covers, 0 Field, B flips to Field and back (from Open wheat, to Wheat; from Wheat and train, to Open wheat), A all of them, R replays.

| Key | Cover | After | Its rule | Under the cursor |
| --- | --- | --- | --- | --- |
| 1 (`?v=17`) | Wheat | 02, Dufy | Two ticks at the far edge become one ear on its stem in front. The wood is the same pen, crossed one to three times. | The wheat bends, and the butterfly goes to another ear. |
| 2 (`?v=22`) | Open wheat | 02, Dufy | Wheat without the wood, asked for after the first look. Same horizon as Field, and its last row at the same height. | As Wheat. |
| 3 (`?v=23`) | Wheat and train | 01, Dufy | Open wheat again, with no rows: a plant needs more room the nearer it is, and its ear grows to where no other ear is. First drawn denser; opened up on request, and the butterfly brought over. An ear has as many grains as can be seen from there: a dozen, then one, then a dot. The field is a hill; in the dip behind it are a train and a house. The marks cover the ones behind (`over`). | The wheat bends, the butterfly goes to another ear, and the train runs: out from behind the hill, past the house, and round. Left alone, it stops where all of it can be seen. |
| 4 (`?v=18`) | Plain | 04, Van Gogh | Strips of land. Each has its own mark, and no two that touch share it. The strip of tufts was cut on request. | Every mark moves its own way: dots drift, dashes turn, grass lies down. |
| 5 (`?v=19`) | Path | 09, Van Gogh | One vanishing point. One house and one bush, repeated as big as they are near. | The path's dots scatter and the bushes ruffle. |
| 6 (`?v=20`) | One load | 31, Lee Ufan | Fifteen strokes, one load of paint each, pulled up until the brush is dry. | It loads the brush again, and the paint dries back. |
| 7 (`?v=21`) | Three views | 40, Steinberg | One hill three times, each from nearer. The people are the only scale; the sun is a date stamp. | It is the lamp: the people's shadows fall away from it. |

All of them run on one engine, `src/land.ts` (shaders in `src/landShaders.ts`), which is Field's (`src/grassField.ts`) made general; the drawings are in `src/round4.ts`.

## Source

`src/` holds the source and `assets/` the built files. `node build.mjs` rebuilds them. It bundles the homepage from `site/src` and swaps only the front board (`FieldCover`), so the site itself is untouched. “Today” is Field on round four (`src/grassField.ts`, moved here from the site), and on the first three rounds the cover the site had before (Settle, now in `src/SettleCover.tsx`). The covers of rounds one to three are in `src/covers.ts`, the cloth and its light in `src/material.ts`.

Playwright's WebKit can't photograph these: its screenshots flatten 3D and show the inside of the cover. Check Safari in Safari or a simulator.
