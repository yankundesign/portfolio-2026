# Site Build — Claude Code Context

This is the Vite + React SPA for the portfolio. Interaction model: Monograph homepage with the Field Notebook → the open notebook (works) → project detail (vertical scroll). Loaded when working in `site/src/`.

## React component patterns

- Functional components with TypeScript interfaces for props
- Use `children` for composition where appropriate
- Components register DOM nodes for animation through callback refs (e.g. `engine.ref('cover')`)
- CSS Modules for scoped styles: `import styles from './Component.module.css'`

## Component organization

- **`routes/HomeRoute.tsx`**: the homepage and the works page in one component, mounted for both `/` and `/works`. It holds the name, the index, the About photo, and the URL-to-book sync.
- **`components/notebook/`**: the Field Notebook.
  - `Notebook`: the 3D book.
  - `FieldCover`: the front board (`WheatField` draws it).
  - `NotebookSketches`: the works spread, six sketches (markup only; `SketchSpread` moves it).
  - `MobileContents`: the works list on phones.
- **`components/project/`**: project detail, vertical scroll (plate and reading layouts, metrics).
- **`components/shared/`**: reusable pieces (`Grain`, `FigCaption`, ink filters, the wash tuner).

## CSS Module conventions

- One `.module.css` per component, same directory
- Reference tokens via `var(--token-name)` — never hardcode values
- Global styles (`reset.css`, `typography.css`) imported once in `main.tsx`
- The notebook's spread is a size container: the works page's type scales with the book through `--sk-type` and `--sk-nz`, set by `SketchSpread`; mono labels stay ≥ 11px via `max()`

## Interaction code

In `src/interactions/`:

- **`notebookEngine.ts`**: a plain class, `NotebookEngine`.
  - Two numbers drive the book: camera `t` (from the slot on the homepage to the centred spread) and cover `p` (closed to flat).
  - It writes transforms and lighting straight to the DOM, with no React render per frame. Lighting variables go on the two shadows that read them, never on the book (that restyled the whole book every frame). The shadows keep one blur radius.
  - While closed it cracks the cover on request (`peek`, a critically damped spring) and swings the ribbon tail as a damped pendulum.
  - The two pages of the works spread are made together. The left page lies under the cover's lining until the cover is down (k = 0.85 of the open); the engine then swaps the cover for the whole spread and marks the pages `data-flat`, and from that moment both pages' drawings and names come in while the camera finishes. The cover lifts off bare paper.
  - The back of the cover has no backing colour, and its shade is clipped to the board: either one past the board's edge shows as a pale panel while the cover swings.
  - `face` hides the side of the cover that is turned away, and works out which that is from where the eye is. Don't leave it to `backface-visibility`: Safari doesn't apply it to the cover's canvas, and the front showed through the lining, mirrored, for the second half of every turn (fixed December 26, 2026).
  - API: `open()`, `close()`, `showOpen()` (instant, for direct `/works` visits), `aim()` for pointer extras, `peek()`, and `ref(part)` callbacks.
  - Nothing may show past the shut cover's outline while it is cracked open under the cursor. The board's thickness (`.edge`) stops where the corners start to round, and `halfSpread` holds the spine back (it stands a hair past the boards).
- **The cover** (`WheatField`, via `FieldCover`). WebGL 2, no library. Three files:
  - `wheatDrawing.ts`: what is on it, as a list of marks laid from the back to the front, with the rules written over each part. It keeps to the title's left edge and the years' right edge (`LEFT`, `RIGHT`), and to `FOOT` below. The marks are seeded in the order they are made, so moving one line changes the hand of every mark after it. The train, its steam and the butterfly are here too: each has a `move`, called every frame, that places its marks.
  - `wheatField.ts`: puts it on the cloth and moves it. A plant is rooted: the foot hardly turns, the ear turns most and trails behind. Each has its own slow, lightly damped spring (near ones slower), so it sways past its place once or twice. Where the hand is, it parts the plants and presses them down; where it goes, it drags a coarse grid of air (`Air`) that runs on ahead, spreads and dies. A light breeze blows only while the hand is on the board.
  - `wheatFieldShaders.ts`: a mark is a strip that bends, and its kind says what made it (a brush, a dab, a pen, an ear drawn grain by grain, or `LIFT`, which takes paint off). The marks are drawn on a sheet of their own, each over the ones before it, and an ear keeps a thin line of cloth round itself. The board's shader then lays the sheet on the photograph of the cloth, thread by thread, with the cursor as the lamp.
  - The loop runs only while something moves. After the hand leaves, the train goes on until all of it is in the open, up to ten seconds if it had just gone behind the house. With the book open it waits where it is.
  - Simulation steps are at most 12 ms, so a slow frame can't throw the wheat. The class makes its own `<canvas>` and makes it again if the context is lost: a busy machine can refuse one for a while (Safari does), so it asks a few times. Meanwhile, and where there is no WebGL 2, the drawing stands still on a 2D canvas. Reduced motion: drawn once, and it doesn't move.
  - Once it is drawn, the photograph under the canvas is hidden. Left there, it makes the browser blend the two and scale the result, and the drawing goes soft.
