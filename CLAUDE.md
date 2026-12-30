# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Personal portfolio for Yankun, a senior product designer. The site is built around one object, the **Field Notebook**, in three layers:

1. **Homepage** (`/`, "01 · Monograph"):
   - Words and a notebook, one pair in the middle of the page and equally tall: the capitals of the name are level with the notebook's top edge, and the index's last rule is on its bottom edge.
   - The name, "Yankun *Wang*", is one line of Fraunces at 32px, and each letter's weight and softness follow the cursor.
   - Under it, in Geist Mono, is what Yankun does: "Product designer in the Bay Area". Every 2.5 seconds a glitch turns the title into "Design engineer" or back (`RoleGlitch`); it waits while the mouse is on the line.
   - Then who this is, in Geist (`Bio` in `HomeRoute.tsx`): three short paragraphs, now, before, and where else (X, GitHub, LinkedIn, Rednote; the addresses are in `contact`, `data/cv.ts`). The facts are the CV's. Webex and SAP carry their marks (`CompanyMark`); only the last paragraph has links, and they are plain: the work is in the notebook. It never describes a product as hard or messy (a hiring manager reads that as their product).
   - The Field Notebook, a 3D book, stands beside the words. It tilts toward the cursor, and its shadow falls away from it, as if the cursor were a lamp. Its cover is titled "Fieldwork".
   - A four-line index ends the column: Works, Résumé (PDF), About, Playground. (Email is on the About page and the CV.) It has no numbers. It answers the cursor like the page around it:
     - Its rules are strings: crossing one plucks it, and a fast sweep strums all five.
     - Each label's letters swell under the cursor, like the name.
     - The row's rule inks outward from where the cursor came in.
     - Each arrow moves the way it points.
     - Pointing at Works cracks the notebook's cover.
     - Pointing at Playground deals a hand of six cards under the index, from under the notebook's corner. At rest there is nothing there.
   - The notebook *is* the navigation: there is no nav bar.
2. **Works** (`/works`): the same notebook, open.
   - Six covers, printed on its pages, all in view at once: Control Hub Workflows and the Control Hub AI Assistant are large, down the left page; Ebb, ZAO, Pixel & Prop and SAP Fieldglass are small, two by two on the right (`data/works.ts`). Two equal rows, so the words of the whole spread stand on two lines.
   - A cover is the product's own screen on one ground, cut off by the frame. Workflows is its builder, with the list of activities; Pixel & Prop is its home page's cards, one for each term.
   - The grounds are hushed: each keeps its project's hue, light and dark, with 38% of the colour it first had, so the screens carry the colour (`WorkCovers.module.css`).
   - Under each cover are two lines in Geist: its name, with where it was made at the end of the line, then what it is.
   - Pointing at a cover shows more of it: the screen moves, and Ebb's recording plays. The label at the end of the name's line becomes what a click does (“Read”, “Visit ↗”).
   - The covers are on the pages before the book opens. The back of the cover has the left page's print too, so it turns with the cover. Nothing fades in or out, and closing has nothing to wait for.
   - This replaced the six sketches on December 28, 2026, after emmiwu.com: a hiring manager sees at once what Yankun worked on. The prototype is `03-prototype-explore/works-grid/notebook.html`; the sketches are in `03-prototype-explore/works-sketchbook/`.
   - `/` and `/works` are one route, `HomeRoute`. The URL decides whether the book is open, and the book animates between the two.
   - On phones (≤ 900px) the works page is the same six covers on one page that scrolls: the two large ones, then the four small ones two by two, their lines in full, under “← Home” and the title.
3. **Project detail** (`/works/:slug`, the case study): a vertical-scroll editorial layout, long-form and well paced.
4. **Playground** (`/playground`): side projects and small interaction pieces, running. Show > tell.
   - A wall, pictures first: each tile is the thing itself (a recording playing, or a piece that works), with its name and one fact under it. Everything else is one click in: a ledger beside the picture at full size.
   - It opens from the homepage's fourth line, as a window: the frame grows from the hand of cards to the page, over the homepage. “← Home” and Esc close it back from the top of the page. (It was the works page's sixth cover too, until Pixel & Prop took the place on December 30, 2026.)
   - A direct visit, a phone and reduced motion get it as an ordinary page.
   - It replaced the Build with AI page in December 2026 (`/works/build-with-ai` goes to `/playground`). The prototype is in `03-prototype-explore/playground/`.

