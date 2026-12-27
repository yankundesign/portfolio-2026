# Works page, after the architects' sketchbooks

Four directions for `/works`. Open `index.html` from disk. Keys 1–4 or ←/→ switch, R replays.

1. **Crayon** (Tadao Ando): one pen sketch per work, traced from its cover. Point and the crayon rubs the real screen through.
2. **Block plan** (Peter Zumthor, Vals): one charcoal block is one thing made. Point at a blue room and it becomes the work.
3. **Small city** (the mountain-city spread): each work is a building on a contour model. Point and the hill rises.
4. **Scaffold** (Junya Ishigami): one floor per work in a white tower. It scrolls.

Desktop only. Nothing here is imported by `site/`. Sketches was built into the real works page on 2026-12-17 (`site/src/components/notebook/NotebookSketches.tsx`, `site/src/interactions/sketch*.ts`, `site/src/data/sketches.ts`); this folder stays as the reference.

## Round two: three from Block plan

Block plan was picked to take further (2026-12-17). What was wrong with it: you could not tell
what you were looking at or where to point, it read as a lot of rocks, and once a page was open
the other works on it could not be reached. Open `block-plan.html`. Keys 1–4; 4 is Block plan as it was.

1. **Sketches**: Crayon's drawings, three rows to a page. The row you point at takes height from the other two.
2. **City**: the small city on the spread. Every hill is a work. The plate is laid over the facing page.
3. **Trace roll**: the real screens under tracing paper, with the part that is the work drawn in blue. Point and the paper winds up.

In all three: every work has its name, a line and an arrow at rest, the pointer says “Read →” over
anything that opens, and no name on the page you are pointing at is ever hidden.

## Round three: Sketches, further

Sketches was picked (2026-12-17). City and Trace roll were set aside; no reason was given, so none is recorded.
They stay in the picker, with the “Works” word they had. Asked for: no “Works” label, a faster reveal, and
hover and switching that cost less to draw.

What changed, in `b1-sketches.js`, `b1-sketches.css` and `SK.sheet` in `1-crayon.js`:

- **No “Works”.** The page is three rows from top to foot. The heading is still there for a screen reader.
- **An open row is one size**, the size the longest notes need, and the facts line is back under the figures.
  The other two rows become a thumbnail and one line each.
- **The reveal**: the crayon rubs the screen in over 340 ms (was 860) and out over 200 (was 420);
  the row's spring settles in about 160 ms; the notes come in as their room does.
- **No wait before a row opens.** A row opens when the pointer will still be on it in 90 ms at the speed it has,
  stops on it (40 ms), or has been on it 180 ms. A pointer passing over a row opens nothing, so the page
  does not rearrange under a hand that is on its way somewhere else.
- **A frame costs the compositor, not the page.** Every part of a row is placed once and then only moved,
  scaled and faded. The rub is worked out only on the rows of crayon the front is on; the crayon at rest,
  the pen and the cover at this size are made once.

Measured in Chromium with the GPU on, pointing at fourteen works in a row over six seconds (1440 × 900 at 2×):
script 3,623 ms → about 220 ms, layouts 652 → 6, pointer to notes fully in 497 ms → about 105 ms. Every frame on time
but one of about 30 ms on the first hover. At 1795 × 1327: script 5,401 ms → 389 ms, worst frame 167 ms → 34 ms.

Fixed on the way: a cover copied before it had finished loading stayed blank (seen in WebKit).

Then, the same day, three more asked for:

- **No arrows on the titles.** A title is its name.
- **The cursor is the label.** Over a work the arrow is put away and a pill centred on the pointer says
  “Read →”, “Visit ↗” or “Open →”, as “Open →” does on the homepage's notebook. It goes by the row a click
  would take, open yet or not. The notes say it too, but only to a keyboard.
- **No sheet of paper at rest.** The drawings are on the notebook's own page.
- **A sheet under the open row.** Point at a work and a sheet of the lighter paper is laid under its picture and
  notes, so they read as one thing. (A T key that put the whole sheet back was tried for a look, then removed.)