- **`useNotebook`**: creates the engine once, configures it, and attaches it to the slot element.
- **`monographPointer.ts`** (`MonographPointer`, via `useMonographPointer`): the homepage's one frame loop.
  - The lamp, moved by transform.
  - The book's tilt and shadow, with an eased hover amount.
  - The name's per-letter weight and SOFT. Letter centres are measured once, never inside the write loop.
  - The top rule that rings where the cursor crosses it.
  - “Open →” as the cursor over the book.
  - The index (`MonographIndex`), and the cover's crack while Works is pointed at or focused.
  - Each part writes only when its value changes.
- **`pluckedLine.ts`** (`PluckedLine`): a hairline that is a string. Crossing it plucks it where the cursor crossed, harder the faster it crossed. It rings with a damped spring, e^(−4.4t)·cos(2π·3.2t), falls off as a Gaussian around the pluck, and is pinned at both ends. Plucks add up, so a sweep across several lines strums them. Used for the top rule and the index's five rules.
- **`monographIndex.ts`** (`MonographIndex`): the homepage index, run from `MonographPointer`'s loop.
  - Its rules are `PluckedLine`s drawn in one SVG over the list (the `li` borders stay, transparent, for layout). A click pushes the row's own rule down.
  - Each label is one span per letter (`data-glyph`). Weight and SOFT swell under the cursor in a Gaussian field about two letters wide and one row tall; the row pointed at also gets a little heavier as a whole. Keyboard focus counts as a gentle field along the whole word.
  - The row's rule inks outward from where the cursor came in and gathers back to where it left: a dash pattern on the line's own path (`pathLength="1"`), so the ink rings with the string. By keyboard it draws from the left and runs out to the right. It eases but never slower than 1.4 rule lengths a second, so no ink is left behind after a fast sweep.
  - Letter centres and rule positions are measured with the page (intro, land, resize), never in the write loop. The index's top is rounded to whole pixels so the drawn rules stay crisp.