5. **About** (`/about`): who made the notebook, set like a case study (the fold, the running head, chapter marks).
   - The title, "Hi, I'm / *Yankun.*", is roman over italic at poster scale, and its letters swell under the cursor, as the homepage's name does.
   - The portrait is on the left page; one sentence on what I do and four short answers are on the right. The opener is the title alone: no subtitle, no facts line.
   - Chapter 01 is a drawing: this site as a small house in plan perspective, after Atelier Bow-Wow, on the page's twelve columns (a metre to a column). Each room is a page and is in use. The cursor is the eye, so leaning over a room looks down into it; pointing at one lights it and opens its door. On phones the plan is turned to run down the page and the eye follows the scroll.
   - Chapter 02 is three photographs on boards.
   - The foot is a floor plan that stands up: HELLO, drawn as a plan, tips up and its walls rise when the reader arrives. The cursor is the lamp, and one click turns the lights off. Yogurt sleeps in the first L. Nothing has to be clicked, and “Say hello”, the email, LinkedIn and the résumé are links from the start.

The portfolio itself is a product demonstration.

**Design evolution:**
- Field Notebook was selected over Liner Notes.
- The paginated book was replaced by the desk + canvas + vertical scroll model.
- In November 2026 the desk and canvas were replaced by the Monograph homepage and the open-notebook works page.
- In December 2026 the homepage lost its poster-scale name and top bar, and became a column of words beside the notebook.

See `00-brief/decisions-log.md` (2026-11-11 entries). The prototypes and the asset prompts are in `03-prototype-explore/homepage-awwwards/`. `prd-homepage-desk.md` and `prd-notebook-canvas.md` describe the retired desk and canvas.

The Field Notebook prototype (in `03-prototype-explore/`) established the visual language. That language (colors, typography, editorial plates, grain) is locked. The display format has evolved beyond it.

## Design source of truth

`00-brief/vibe-guideline.md` is the canonical reference for all visual and voice decisions. Consult it before making any design, styling, or copy decisions.

