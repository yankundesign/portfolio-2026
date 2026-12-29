# Works, as a plain grid

Prototype, 2026-12-28. Open `index.html` from disk. Yankun asked for a works page with no sketches, straightforward enough that a hiring manager sees at once what they worked on, after emmiwu.com, with the covers rebuilt and a workflow builder screen on Workflows.

## The page

- Three across, so all six are on one 1440 × 900 screen. The top row is work for companies (Workflows, AI Assistant, Fieldglass); the bottom row is Yankun's own (Ebb, ZAO, Playground).
- Under each cover, at rest: the name, one line, then where, role and status. Nothing waits for a hover except what a click does ("Read", "Visit ↗", "Open"), which takes the year's place.
- The left column is the homepage's bio, word for word. It stays while the page scrolls.
- The switch at the bottom left is the prototype's, not the page's: two or three across (`?cols=2`), and the builder with or without its activity list (`?builder=list`).

## The covers

One real screen on one ground, 5:4. Nothing in a screen is redrawn. The ground is a colour the product already has, lit from the top left. The frame cuts the screen off, and pointing at a cover moves it a little, to show more of what was cut off.

| Cover | Screen | Ground |
|---|---|---|
| Workflows | The builder, photographed from the running prototype: Clone user settings, at the check that splits it in two | The wine, violet and blue of its own bar, lifted |
| AI Assistant | `chai/staged/report-answer.png` | The teal of its chart, the blue of its mark |
| Fieldglass | The four role homepages, one behind the other, each 6% wider than the last | SAP's gold |
| Ebb | `s5-pause-tide.png` in a drawn phone | Its watercolour |
| ZAO | The workspace on zaoui.dev, tipped 9° as the site tips it while it assembles | Its black |
| Playground | Thinking states, from the playground; pointed at, it plays its six states | The notebook's cloth |

## Words

All from `data/projects.ts` and the site, except: Workflows' line is its summary cut short ("Workflows admins build once, check, and run"), and Playground's facts are its tiles' own labels.

## What came of it

Not built. Yankun asked for the covers in the open notebook instead (below).

`tools/`: `capture-builder.cjs` photographs the builder, `encode.cjs` makes the WebPs.

---

# Works, in the open notebook

Prototype, 2026-12-28, built into the site the same day with Layout 2 (`site/src/components/notebook/`: `NotebookWorks`, `WorksList`, `WorkCovers`). The site is the one to change now. Open `notebook.html` from disk. Asked for after the grid: two across, the builder with its list, in the open notebook, with no left column.

It is the real homepage and the real notebook (`site/src`), with other pages in the book. `notebook/build.mjs` swaps four imports and answers them from `notebook/src/`. Run it again after a change there or in the site.

- **The spread (Layout 2, chosen 2026-12-28)**: the two Control Hub projects large down the left page; Ebb, Fieldglass, ZAO and Playground small on the right, two by two. Two equal rows, so the small pictures are as tall as the large ones and all six captions stand on two lines across both pages.
- **Layout 1**, not chosen, still at `?spread=one`: to a page, one large picture and two small ones under it. All six are in view in the notebook at its real proportions, and nothing scrolls. The left page is work for companies (Workflows; AI Assistant, Fieldglass), the right page Yankun's own (Ebb; ZAO, Playground). The four small ones share a line across the spine.
- **The words are under the picture, in two lines**: the title, then what it is. At the right of the title, where it was made or what kind of thing it is; pointed at, that gives way to "Read", "Visit ↗" or "Open". After emmiwu.com: 13.5px and 12.25px at 1440 × 900, never under 12.5px and 11.5px. Role and status are not on the page.
- **Nothing is made or unmade.** The pictures are printed on the pages, the lining of the cover included, so they turn with it. The sketches' rule (both pages bare until the cover is down) was for drawings.
- It closes the way it does now: the tab, the paper around the book, Esc.
- `?from=home` starts at the homepage with the notebook shut. Under 900px it is the same six on plain paper.

## The covers, second round

One thing to a cover, large enough to read at the size it is shown. Still real screens, nothing redrawn.

In Layout 2 the covers stand in other frames than in Layout 1 (`[data-spread='two']` in `covers.css`), and two are different pictures: the assistant is two docked panels, before the question (`staged/docked-home.png`) and after it (`staged/docked-answer.png`); Ebb is one phone. The welcome panel is cut above its second suggestion, which is misspelled in the original ("configurationS"); the other sharp assistant screens have misspellings, jumbled axis labels or a customer's name in them, which show at this size.

| Cover | At rest | Pointed at |
|---|---|---|
| Workflows | The builder with its list, both paths out of the check | Moves left, to the next steps |
| AI Assistant | The panel alone, at the answer and its chart | Moves down, to the question that was asked |
| Fieldglass | Four windows, each showing its role's colour | They spread |
| Ebb | Three screens: what it is, the pause, the count | The middle phone plays the recording (`images/ebb/video.MP4`, made smaller, no sound) |
| ZAO | The storage card, whole. The screen is straight: no tilt (Yankun) | Moves up, to the requests |
| Playground | Thinking states, planning | Plays its six states |

## Words cut to fit one line

In the book only; a phone has room for the whole line. Fieldglass: "Vendor management workflows" (from "Simplified vendor management workflows"). ZAO: "Learning by building one with AI" beside "Design system" (from "Learning design systems by building one with AI"). Ebb, small and in a small window only: "A pause between tap and feed" (from "A pause between the tap and the feed"). Playground: "Side projects and experiments" (from "Side projects, tools and experiments, running").

## Before this

The first round had two books behind a switch. "Goes on" (long pages that scrolled) was not chosen and is gone. "All in view" had the words beside each picture.

A click here changes page plainly. On the site, a copy of the cover flies to the case study's opening board (`plateCarry`).