- **`cursorLabel.ts`** (`CursorLabel`): a label that is the cursor over one surface (“Open →”, and “Close ×” via `useFollowLabel`). Position goes in `translate`, size in `transform: scale()` about the pointer, and centring on an inner span. Don't put `scale` and `transform` on one rule: the CSS minifier merges them.
- **The works page's sketches** (`NotebookSketches`, via `useSketchSpread`; data in `data/sketches.ts`, ported from `03-prototype-explore/works-sketchbook/`):
  - `sketchBrush.ts` (`Brush`): the brush, the first of the two tools. Strokes are queued (`line`, `ring`, `within` / `off` for what the brush keeps inside or off), then laid a little at a time by `draw(t)`, so a drawing can be made in front of you. A stroke leaves pressure in a buffer; the paper's `tooth()` decides what shows. Two ways of laying it: a line (`ink`) and a flat wash (`hue`, `fill`), whose bristles land and lift on their own. The per-pixel loop is the cost: noise is looked up, and a flat stroke's box is cut to the band it really covers. Keep both.
  - `sketchPen.ts` (`Pen`): the pen, over the brush. Lines whose width breathes, and grains (small print is grains in a row, a word at a time). Marks are queued and each grows from its foot; finished ones are kept on a canvas of their own, so only what is growing is drawn again.
  - `sketchHand.ts` (`Hand`): the two on one sheet, and the rules for them, written at its top. `shade` (the brush over a shape, a step off its line), `sweep` (one stroke through several small shapes: one by one, strokes that short break up), `heading` (one stroke that runs dry), `writing` (a wave of the pen). `draw(t)` runs the brush over the first 62% and the pen from 30% on.
  - `sketchShapes.ts`: what the drawings are cut from (`rect`, `round`, `cut`, `shift`) and the brush's three ways of lying on the paper.
  - The six drawings are functions in `data/sketches.ts`. The brush's strokes and the pen's marks are each seeded in the order they are queued, so moving one changes the hand of every one after it. The shade has one strength on all six (`SKETCH_SHADE`): the pen has to read on it.
  - `sketchSheet.ts` (`makeSheet`): one drawing and its rub, on a canvas each, only one showing at a time. The drawing's canvas is made for the size it has at rest, so the brush is seen pixel for pixel; the rub's is made for the open row. Pointed at: a crayon is rubbed across row by row until the cover is there. The crayon is worked pixel by pixel on a budget (`GRAINS`), so its mask is coarser than the screen on a large window; the cover is kept at the screen's own pixels and the mask is scaled up to it. Don't copy the cover at the mask's size: it goes soft. `hold()` blanks it under the shut cover, `ready()` queues the strokes for the next opening (on idle time), `draw()` has the brush make it from nothing, `landed()` rubs a cover back to the drawing.
  - `sketchEraser.ts` (`eraseSpread`): the drawings rubbed out as the book closes. Prototype: `03-prototype-explore/works-sketchbook/close-eraser.html` (Worked).
  - `sketchSpread.ts` (`SketchSpread`): the six rows. It works in book units (1435 × 1000) and writes px once per size, then only transforms and opacity, from one spring per page. The row under the pointer is found from a cached rect of the spread, never per-element hit tests. The label that is the cursor is portaled to `body`: inside the book's transform a fixed element is not fixed.
  - All six sheets are drawn as the cover comes down (`data-flat` while `opening`), a row of the spread at a time on both pages at once. Until then the spread is `data-waiting`, which keeps the right page's names off the paper; the left page's are hidden until `data-flat`. Closing, an eraser goes over all six at once (`sketchEraser.ts`, `ERASE_MS` 360 ms) while the engine holds the cover down for `LEFT_PAGE_LEAVES` (400 ms); the two numbers go together. The cover then closes on bare paper. The eraser starts when the engine takes `data-flat` away, and works in three goes: every other band lightly, the bands between, then one wider wipe. What it has passed is the notebook's own paper, drawn through its path on one canvas over the spread; the rows stay as they are under it (`data-erasing`) and are hidden on its last frame (`data-erased`). A timer finishes it if frames stall. Reduced motion has no eraser: the rows fade (280 ms in CSS). A direct `/works` visit, a return from a case study and reduced motion get them already drawn. Sheets are built when the book is asked for, or on idle time after 2.6 s.
  - A click carries the row's picture into its case study (`plateCarry.take` from the `[data-pic]` rect); coming back, `plateCarry.home` flies to that picture. The rows have no size until the book has one, so `home` waits a few frames for something to measure, and `landing` waits for the build. The carry clears its target's transform when it lets go, and here that transform is the picture's place: the spread lays the page out again on landing. Don't remove that.
  - The Playground's row registers its picture with `playgroundWindow` as what the page opens from. Its cards' strokes are sized by `--sw`, not `vector-effect`, which lays the marks out again every frame the row moves.
- **`plateCarry.ts`** (`plateCarry`, one for the app; `PlateCarrier` in `components/shared/`, mounted in `App.tsx` outside the routes; `usePlateLanding`): the plate carried between the works page and a case study that opens on a board (`data/caseOpeners.ts`). One rule: the frame moves, the picture changes inside it.
  - Out: a click on a row picks its picture up. The carrier takes the picture's exact place, comes up 2.5%, and the notebook fades (`data-leaving`); the page changes after 180 ms. The case study's opener lands it (`usePlateLanding`, before first paint): the opening board starts at the carrier's box and both fly to the board's place while the carrier's picture gives way to the board. The opener's type inks in around it (`data-arriving`).
  - Back: “← Works”, while the opening board's top edge is still on screen under the running head. The carrier takes the board's place with a copy of it, the page fades, and on the works page the carrier flies to the project's row (its picture hidden meanwhile by `data-carried`) as the plate's picture comes back. Nothing is selected when it lands; the cover is rubbed back to the drawing. Further down the page, the link is a plain link.
  - The carrier's box and the board's transform are written by one frame loop. Don't split them into a layout animation and a compositor one: the compositor runs ahead whenever the page is busy, and the two frames come apart.
  - A resize, a scroll or the wheel sets everything down at once; so does the page going away. If nothing comes for the carrier within 900 ms, it fades.
  - Reduced motion, phones and case studies without an opening board never start a carry.
