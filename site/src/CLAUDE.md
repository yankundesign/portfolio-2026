# Site Build — Claude Code Context

This is the Vite + React SPA for the portfolio. Interaction model: Monograph homepage with the Field Notebook → the open notebook (works) → project detail (vertical scroll). Loaded when working in `site/src/`.

## React component patterns

- Functional components with TypeScript interfaces for props
- Use `children` for composition where appropriate
- Components register DOM nodes for animation through callback refs (e.g. `engine.ref('cover')`)
- CSS Modules for scoped styles: `import styles from './Component.module.css'`

## Component organization

- **`routes/HomeRoute.tsx`**: the homepage and the works page in one component, mounted for both `/` and `/works`. It holds the name, the line under it, the introduction, the index, the About photo, and the URL-to-book sync.
- **`components/notebook/`**: the Field Notebook.
  - `Notebook`: the 3D book.
  - `FieldCover`: the front board (`WheatField` draws it).
  - `NotebookWorks`: the works spread: `WorksList` on the two pages, and what flies from it.
  - `WorksList`: the six works as a list. It is used three times: on the pages, on the cover's lining (`left`, the left page's two), and on the phone (`phone`).
  - `WorkCovers`: the six covers.
  - `MobileContents`: the works page on phones.
- **`components/project/`**: project detail, vertical scroll (plate and reading layouts, metrics).
- **`components/shared/`**: reusable pieces (`Grain`, `FigCaption`, `CompanyMark`, ink filters, the wash tuner).

## CSS Module conventions

- One `.module.css` per component, same directory
- Reference tokens via `var(--token-name)` — never hardcode values
- Global styles (`reset.css`, `typography.css`) imported once in `main.tsx`
- The notebook's spread is a size container: the works page is laid out in `cqw` of it, and its type is `clamp()`ed. A cover is a size container of its own; mono labels stay ≥ 11px via `max()`

## Interaction code

In `src/interactions/`:

