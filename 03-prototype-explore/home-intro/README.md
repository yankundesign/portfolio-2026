# Homepage: where the introduction stands

Open `index.html` (it works from disk). Keys: `1` to `7` or `←` `→` change the layout, `I` changes the icons between ink and the brands' colours, `R` replays the entrance. The address keeps the choice: `?v=2&icons=colour`.

| # | Layout | Where the introduction stands |
|---|---|---|
| 1 | Right | Top right, level with the capitals of "Yankun". The menu moves to the bottom left and ends on the line "Wang" stands on, so the name holds two corners and the words the other two. |
| 2 | Left | Directly above the menu, in one column under "Yankun". The name and the notebook are exactly where they are today, and the menu ends on the line "Wang" stands on. |
| 3 | Centre | Two parts. Above, "Yankun" at the top left and "Wang" lower at the right, with the notebook in the middle of the page, low enough that the name's last "n" shows above it. Below, three columns: the menu, the introduction under the notebook, and the four places as a list that faces the menu. |

Three more, without the poster name and with the notebook on the right (after raphaelsalaja.com and emmiwu.com):

| # | Layout | How the name is shown |
|---|---|---|
| 4 | Quiet | As the first line of the text, at the text's own size (15px Geist). No top bar, numbers or rules: the menu is four lines, each over what is there. The words and the notebook are one pair in the middle of the page. |
| 5 | Spine | Down the notebook's side, as a title runs down a spine, from the cover's top edge to its bottom edge. The letters still swell under the cursor, to 380 at most, so the two words never meet. The notebook is the largest of the six. |
| 6 | Contents | In the top bar only, facing Works, Résumé and About. The six works are listed by name; pointing at one draws a print of its cover out from under the notebook. |

Quiet, taken further:

| # | Layout | What changes from Quiet |
|---|---|---|
| 7 | Quiet serif | "Yankun *Wang*" is Fraunces again, 32px on one line, and its letters swell under the cursor (`src/nameField.ts`: the poster's rule, with the field sized to the type, 1.75em; weight 340 to 640). The menu is the site's ruled one without its numbers. The name is 32, the menu 16 and the text 15. The line under the name is Geist Mono, 14px: "Product designer in Bay area", and every 2.5 seconds a glitch turns the title into "Design engineer" or back (`src/roleGlitch.ts`: two titles, three bands, eight beats of 50ms, a five-second loop; it waits while the mouse is on the line, the tab is hidden or the book is open, and is a soft fade with reduced motion). X, GitHub, LinkedIn and Rednote are plain links here, without their icons; Webex and SAP keep theirs. The marks in the menu are Geist Mono too, so the page has one mono. The Playground's cards land under the menu, as on the live site. |

**Chosen: 7, Quiet serif**, built into the site on 2026-12-28 (`site/src/routes/HomeRoute.tsx`). The decision, with what was rejected, is in `00-brief/decisions-log.md`.

The notebook is titled **Fieldwork** in all seven (picked over Field Notebook, Working Drawings, Daybook, As Built, Groundwork and Workbook).

These are the site's own parts (`site/src`), placed by `src/Home.module.css` (1 to 3) and `src/New.module.css` (4 to 7). `src/before/` holds the four files of the old homepage they stand on. The page here is built and keeps working, but it can't be built again as it is: the notebook opens on the works page's sketches, which left `site/src` the same day (they are in git at `d2de07f`). In 1 to 6 the menu stands at the foot of the page, so the Playground's cards are dealt above it (Right, Centre) or beside it, from under the notebook (Left, Quiet, Spine, Contents). About, Playground and the case studies open on the live site.

Built with `node 03-prototype-explore/home-intro/build.mjs`. The marks are from Simple Icons (CC0). `fonts/geist-mono-latin.woff2` is Vercel's Geist Mono (OFL), copied from design-eng-learning.