- **`useTrailingPeek`**: the About photo that trails the cursor (its loop runs only while shown).
- **Case study (notebook layout: Control Hub Workflows, the AI Assistant, Ebb and SAP Fieldglass, `NotebookCase.tsx`):**
  - `data-face="geist"` on the article sets its lines in Geist and keeps Fraunces for what is set large. All four have it; About shares the pieces and doesn't. The rules are in `NotebookCase.module.css`, `CaseFigures.module.css`, `SequenceBoard.module.css` and `RoadmapDrawing.module.css`; a new line style needs its Geist setting there too. The sizes, weights and line heights the four share are tokens, given their case-study values in one block (`.article[data-face='geist']` in `NotebookCase.module.css`); what is set large is sized in `.even`.
  - **The type panel** (`?tune=type` on a case study, dev server only): sets font, style, size, weight, line height and letter spacing for each kind of text, live.
    - `components/project/typeRoles.ts` lists the kinds of text and their selectors, from the CSS Modules' class maps. A new text style needs a role there, or the panel can't reach it.
    - `interactions/typeTune.ts` (`TypeTune`) measures the page, keeps the changes (in localStorage) and writes them as one `<style>`. `TypeTunePanel` is its face, `TypeTuneMount` its gate.
    - It never edits the CSS: “Copy changes” gives them in words, and they are then made in the stylesheets by hand. Desktop and phone sizes are separate.
    - Keep it out of the build: a second importer of the class maps makes Vite split the main stylesheet.
  - `useRunningHead`: the chapter named in the running head. The current chapter is the last one whose top has passed 40% down the window; it's worked out from where every chapter is, so long jumps land right.
  - `useBoardVideo`: a recording on a board plays, silent, while 40% of its board is on screen. It needs a poster: that is what reduced motion and a failed load show. A pause the reader chose holds. Reduced motion never starts it.
  - `useBoardSequence` (`SequenceBoard`, Workflows): a board whose picture changes over a strip of its steps. It plays while 40% of the stage is on screen, each picture up for `dwell` ms; pointing at, focusing or clicking a step holds it, and leaving the strip lets it go on. A click on the stage enlarges the picture that is up. Reduced motion never plays it.
  - `screenView.ts` (`ScreenView`, via `ScreenInspector` and `useInspect`): a still on a board, enlarged. It grows out of its place to twice its size on the page, never past its capture's pixels and never smaller than the window allows. Where that is larger than the window, the pointer's place in the window is the reader's place on the screen; on touch it scrolls. A click, Esc, the wheel or the page scrolling sends it back. The field is the board's own material, and over it the cursor is “Close ×”. Reduced motion cross-fades.
  - `ruleStrings.ts` (`RuleStrings`, via `StringRule`): the full-measure chapter rules are `PluckedLine`s with the homepage top rule's feel. One pointer listener and one frame loop for the page; the loop runs only while a string rings, and off-screen rules are never measured. Each rule draws in from the left when it first comes on screen. Touch and reduced motion get the drawn rule only.
  - `SpringRule`: a damped spring (the notebook's old cover line), y = e^(−4.4u)·cos(2π·3.2u), then flat across the measure, as the case study's closing rule. It draws in on view.
  - `RevealOnScroll` variants: `set` (boards: set down, settling with the cover's spring), `ink` (quotes: fade in place), `rise` (the default, used by the older layouts).
- **About (`AboutRoute`, `components/about/`):**
  - `letterField.ts` (`LetterField`): the title's letters swell under the cursor, by the homepage name's rule (a Gaussian field a fifth of the window wide, eased each frame). Letter centres are measured from the title's own corner once the title has risen in, and on resize; the loop runs only while a letter is moving. The page's scroller is `body`, so nothing here reads `window.scrollY`.
  - `SitePlan`: a plan perspective on a 2D canvas, in three files. `planPen.ts` is the projection and the solids: what is on the cut (`CUT`, 2.1 m) is at true scale and never moves, and everything under it is drawn toward the eye, so level things keep their shape and only upright ones lean. `planHouse.ts` is what is in the house, in metres; each room is clipped to its opening in the cut, and its things are drawn far side first, so within one thing write the parts from the floor up. `sitePlan.ts` moves the eye (cursor, scroll on a phone, keyboard focus), the doors and the lights; it draws nothing while nothing moves. Room names sit on the cut and stay put; “Front door” lies on the ground and moves with it (1080px and up). Under 720px the plan is turned a quarter (`turned`). Reduced motion: at full depth from the start, and the eye stays in the middle.
  - `standsUp.ts` (`StandsUp`, shaders in `standsUpShaders.ts`): the foot's model, in WebGL 2. The walls are instanced boxes on a grid of modules; their heights are also drawn from above into a small map, and each pixel walks that map toward the lamp for its shadow, softer with distance. Nothing is loaded or compiled until the foot is within 75% of a window, and frames run only while it is on screen. A slow machine drops the canvas's density (1.75 down to 1) before it drops frames. The class makes its own `<canvas>`: a context that was let go can't be had again from the same element (StrictMode mounts twice). The light evens out behind the foot's words (`open` in `MODEL_FRAG`); keep that, or the labels wash out when the lamp is over them. Boxes overlap by `LAP` so no cracks show. Reduced motion: it is already standing, and the roofline doesn't swell.
- **Smaller helpers:**
  - `useInputModality`: keyboard vs. pointer.
  - `useMediaQuery`.
  - `useReducedMotion`.
- **`motion.ts`**: cubic-bezier easing and a cancellable tween. The interface easing is the `--ease-settle` token: the cover's spring, gentled.

Reduced motion:
- The book's open and close become a short cross-fade.
- The intro, name, lamp, tilt, rule, pendulum and peek are off.
- The works page's drawings are there from the start, the cover and the drawing change places at once, and the Playground's cards don't rise.
- The index's rules don't ring and its letters don't follow the cursor. The row's rule cross-fades to ink, its label gets a little heavier, and the arrows stay put.
- The cursor labels still replace the cursor.

## Routing

React Router v7 with client-side routing:

| Path | Route |
| --- | --- |
| `/` and `/works` | `HomeRoute`, rendered directly in `App.tsx` so it stays mounted across the two. The URL decides whether the book is open. Opening pushes `/works` with `state.fromHome`; closing goes back if it can. A visit that starts on `/works` starts with the book's state `open`, so the name and index never show and slide away. |
| `/works/:slug` | `ProjectRoute` (case study). Its back link returns to `/works`, which shows the open spread without replaying the opening. |
| `/cv` | `CvRoute` |
| `/about` | `AboutRoute` |
| `/radio` | `RadioRoute`: the playground's receiver (`RadioReceiver`) with a page to itself, on Vellum. Change the radio once and both change. `mountRadio` takes the element it stands on and the `Stage` that says when it may run; keep it scoped, because going back to the playground both radios are in the document for a moment. |
| `/playground` | `PlaygroundRoute`. Opened from the homepage's fourth line or the works page's sixth sketch on a pointer's screen, it is rendered in `App.tsx` beside `HomeRoute` (`over`), which stays mounted and inert under it (`covered`); `location.state` is `{ from, over }` (`PlaygroundState`), and `over` must match this load of the app (`playgroundWindow.session`). Otherwise it is an ordinary route. `/works/build-with-ai` redirects here. |
| `/journal/:slug` | `JournalRoute` |
| `/colophon` | `ColophonRoute` |
| `*` | `NotFoundRoute` |

Route components wire together layer components and data. Keep them thin.

## Image handling

- **Notebook assets:** in `public/notebook/` (cover board, v2 spread, ribbon), as WebP at q85. Geometry is in `data/notebook.ts`. The cover's face is the spread's right-hand board, so nothing stretches when it opens.
- **Project mockups:** in `public/canvas/mockups/` (PNG), each with a light copy in `public/canvas/thumbs/` (640px WebP). An open row on the works page shows the copy, then the PNG; both load once the book is first asked for. Case study screenshots are in `public/images/{slug}/`.
- **Fonts:** self-hosted in `public/fonts/` (`@font-face` in `styles/typography.css`, three faces preloaded in `index.html`, and Geist where the page opens with it: the notebook, the case studies, the playground).
- **Tab titles:** `titleFor` in `App.tsx` sets one per route.
- **Plate pattern:** 1px ink border, mono caption. The works page drops "fig." and uses `01 · Title`.
- **Hand-drawn marks:** inline SVG when small.
- **Lazy-loading:** use `loading="lazy"` on `<img>` tags below the fold.

## Deploy

SPA needs a fallback rewrite rule — all routes serve `index.html`. Cloudflare Pages uses `public/_redirects`. Because of it, a missing file is answered with the page and a 200, never a 404. That is why deploys go through `npm run deploy` (`scripts/deploy.ts`), which publishes in two steps; see the root `CLAUDE.md`.