Key constraints from the guideline:
- Two-color palette only: ink blue (`--ink: #16265e`) on warm off-white (`--paper: #f4f1ea`)
- Typography: Fraunces (display + body), JetBrains Mono (metadata; on the homepage, Geist Mono, `--font-mono-geist`, for the line under the name and the index's marks), Caveat (marginalia placeholder). In the case studies, running prose is Geist (`--font-reading`: weight 330, 16px on 24px, lines held to `--measure-reading`, 33rem); Fraunces is the project's title and nothing else on the page (since December 30, 2026). The title's line, every claim, section title, quote, step and drawing label is Geist (`data-face="geist"` on the article: `--text-line`, 22px, at `--weight-line`, 360; quotes the same in its italic), and so is what is set large: the chapter words and the next project (40px), a big number (48px), the poster line (72px, in italic when it is a quote). The case studies' own values for these tokens are in one block, `.article[data-face='geist']` in `NotebookCase.module.css`. On the playground Fraunces is the title and the line beside it, and the names are Geist, at the tokens' own values (24px and 16px, at 400). On the works page all the words are Geist, scaled with the book. Mono labels on a case study are 12px, weight 300 (`--weight-label`), tracked 0.08em.
- No CSS frameworks, no Tailwind, no component libraries — plain CSS with design tokens is part of the craft demonstration
- Motion is weighted and paper-like. Respect `prefers-reduced-motion`: the notebook's open and close become a short cross-fade. No scroll-jacking.
- 12-column grid (1280px max, 24px gutter, 60px margin) for the homepage and project detail pages.
- Notebook cover ("Wheat and train"), after Raoul Dufy's *Champ de blé et train à vapeur*:
  - A field of wheat on a hill, on navy cloth; behind the hill a train and a house; on one ear a butterfly. The words are the sky: "Fieldwork" and "2024–2026", in Geist, paper-coloured. (These docs and the code still call the object the Field Notebook.)
  - An ear has as many grains as can be seen from there: a dozen in front, then one, then a dot. No rows: a plant has more room the nearer it is, and its ear grows to where no other ear is. It all leans one way. Keep it open and simple; a denser field was tried and was too much.
  - The field keeps to the type's own margins, left and right, and stands as far from the bottom edge as from the right. Nothing is cut off. Its ink is thinned (quieter than the type) and comes up to paper under the cursor.
  - The wheat moves softly, rooted and slow to come back. With a hand on the cover the train runs, and the butterfly goes to another ear when the hand comes near. Left alone, the train stops where all of it can be seen, and everything is still.
  - No edition number, no "Vol.", no name on the cover: the homepage already sets the name beside it.

## Repository structure

Design assets and planning live at the root. The deployable site lives in `site/`.

- `00-brief/` — Design briefs, vibe guideline, architecture plan (not deployed)
- `01-content/` — Raw case study writing as markdown drafts (not deployed)
- `02-assets/` — Design assets: illustrations, exports, source files (not deployed)
- `03-prototype-explore/` — Early HTML prototype explorations (not deployed, reference only)
- `04-reference/` — Visual references: Mary Kim zine, Jackie Zhang, type specimen (not deployed)
- `site/` — The Vite + React project (deployable)

## Build and development

The site uses **Vite + React + TypeScript** as a single-page application.

```bash
cd site
npm install
npm run dev          # Local dev server (Vite HMR)
npm run build        # Production build to dist/
npm run preview      # Preview production build
npm run deploy       # Build and put it live, in two steps (see Deploy)
```

TypeScript strict mode for all code. Self-hosted fonts (woff2) with `font-display: swap`.

## Deploy

Live at **https://yankun.design** (also `https://yankun-portfolio.pages.dev`). Hosted on Cloudflare Pages, project `yankun-portfolio`. DNS is at Cloudflare.

**Deploys are manual.** Cloudflare's dashboard "Connect to Git" flow has a known OAuth pairing bug on this account — the GitHub App installs cleanly, but Cloudflare's callback fails to pair, so there is no auto-deploy on `git push`. Every deploy goes through Wrangler from local.

### Workflow

After making changes, from the repo root:

```bash
cd site
npm run deploy
cd ..
git add .
git commit -m "<your message>"
git push
```

`npm run deploy` (`site/scripts/deploy.ts`) builds the site and publishes it in two steps. It takes about two minutes.

1. It publishes the page that is live now, with the new files beside it.
2. It waits until every answer for the new files is right: at least 60 seconds, then five clean rounds in a row.
3. It publishes the new page, with the last version's files still beside it, then checks the live site.

**Don't run `wrangler pages deploy` by hand.** For about half a minute after a deploy, some Cloudflare servers still have the old version. Asked for a new script, they answer with the page, and that answer is cached as the script for a year. On 2026-12-21 it left the site blank for part of the Bay Area.

- `npm run deploy -- --dry-run` does everything except publish.
- If it stops before step 3, the site is as it was; run it again.
- If a check asks for a new file while a deploy is spreading, add a query (`?check=1`), or the check itself can get the wrong answer cached.

`npm run deploy` ships the live site. `git push` updates the GitHub repo. They are independent — running one does not trigger the other. Order is not strict, but deploying before pushing is the cleaner habit: a failed build gets fixed before a commit lands.

### Wrangler auth

First-time use opens a browser OAuth flow to Cloudflare; stays logged in ~30 days. If `wrangler` reports `Failed to fetch auth token`, run `npm run deploy` again — it retries via OAuth automatically.

### Future fix

Retry the dashboard git-connect flow occasionally — the OAuth bug tends to clear after several days. Pages → yankun-portfolio → Settings → Builds & deployments → "Connect to Git." If it succeeds, auto-deploy on push starts working, but it publishes in one step, with the caching problem above; solve that before relying on it. A GitHub Actions workflow with a Cloudflare API token, running `npm run deploy`, is the backup. Decisions captured in `00-brief/decisions-log.md` under the 2026-05-10 entry.

## Image assets

Images in `site/public/` use two formats depending on usage:

**WebP at q=85** for the notebook (`notebook/`: cover board, open spread, ribbon) and other textures or hero objects. These load on the homepage, so weight matters.
- The notebook's cover is 1200px wide (it is never shown wider than about 540 CSS px).
- The full-size generated PNGs live in `03-prototype-explore/homepage-awwwards/assets/`. They are not deployed and not in git.

**PNG** for `canvas/mockups/*` (the project plates on the works page) and `images/*` (case study screenshots). These are kept lossless so text and fine UI stay crisp at zoom.

The works page's covers are built from the screens in `covers/` (WebP; Ebb's recording is an MP4), each saved at about twice the size it has in a 1440px window. They load once the homepage has settled, or as soon as the notebook or the Works row is pointed at; phones load them on the works page only.