- **No figures in the notes.** Title, one line, the facts. It read as too much text; the figures are in the case study.
- **The Workflows sketch fills its frame**, as the AI Assistant and Ebb ones do. The stack on its cover is only the
  middle 56% of the picture, so the sketch was too. Now: the blue crayon across the whole stack; a little of what is on
  the sheets (the side list of the top two, the cards, the prompt, the button); and construction lines, as on an
  architect's drawing: the edges of the top and bottom sheets run on past the stack's corners, along the drawing's own
  two directions, to the edge of the picture. They are drawn with a finer pen held lightly (about half the width
  and half the ink of the thinnest object line): at the object lines' weight they competed with the stack.
  Rejected on the way: ten contours of the light behind the stack, a closed ring among them (too many lines, too
  random); then four of them (still random curves, not a drawing's lines).
- **ZAO and Ebb change places.** Left page: Workflows, AI Assistant, ZAO. Right page: Ebb, Fieldglass, Playground.
- **The Playground's cards play, as on the site today.** Its picture is the cover's cloth with the six cards on it,
  by `playgroundHand.ts`'s rule: one arc, 5.4° apart, and the card under the cursor rises. Here they are also dealt
  when the row opens. Under reduced motion they are simply there.
- **The line colour is `#23326c`**, hsl(228 51% 28%), chosen by Yankun on the control (2026-12-17). The lines were
  `#0d1638` and read as black. It sits between the site's ink `#16265e` and ink soft `#2a3a7a`.
  The control stays: a bar under the book, on Sketches only, sets one ink for every sketch, live (a colour well, hue,
  saturation and lightness, starting points, Copy). A colour in the address (`?ink=0d1638`) overrides the default.

Not done here: phones (≤ 900px), and touch. On the site, phones keep the works list.

## The AI Assistant, five ways (2026-12-25)

`chai-five/index.html`. Five new drawings for the AI Assistant's row, after artists Yankun chose: Tadao Ando, Claes
Oldenburg, Raoul Dufy, John Hejduk, Louis Kahn, Vera Molnár. Each is shown in its real place on the works page (a
capture, 1440 × 900, with the sketch lifted out), then large. Keys 1–6 or ←/→ change it, R draws it again.

- **Light** (Ando): the room is hatched dark; the assistant is the paper left bare.
- **Monument** (Oldenburg, Kahn): the assistant's panel as big as a building, in a city of bar charts.
- **Window** (Dufy): colour first, and the line ignores it. The report is on the table; the answer is the view.
- **Two buildings** (Hejduk): a report on stilts, and a tower that holds out an ear. Its doors are the answer's four bars.
- **Plan** (Kahn, Molnár): every square is a report, turned to face one round room.

**Not taken (same day).** Too free: they left what is on the cover, so the rub had nothing to land on. Yankun's rule since:
the main content is what is on the cover, and a cover may change only if the new one is made from the case study's own
screens. The second round is below.

## The AI Assistant's cover, drawn five ways (2026-12-25)

`chai-cover-five/index.html`. The same six artists, but only for how it is drawn. What is drawn is the cover: every shape
is measured off `chai-v6.png` (`AT`, 1 unit = 10 px of it), so the site's own rub (`sketchSheet.ts`, ported as it is) finds
each thing where it was drawn. Point at any of them to see it. Keys 1-7 or ←/→ change the one on the works page, R draws it again.

- **Light** (Ando): only the dark is drawn. The report is hatched, darkest at the panel's edge; the assistant is bare paper.
- **Slab** (Oldenburg, Kahn): each thing is one stroke, as wide as it is. The panel has a thickness and throws a shadow.
- **Colour first** (Dufy): the cover's colours in wide patches, a little off their places, then one quick line.
- **Brush** (Hejduk): one thick brush. The assistant is one dark shape, and what it says is left open in it.
- **Boxes** (Molnár): every box on the cover drawn again inside itself, loosely in the report, exactly in the assistant.
- **New cover**: a crop of `images/chai/staged/floating.png`, the screen the case study opens on, drawn as Light.

Yankun picked **Brush** to try on all six (below).

## All six covers with the brush (2026-12-25)

`brush-six/index.html`. The real works page with all six sketches redrawn, and each one large under it. Keys 1 (Now), 2 (Brush) and 3 (Lighter), R draws them again.

The rule, the same for all six: one thing on each cover is one dark shape, and what it says is left open in it. The rest is a few
strokes of the same brush. One colour, taken from the cover, only where the cover has it. Every shape is measured off its cover.

| Cover | The dark shape | The colour |
|---|---|---|
| Workflows | the top sheet, with the assistant's plan | blue, the chart's bars |
| AI Assistant | the assistant | teal, the answer's bars |
| ZAO | the drawing of the parts | stone, the two cards in it |
| Ebb | the phone with the pause | the wash, two strokes behind the phones |
| SAP Fieldglass | the homepage in front | violet, the banner on all four (on the cover each banner has its own colour) |
| Playground | the last card, the button being held | blueprint blue, the speaker's card |

Not shown: the row opening, the eraser on close, and the Playground's cards being dealt (its cover is a still here).

**Lighter** (Yankun asked for less weight, 2026-12-25). The same drawings, with the filled shape in thinned ink: the bigger the shape, the
thinner the ink (strength goes down with the square root of its area), so the smallest, the top sheet of Workflows, is the darkest. The strokes
around it stay at full strength. The two biggest shapes are also opened up: the assistant's chart sits on its own card, and the sheet ZAO's
parts stand on is paper. Measured, the six together carry 30% less ink, the assistant half, and the heaviest is now 1.7 times the lightest
(it was 2.6). Tried and dropped: running the brush dry, which broke up what is left open in the shape.

**Lighter was picked and built into the site on 2026-12-25** (`site/src/interactions/sketchBrush.ts`, `sketchShapes.ts`, `site/src/data/sketches.ts`).
It replaced the pen and crayon sketches. This folder stays as the reference.

## The six sketches in the cover's hand (2026-12-26)

`wheat-six/index.html`. The notebook has a new cover (Wheat and train), and the thick brush no longer looks like it came from the same
hand. Three ways to bring the sketches into its family, on the real works page: opening, pointing, the rub and the eraser are the site's
own code. Keys 1 (Before, called Now below: the brush drawings that were on the site), 2 (Pen), 3 (Line and wash, below), 4 (Grain), 5 (Cloth) or ←/→; C puts the six beside the cover; R shuts the book and opens it again.
`node build.mjs` in the folder builds it again.

What the three share, taken from the cover's own rules:

- **Two tools**: the cover's fine pen for edges, the cover's grain for everything else.
- **As many grains as can be seen from there.** Small print is a row of single grains, a heading is an ear lying down, a bar in a chart is
  an ear standing up.
- **One breeze**: standing grain leans the way the cover's wheat leans.
- **One colour, from the project's cover**, as before. Every shape is still measured off its cover, so the rub lands on it.

What sets them apart is how the front thing on each cover is made (the same six things as in `brush-six`):

| | The front thing | Ink on the page, beside Now |
|---|---|---|
| **Pen** | an outline, like everything else | about a quarter |
| **Grain** | no outline: it is sown, dots at the far end and grains at the near one, like the hill | about a quarter |
| **Cloth** | a piece of the notebook's own cloth (cut from its photograph), written on in paper | about a third more; the AI Assistant over twice |

Tried and dropped: a field sown over the lower part of Cloth's pieces, as on the cover. The words could not be read through it.
The Playground's cards being dealt is the site's, unchanged. The phone list shows no sketches, so nothing changes there.

If one is built in: sowing Grain's fields takes about 150 ms in one go for all six, so sow them one at a time while the page is idle.

### Line and wash (2026-12-26)

**Built into the site the same day** (`site/src/interactions/sketchHand.ts`, `sketchPen.ts`; `site/src/data/sketches.ts`), pixel for pixel what is here.
The drawings it replaced are kept in `src/now.ts` and `src/shapes.ts`, so this page can still be built.

Yankun asked for Now and Pen in one: the curve, the brush and the shade of Now, with the line of Pen. The drawings are in `src/both.ts`:
the site's own brush, and the pen over it, on one sheet. The rules, the same for all six:

- **The brush comes first and is loose.** It gives the shade (thinned ink) to the one thing in front, the colour, and the headings,
  each one stroke that runs dry.
- **The pen comes second and is exact.** It draws every edge where the cover has it, so the rub still lands.
- **The two don't meet.** The shade lies a little to the right of its line and under it, by the same step everywhere, so the light always
  comes from the top left.
- What can be read from here is a curve of the pen; small print is single grains, as on the cover.
- One strength of shade for all six (0.5; the site's go by size), because the pen has to read on it. `?shade=0.6` in the address tries another.

About a third less ink than the sketches on the site, and between twice and three times Pen's. It opens as smoothly as they do.
Dropped on the way: bars filled one by one, whose short strokes broke up; one stroke now goes through all of them.