- **`notebookEngine.ts`**: a plain class, `NotebookEngine`.
  - Two numbers drive the book: camera `t` (from the slot on the homepage to the centred spread) and cover `p` (closed to flat).
  - It writes transforms and lighting straight to the DOM, with no React render per frame. Lighting variables go on the two shadows that read them, never on the book (that restyled the whole book every frame). The shadows keep one blur radius.
  - While closed it cracks the cover on request (`peek`, a critically damped spring) and swings the ribbon tail as a damped pendulum.
  - The covers are printed on the pages, so nothing on them comes in or goes out with the book. The left page lies under the cover until the cover is down, so the cover's lining has the same print (`lining` on `Notebook`, inert). When the cover lies flat (k = 0.85 of the open) the engine shows the whole spread and puts the cover away; nothing changes in that frame, as long as the two prints match. Keep them the one component, with the one `at` (the work pointed at).
  - While the book is shut the pages are at opacity 0.001 (`UNSEEN`), not 0, and whole. At 0 Chrome doesn't decode the pictures on them until the book opens, and the first opening drops frames twice (70 ms at the click, 60 ms as the lining comes round).
  - The book is placed before the first paint (`useLayoutEffect` in `useNotebook` and in `HomeRoute`'s URL sync). A frame earlier it has no size, and its Close tab shows in the window's corner.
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
  - The name's per-letter weight and SOFT, in a field sized to the type (1.75em), from 340 to 640. The optical size is left to the browser. Letter centres are measured once, never inside the write loop.
  - “Open →” as the cursor over the book.
  - The index (`MonographIndex`), and the cover's crack while Works is pointed at or focused.
  - Each part writes only when its value changes.
- **`roleGlitch.ts`** (`RoleGlitch`, via `useRoleGlitch`): the line under the homepage's name. "Product designer" and "Design engineer" take turns, one change every 2.5 seconds.
  - The line is a grid: mono letters are the columns, three bands the rows. A tear shows only the two titles, each band whole and slipped by a cell or half of one, with a paler copy out of register and one solid bar. `SCORE` is the eight beats, 50 ms each, in hard steps; the way back reads it mirrored.
  - The bands are cut for a 24px line (`EDGES`), clear of the letters' own horizontals. Change `.role`'s line height and the cuts must move with it.
  - It waits while the mouse is on the line, the tab is hidden, the book is open or the playground lies over the page. Reduced motion fades between the two. A screen reader gets one sentence with both titles, and the line itself is `aria-hidden`.
- **`pluckedLine.ts`** (`PluckedLine`): a hairline that is a string. Crossing it plucks it where the cursor crossed, harder the faster it crossed. It rings with a damped spring, e^(−4.4t)·cos(2π·3.2t), falls off as a Gaussian around the pluck, and is pinned at both ends. Plucks add up, so a sweep across several lines strums them. Used for the index's five rules and the case studies' chapter rules.
- **`monographIndex.ts`** (`MonographIndex`): the homepage index, run from `MonographPointer`'s loop.
  - Its rules are `PluckedLine`s drawn in one SVG over the list (the `li` borders stay, transparent, for layout). A click pushes the row's own rule down.
  - Each label is one span per letter (`data-glyph`). Weight and SOFT swell under the cursor in a Gaussian field about two letters wide and one row tall; the row pointed at also gets a little heavier as a whole. Keyboard focus counts as a gentle field along the whole word.
  - The row's rule inks outward from where the cursor came in and gathers back to where it left: a dash pattern on the line's own path (`pathLength="1"`), so the ink rings with the string. By keyboard it draws from the left and runs out to the right. It eases but never slower than 1.4 rule lengths a second, so no ink is left behind after a fast sweep.
  - Letter centres and rule positions are measured with the page (intro, land, resize), never in the write loop. The column's top, the notebook's height and the rows are rounded to whole pixels (`round()` in `HomeRoute.module.css`) so the drawn rules stay crisp.
- **`cursorLabel.ts`** (`CursorLabel`): a label that is the cursor over one surface (“Open →”, and “Close ×” via `useFollowLabel`). Position goes in `translate`, size in `transform: scale()` about the pointer, and centring on an inner span. Don't put `scale` and `transform` on one rule: the CSS minifier merges them.
- **The works page's covers** (`WorkCovers`, `WorksList`, `NotebookWorks`; data in `data/works.ts`; prototype in `03-prototype-explore/works-grid/`):
  - Everything in a cover is placed in `cqw` of that cover, so a copy of it is the same picture at any size. `PlateCarry` depends on this.
  - The grounds are written in OKLCH, so how much colour each has is the middle number: 38% of what it first was, at the same lightness and hue. ZAO's was that quiet already and is as it was. Ebb's watercolour is a picture: it is painted as `--light`, on `::before`, and a `saturate()` there quiets it. Never put a filter on the cover itself; it would reach the screen.
  - Pointed at (`data-on`), a cover moves its parts by `transform`; only Ebb (a recording) does more. `at` lives in `HomeRoute` and is cleared when the book isn't open.
  - `still` (phones) loads only the frame seen at rest, lazily, and no recording.
  - On a desktop the pictures are asked for a second after the intro, at the next idle moment, or as soon as the notebook or the Works row is pointed at or focused (`printed` in `HomeRoute`).
  - The spaces are custom properties at the top of `WorksList.module.css` (`--across`, `--down`, `--words`, `--side`, `--top`, `--foot`; a phone has its own first two). The covers take what is left, and the middle of each page stays put whatever `--side` is.
  - **The spacing panel** (`?tune=space` on `/works`, dev server only) sets those live. `interactions/spaceTune.ts` (`SpaceTune`) reads them from the page, writes the changes as one `<style>` (the pages and the lining alike) and keeps them in localStorage; `SpaceTunePanel` is its face, `SpaceTuneMount` its gate. Like the type panel, it never edits the CSS and stays out of the build. The two share `TuneRows`, `TunePanel.module.css` and `useTunePlace`.
  - The words are one line each and never cut: a small cover may have a shorter second line (`say`), and a small book shorter ones still (`brief`, `short` from 1030px of spread down, `tight` from 870px). On a spread of 820px or less (a window under about 615px tall) Ebb's line is still cut.
  - The Playground's row on the homepage registers its hand of cards with `playgroundWindow` as what the page opens from. Its cards' strokes are sized by `--sw`, not `vector-effect`, which lays the marks out again every frame the row moves.
- **`plateCarry.ts`** (`plateCarry`, one for the app; `PlateCarrier` in `components/shared/`, mounted in `App.tsx` outside the routes; `usePlateLanding`): a cover carried between the works page and its case study's opening board (all five, `data/caseOpeners.ts`). One rule: the frame moves, the picture changes inside it.
  - Out: a click on a cover picks it up. The carrier takes its exact place with a copy of it, as it was at that moment (a recording is copied as a still), comes up 2.5%, and the notebook fades (`data-leaving`); the page changes after 180 ms. The case study's opener lands it (`usePlateLanding`, before first paint): the opening board starts at the carrier's box and both fly to the board's place while the copy gives way to the board. The opener's type inks in around it (`data-arriving`).
  - Back: “← Works”, while the opening board's top edge is still on screen under the running head. The carrier takes the board's place with a copy of it, the page fades, and on the works page the carrier flies to the project's cover (hidden meanwhile by `data-carried`) as the cover's copy comes in. Nothing is selected when it lands. Further down the page, the link is a plain link.
  - The two pictures have different shapes, so the board fills the frame and is cropped (`fill`), never squeezed. The change starts sooner the more the frame grows (`turnAt`): a small cover is never seen as large as the board.
  - On a bare board (SAP Fieldglass) what lands and is carried is the slide (`data-face` in `ClothBoard`), not the empty board round it.
  - The carrier stands in its place unseen for three frames before it is shown (`painted`). Don't use `decode()` on a copy's pictures for this: Safari shares the decoded picture with the original, and the original goes blank for a frame.
  - The carrier's box and the board's transform are written by one frame loop. Don't split them into a layout animation and a compositor one: the compositor runs ahead whenever the page is busy, and the two frames come apart.
  - A resize, a scroll or the wheel sets everything down at once; so does the page going away. If nothing comes for the carrier within 900 ms, it fades.
  - Reduced motion, phones and case studies without an opening board never start a carry.
- **`useTrailingPeek`**: the About photo that trails the cursor (its loop runs only while shown).
- **Case study (notebook layout: Control Hub Workflows, the AI Assistant, Ebb, Pixel & Prop and SAP Fieldglass, `NotebookCase.tsx`):**
  - **`LiveBoard`** (Pixel & Prop): the product's real page in a frame on a board, with one demo showing (`?solo=menus | tiles | logo`). It loads when its board is within a window's height, over a still that stays until the page says `ready`. The two talk by `postMessage`: `ready` and `height` come up; the term to act out and slow motion go down. The page is `public/pixel-and-prop/live/`, made by `scripts/pixel-and-prop-live.ts`; never edit it by hand. The dev server needs `index.html` in its address and the live server doesn't take it (`PAGE`).
  - `data-face="geist"` on the article sets everything on the page in Geist but the project's title, which is Fraunces. All five have it; About shares the pieces and doesn't. The rules are in `NotebookCase.module.css`, `CaseFigures.module.css`, `SequenceBoard.module.css` and `RoadmapDrawing.module.css`; a new line style needs its Geist setting there too. The sizes, weights and line heights they share are tokens, given their case-study values in one block (`.article[data-face='geist']` in `NotebookCase.module.css`); what is set large (chapter word, next project, big number, poster line) has its sizes at the end of the same Geist section.
  - **The type panel** (`?tune=type` on a case study, dev server only): sets font, style, size, weight, line height and letter spacing for each kind of text, live.
    - `components/project/typeRoles.ts` lists the kinds of text and their selectors, from the CSS Modules' class maps. A new text style needs a role there, or the panel can't reach it.
    - `interactions/typeTune.ts` (`TypeTune`) measures the page, keeps the changes (in localStorage) and writes them as one `<style>`. `TypeTunePanel` is its face, `TypeTuneMount` its gate.
    - It never edits the CSS: “Copy changes” gives them in words, and they are then made in the stylesheets by hand. Desktop and phone sizes are separate.
    - Keep it out of the build: a second importer of the class maps makes Vite split the main stylesheet.
  - `useRunningHead`: the chapter named in the running head. The current chapter is the last one whose top has passed 40% down the window; it's worked out from where every chapter is, so long jumps land right.
  - `useBoardVideo`: a recording on a board plays, silent, while 40% of its board is on screen. It needs a poster: that is what reduced motion and a failed load show. A pause the reader chose holds. Reduced motion never starts it.
  - `useBoardSequence` (`SequenceBoard`, Workflows): a board whose picture changes over a strip of its steps. It plays while 40% of the stage is on screen, each picture up for `dwell` ms; pointing at, focusing or clicking a step holds it, and leaving the strip lets it go on. A click on the stage enlarges the picture that is up. Reduced motion never plays it.
  - `screenView.ts` (`ScreenView`, via `ScreenInspector` and `useInspect`): a still on a board, enlarged. It grows out of its place to twice its size on the page, never past its capture's pixels and never smaller than the window allows. Where that is larger than the window, the pointer's place in the window is the reader's place on the screen; on touch it scrolls. A click, Esc, the wheel or the page scrolling sends it back. The field is the board's own material, and over it the cursor is “Close ×”. Reduced motion cross-fades.
  - `ruleStrings.ts` (`RuleStrings`, via `StringRule`): the full-measure chapter rules are `PluckedLine`s, with a wider ring than the homepage index's. One pointer listener and one frame loop for the page; the loop runs only while a string rings, and off-screen rules are never measured. Each rule draws in from the left when it first comes on screen. Touch and reduced motion get the drawn rule only.
  - `SpringRule`: a damped spring (the notebook's old cover line), y = e^(−4.4u)·cos(2π·3.2u), then flat across the measure, as the case study's closing rule. It draws in on view.
  - `RevealOnScroll` variants: `set` (boards: set down, settling with the cover's spring), `ink` (quotes: fade in place), `rise` (the default, used by the older layouts).
- **About (`AboutRoute`, `components/about/`):**
  - `letterField.ts` (`LetterField`): the title's letters swell under the cursor, by the homepage name's rule at poster size (a Gaussian field a fifth of the window wide, eased each frame). Letter centres are measured from the title's own corner once the title has risen in, and on resize; the loop runs only while a letter is moving. The page's scroller is `body`, so nothing here reads `window.scrollY`.
  - `SitePlan`: a plan perspective on a 2D canvas, in three files. `planPen.ts` is the projection and the solids: what is on the cut (`CUT`, 2.1 m) is at true scale and never moves, and everything under it is drawn toward the eye, so level things keep their shape and only upright ones lean. `planHouse.ts` is what is in the house, in metres; each room is clipped to its opening in the cut, and its things are drawn far side first, so within one thing write the parts from the floor up. `sitePlan.ts` moves the eye (cursor, scroll on a phone, keyboard focus), the doors and the lights; it draws nothing while nothing moves. Room names sit on the cut and stay put; “Front door” lies on the ground and moves with it (1080px and up). Under 720px the plan is turned a quarter (`turned`). Reduced motion: at full depth from the start, and the eye stays in the middle.
  - `standsUp.ts` (`StandsUp`, shaders in `standsUpShaders.ts`): the foot's model, in WebGL 2. The walls are instanced boxes on a grid of modules; their heights are also drawn from above into a small map, and each pixel walks that map toward the lamp for its shadow, softer with distance. Nothing is loaded or compiled until the foot is within 75% of a window, and frames run only while it is on screen. A slow machine drops the canvas's density (1.75 down to 1) before it drops frames. The class makes its own `<canvas>`: a context that was let go can't be had again from the same element (StrictMode mounts twice). The light evens out behind the foot's words (`open` in `MODEL_FRAG`); keep that, or the labels wash out when the lamp is over them. Boxes overlap by `LAP` so no cracks show. Reduced motion: it is already standing, and the roofline doesn't swell.
- **Smaller helpers:**
  - `useInputModality`: keyboard vs. pointer.
  - `useMediaQuery`.
  - `useReducedMotion`.
- **`motion.ts`**: cubic-bezier easing and a cancellable tween. The interface easing is the `--ease-settle` token: the cover's spring, gentled.

Reduced motion:
- The book's open and close become a short cross-fade.
- The intro, name, lamp, tilt, pendulum and peek are off. The line under the name fades between its two titles.
- A cover pointed at doesn't move or play, and nothing is carried to a case study: the page changes plainly.
- The index's rules don't ring and its letters don't follow the cursor. The row's rule cross-fades to ink, its label gets a little heavier, and the arrows stay put.
- The cursor labels still replace the cursor.

## Routing

React Router v7 with client-side routing:

| Path | Route |
| --- | --- |
| `/` and `/works` | `HomeRoute`, rendered directly in `App.tsx` so it stays mounted across the two. The URL decides whether the book is open. Opening pushes `/works` with `state.fromHome`; closing goes back if it can. A visit that starts on `/works` starts with the book's state `open`, so the homepage's words never show and fade away. |
| `/works/:slug` | `ProjectRoute` (case study). Its back link returns to `/works`, which shows the open spread without replaying the opening. |
| `/cv` | `CvRoute` |
| `/about` | `AboutRoute` |
| `/radio` | `RadioRoute`: the playground's receiver (`RadioReceiver`) with a page to itself, on Vellum. Change the radio once and both change. `mountRadio` takes the element it stands on and the `Stage` that says when it may run; keep it scoped, because going back to the playground both radios are in the document for a moment. |
| `/playground` | `PlaygroundRoute`. Opened from the homepage's fourth line on a pointer's screen, it is rendered in `App.tsx` beside `HomeRoute` (`over`), which stays mounted and inert under it (`covered`); `location.state` is `{ from, over }` (`PlaygroundState`), and `over` must match this load of the app (`playgroundWindow.session`). Otherwise it is an ordinary route. `/works/build-with-ai` redirects here. |
| `/journal/:slug` | `JournalRoute` |
| `/colophon` | `ColophonRoute` |
| `*` | `NotFoundRoute` |

Route components wire together layer components and data. Keep them thin.

## Image handling

- **Notebook assets:** in `public/notebook/` (cover board, v2 spread, ribbon), as WebP at q85. Geometry is in `data/notebook.ts`. The cover's face is the spread's right-hand board, so nothing stretches when it opens.
- **Covers:** the works page's are built from the screens in `public/covers/` (WebP, and an MP4 for Ebb). The earlier ones, in `public/canvas/`, are no longer shown there. Case study screenshots are in `public/images/{slug}/`.
- **Fonts:** self-hosted in `public/fonts/` (`@font-face` in `styles/typography.css`, three faces preloaded in `index.html`, Geist where the page opens with it: the homepage, the notebook, the case studies, the playground; and Geist Mono on the homepage, the one page that uses it).
- **Tab titles:** `titleFor` in `App.tsx` sets one per route.
- **Plate pattern:** 1px ink border, mono caption. The works page's covers have two lines in Geist instead.
- **Hand-drawn marks:** inline SVG when small.
- **Lazy-loading:** use `loading="lazy"` on `<img>` tags below the fold.

## Deploy

SPA needs a fallback rewrite rule — all routes serve `index.html`. Cloudflare Pages uses `public/_redirects`. Because of it, a missing file is answered with the page and a 200, never a 404. That is why deploys go through `npm run deploy` (`scripts/deploy.ts`), which publishes in two steps; see the root `CLAUDE.md`.