The earlier covers, in `canvas/mockups/` and `canvas/thumbs/`, are no longer on the works page. Two of the PNGs are still used by the older case study layouts (`chaiContent.ts`).

Where an older WebP has its original PNG beside it in `site/public/`, that PNG is kept so you can revert: swapping `.webp` for `.png` in the source is a one-line change.

When adding a new image:
- Mockup tile, case study screenshot, anything where pixel fidelity at zoom matters → PNG
- Anything else (textures, plates, illustrations, hero objects) → WebP at q=85

## Architecture (site/src/)

- `styles/`: `tokens.css` (design tokens), `reset.css`, `typography.css`, `global.css`.
- `routes/HomeRoute.tsx`: the homepage and the works page, mounted for both `/` and `/works` (see `App.tsx`). It stays mounted across the two so the notebook can animate between them. It holds the name, the line under it, the introduction, the index, the About photo, and the URL-to-book sync. Esc closes the book.
- `components/notebook/`:
  - `Notebook.tsx`: the 3D book (pages, cover, shadows, ribbon, Close tab, click-outside-to-close).
  - `FieldCover.tsx`: the front board (the field on it is `interactions/wheatField.ts`).
  - `NotebookWorks.tsx`: the works spread. `WorksList.tsx` is the list on it (on the pages, on the cover's lining and on the phone), and `WorkCovers.tsx` the six covers.
  - `MobileContents.tsx`: the works page on phones.
- `components/project/`: project detail (vertical scroll, plate and reading layouts). Control Hub Workflows (slug `control-hub-agentic`, project 01), the Control Hub AI Assistant (`chai`, 02), Ebb (`ebb`, 03), Pixel & Prop (`pixel-and-prop`, 05) and SAP Fieldglass (`sap-fieldglass`, 06) use the notebook layout: shared pieces in `NotebookCase.tsx` and `NotebookCase.module.css` (running head, opener, chapter marks, the fold, one type scale), and every screen on a board (`ClothBoard.tsx`). Each case study has one ground, set on its `ScreenInspector`: Haze for Workflows (ink's hue lifted toward the lamp, with rings and grain), Vellum for CHAI (ink mixed into paper at 15%, for dark and light screens alike). Paper is kept for light artwork with its own mat or labels. SAP Fieldglass is on Vellum too: its four role homepages sit two to a board, each a whole page under its role's stamp (`tall`), and its composed slides, which have mats of their own, are shown as themselves (`tone: 'bare'`). Ebb's ground is Wash, the watercolour its own slides are composed on (`images/ebb/wash.webp`): its slides are shown as themselves, and its two phone recordings sit on Wash, each on the left page with its text on the right (`.beside`; a screen marked `phone` gets the display's corner and is held to the window's height). Pixel & Prop is on Vellum, and is the short one: four chapters, each a claim and the product proving it. Three of its boards are the product running (`LiveBoard.tsx`: its real page in a frame with one demo showing, from `public/pixel-and-prop/live/`, which `scripts/pixel-and-prop-live.ts` makes from the glossary's site; run it again when the glossary changes). Its own two drawings are in `PixelAndPropFigures.tsx`, its words in `data/pixelAndPropNotebook.ts`. The cover's navy cloth was the first ground and no page uses it now. The options are in `03-prototype-explore/case-study-backdrops/`. Pages: `ControlHubAgenticNotebook.tsx`, `ChaiNotebook.tsx`, `EbbNotebook.tsx`, `PixelAndPropNotebook.tsx`, `SapFieldglassNotebook.tsx`. All but Pixel & Prop have an older page, at `?v=3`; references in `00-brief/references/agentic-case-study-v4/`.
- `components/playground/` and `routes/PlaygroundRoute.tsx`: the playground. One stylesheet, `Playground.module.css`, scoped under a local `.root`; inside it the pieces keep their own class names (`:global`), because they are built and driven by plain functions in `interactions/playground/` (`mountThinking`, `mountHold`, `mountRewind`, `mountRadio`, `mountMessages`, `mountRecordings`, `mountOpened`, and `PlaygroundPage`, the page as a window). Each tile's component is its markup and one effect. `PlaygroundCards.tsx` draws the six cards of the homepage's hand (`playgroundHand.ts`); `playgroundWindow.ts` is where the hand registers as what the page opens from. The pieces are product UI in their own styles, so their colours are their own; the page around them is ink on paper. Recordings and stills are in `public/playground/` (MP4 with JPG posters). The recognitions' words are in `data/playground.ts`, never with a name.
- `components/about/` and `routes/AboutRoute.tsx`: the About page. It composes `NotebookCase`'s grid, type and pieces (`ChapterMark`, `ClothBoard` on Vellum, `ScreenInspector`) with two of its own: `SitePlan.tsx` (the floor plan: a canvas drawn by `interactions/planPen.ts`, `planHouse.ts` and `sitePlan.ts`, with the words laid over it in HTML) and `PlanFooter.tsx` (the foot: HELLO as a plan that stands up, in WebGL 2 with no library, driven by `interactions/standsUp.ts`, shaders in `standsUpShaders.ts`; without WebGL 2 it is the links on plain Vellum). Its words are in `data/about.ts`; lines marked `STAND-IN` are for Yankun to rewrite, and every fact is from `data/cv.ts`. Photos are in `public/images/about/` (WebP, with the PNGs beside them).
- `components/shared/`: reusable pieces (`Grain`, `FigCaption`, `CompanyMark`, ink filters, the wash tuner, the case studies' type panel, the works page's spacing panel, `StringRule`, `SpringRule`). The type panel is `?tune=type` on a case study and the spacing panel is `?tune=space` on `/works`, both on the dev server only.
- In the notebook case studies:
  - All five are set on the fold (`.a` and `.b` in `NotebookCase.module.css`): two edges, the page's left edge and its centre. The left page holds what to keep (the claim, a title, a quote); the right page holds why (Geist). First lines share a baseline. Boards and wide drawings take the whole spread; a phone's recording, a page tall, takes the left page. A sequence is a strip of steps (`StepStrip`: the run in Workflows, the three releases in CHAI), a title and its text a `Pair`, a scope or a rule a ledger entry under its reason (`Entry`), a research finding a quote under a full rule (`Finding`). A result that is a number is set as the number (3% → 18%, 1,000+, 12 s and 18 s). The opener's short answers are three across, or four (Fieldglass and Ebb). A one-word title (Ebb) is the italic line alone, and a fact can be a link (Ebb, on the App Store). Under 900px the pages stack, left first.
  - All five take the even setting (`.even` in `NotebookCase.module.css`): one size for every line on the left page, one for the right (16px), italic kept for quotes, and no rules over blocks (a strip of steps keeps its rules; a result that is a number keeps its size). All five add `data-face="geist"`: lines and quotes are Geist 360 at 22px, the words in drawings and under steps Geist 400 at 16px, the chapter words and the next project Geist 360 at 40px, a big number 330 at 48px and the poster line 300 at 72px. Only the title is Fraunces. In Workflows an interaction is shown as its states on one board over a strip of its steps (`SequenceBoard.tsx`, `useBoardSequence`); a close-up carries numbered marks in the board's margin with a legend under it (`pins` on a board's screen, `Legend`); a list is set as the drawing it describes (`CaseFigures.tsx`: `Journey`, `Rise`, `Stops`, `ModelRows`, `Ledger`, `Results`). An early recording carries a tag on its board (`flag`). What follows a legend stands a module's distance off. The prototype is `03-prototype-explore/workflows-case-v5/`.
  - Every still on a board enlarges on click (`ScreenInspector.tsx`, `screenView.ts`): it grows out of its place to twice its size on a field of the board's own material, and moves under the pointer where it is larger than the window. Recordings keep Play / Pause.
  - The chapter rules are strings, as on the homepage (`StringRule`, `ruleStrings.ts`): they draw in from the left and ring where the cursor crosses them.
  - A spring line closes the page (`SpringRule`; it was the notebook's cover line until December 2026).
  - Boards are set down on the page (`RevealOnScroll variant="set"`); quotes appear in place (`variant="ink"`). Nothing fades up.
  - The opener's facts are one mono line.
  - Opened from the works page, the opening board is that page's cover: a copy of it is picked up, flies across the change of page and lands as the board, its picture changing on the way (`plateCarry.ts`, `PlateCarrier.tsx`, mounted once in `App.tsx`). “← Works” from the top of the page carries the board home to its cover. Reduced motion, phones and the older layouts change page plainly.
- `interactions/`:
  - `notebookEngine.ts`: a plain class that drives the book. It works from two numbers, camera `t` and cover `p`, and writes transforms straight to the DOM.
  - `useNotebook.ts`: the thin hook around the engine.
  - Plain classes for per-frame work:
    - `monographPointer.ts`: the homepage's lamp, tilt, name and “Open →”.
    - `roleGlitch.ts`: the line under the homepage's name, whose two titles take turns in a tear (via `useRoleGlitch`).
    - `monographIndex.ts`: the homepage index (its strings, letters and ink), run from the pointer's frame loop.
    - `pluckedLine.ts`: a hairline that rings like a string when the cursor crosses it (the homepage index's rules, and the case studies' chapter rules).
    - `cursorLabel.ts`: labels that replace the cursor.
    - `plateCarry.ts`: a cover carried into its case study's opening board, and the board carried home to it.
  - Hooks:
    - Pointer and selection: `useMonographPointer`, `useTrailingPeek`, `useFollowLabel`, `usePlateLanding`.
    - Helpers: `useInputModality`, `useMediaQuery`.
  - `useReducedMotion`.
  - `motion.ts`: easing and tween.
- `data/projects.ts`: project metadata (titles, years, subtitles, mockups, external links). `data/notebook.ts`: the notebook's geometry and asset paths.
- CSS Modules (`*.module.css`) for component-scoped styles.

Engine-style animation code lives in plain classes, not in hook bodies. The strict React hooks lint rules reject refs read or written during render.

## v1 scope

**In:**
- Monograph homepage with the Field Notebook.
- Works page (the open notebook): six covers in the order of `WORKS` (`data/works.ts`), which is the order they are numbered in (`data/projects.ts`). The phone page has the same six.
- Playground (`/playground`), from the homepage.
- Case studies.
- CV page.
- About page.
- Journal pages.
- Colophon.
- 404 page.

Note: Smart Search was retired from the canvas in v0.7. It remains a *proof beat inside* the CHAI case study (`smartSearch` in `chaiContent.ts`); it is no longer a top-level project.

**Out:** Essays/writing section, side projects, contact form (email link only), dark mode, resume page content, about-me page content.

## Hard rules

- No placeholder lorem ipsum — stub with real titles and short real paragraphs, or flag as needing content
- No AI-generated prose for case studies — content in `01-content/` is written by Yankun
- Screenshots are full-color editorial plates (1px ink border, mono caption below) — never duotoned, never full-bleed
- Handwriting font (Caveat) is a v1 placeholder — will be replaced with real handwriting before ship
- Marginalia is 2–6 words max, never more than 2 per screen
- The notebook opening is the signature moment — invest craft here.
- Works page:
  - Nothing is pre-selected; a highlighted default reads as a mistake.
  - All six are in view at once, without scrolling.
  - The two lines stand under their picture, never beside it. The type stays small: the covers are the page.
  - A cover shows the product's real screen, as it is. Nothing in it is redrawn or tilted, and no two covers are built the same way.
  - The second line is Yankun's words, one line and never cut (`caption` in `data/projects.ts`; a shorter one in `data/works.ts` where the cover is small). Never invent a metric.
  - Nothing waits for a hover except what a click does.
  - No "FIG." labels.
  - Mono labels are at least 11px.
- Close controls attach to the thing they close (the tab on the book's fore-edge, the paper around it, Esc), never a distant button.
- Graphic devices (lines, patterns, marks) follow one stated construction rule (geometry, physics, a grid). Random-looking gestures are out.
- Prototypes in `03-prototype-explore/` must work when opened straight from disk (`file://`): plain `<script src>`, no ES module imports, no image masks.
