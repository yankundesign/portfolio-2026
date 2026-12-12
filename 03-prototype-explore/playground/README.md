# Playground: the homepage's fifth line, and the sixth plate

A prototype for replacing the "Build with AI" page. Not deployed; nothing in `site/` uses it.

Open `index.html` straight from disk, or run the `prototypes` launch config and go to `/03-prototype-explore/playground/`.

## The idea

The playground has two ways in: a fifth line at the foot of the homepage's index, and the works page's sixth plate (Build with AI's place on the contact sheet: unnumbered, with no contents row).

`index.html` is a still stand-in for both pages (the homepage with its closed notebook, and the open notebook with its contents and six plates), with the playground page under them. It starts on the homepage. Works or the notebook goes to the works page; `Esc` or the paper around the book comes back. Between those two the real site opens the notebook; here they change plainly.

- **The homepage's line.** Playground is row 05, last, so its cards land right under it. Pointing at it deals a hand of six cards out from under the notebook's lower left corner onto the paper below the index, first card first, each on a spring; leaving gathers them, last card first. In the hand, the card under the cursor rises. At rest the page is as it was, plus one line. The window opens from the hand and closes back to it, and the page's back link reads "← Home". The index sits half a row higher than on the live page to give the hand its paper.
- **The plate** is a cover like its five neighbours, and the one that plays. On the notebook's navy cloth, a hand of six cards on one arc, 5.4° apart. Each card has the Shopping Canvas card's anatomy (a picture, then two lines), and each picture is one drawn mark for one thing in the playground: cards on a canvas, a speaker, a message, a tree of decisions, type. No product photos. The card under the cursor comes up out of the hand.
- **Opening it** follows the works page's own rule: the frame moves, the picture changes inside it. The cover gives way to the page's paper, then the frame's four edges move out to the window's (680 ms).
- **Closing**: "← Works" or `Esc` closes the frame back to its plate from the top of the page. Further down, the page changes with a short cross-fade. `#playground` opens the page directly.

## The page is a wall

Pictures first. Five things on the 12-column grid. A tile's caption is its name and one mono fact; everything else is one click in.

| Tile | What it shows | Source |
| --- | --- | --- |
| Thinking states (4, first) | An agent's six states (reading, planning, waiting on you, acting, stuck, done) worn by one character on a soft white card; the card and its controls are the soft product UI of an agent directory, the character is drawn in ink. Its body is one closed curve and each state has a silhouette of its own: a page, a cloud, an egg, a cog, a crumpled sheet, a pebble. The face is two dots, brows and a mouth of one stroke, and it looks where the state looks (at the cursor while it waits). The line is redrawn a little differently every 150 ms. Ink marks stand round the head while it waits and once when it is done. It is drawn with a brush by default (one loaded stroke, left open where it began); two swatches in the card's corner switch it to a cut-out (a solid shape on two legs, the face in paper) and back. Left alone it plays the run; the dock holds the six silhouettes and Play / Pause. “Go ahead” and “Try again” move it on. With motion reduced it holds each pose and the dock steps. | Built in the page. The six one-line descriptions are stand-ins. |
| Shopping Canvas for AI (8) | The five marketing films, chained, playing in place. | `ai-shopping/marketing/out/*-neutral-loop.mp4` |
| Hold to approve (8) | A product component at its real size: an approval queue, the kind an admin console shows when agents ask before they act, set in Geist on a quiet ground. Its text has three levels that share no size, weight or tint: what is asked (15 px, ink), its terms (13 px, ink at 68%) and measures (11 px mono). “Can't be undone” is the only tag, and settled rows dim so the ones still waiting lead. The approve button is an ordinary 36 px button that is held instead of clicked. One rule sets how long: 0.45 s × (1 + log₁₀ n), n being how many things the request touches, and twice that when it can't be undone. The button states the time, and its foot carries one tick per tenth of a second, so a heavy ask has a dense ruler before it is touched. Held, the key goes down on its lip, a lighter ink runs across it, the ticks light and the label counts what is being approved. Let go early and it springs back and says where you stopped; held through, the buttons give way to a receipt and the queue's count drops. Declining is one click. Space or Enter holds it from the keyboard. | Built in the page. The four requests are made up and say “Illustrative”. |
| The team (4) | Six recognitions as the messages they are, in the Thinking states' style: Vellum, soft white bubbles, Geist, pills. Three levels of text, as in Hold to approve: the title (15 px, 560), the words (13 px, ink at 72%), the small labels (11 px mono). The award hangs on the bubble as an ink pill, the way a reaction does. In place of a portrait each sender is one of the ink characters: a silhouette from the Thinking states' six, brushed or cut out, wearing what the message says. They arrive one at a time, each after a moment of typing. Opened, each is given at length on the same ground. No names. | `site/public/images/build-with-ai/testimonial-*.png`, words verbatim |
| Rewind (its own row) | A finished run of six steps, and how far it can be taken back. The strip is the run's time (each step as wide as the time it took); dragging the handle back undoes the steps, last first, in the five workspaces beside them: people (dots) walk back, a name is typed back, an archive is lifted. One step can't be undone, an email, so the handle stops there and the strip before it is hatched. The handle is the ink character. In the Thinking states' style. | Made up, and tagged Illustrative |
| Radio (its own row) | A receiver you can use, in five materials: Paper, Cloth, Steel, Blueprint, Lacquer, standing on Vellum like the other interaction tiles. Three stations, three kinds of sound (music, a voice, the sea); the screen draws the sound itself, as a music player's does, and the speaker's dots carry it. | Drawn in the page; the voice is `site/public/radio/intro.mp3` |
| ZAO charts (4) | Six recordings of the design system's charts being inspected. Each is cut to its own card (the rectangles are measured from a frame) and the cards lie on the cloth, two to the board, three taking turns in each place. Every card has one width, so their edges line up, and the board is as tall as Write Like Webex beside it. | `design-system/output/gallery/charts/light/*.mp4`, cropped in the page, not re-encoded |
| Write Like Webex (8) | One recording, as large as the canvas. | The live page's GIF, converted to MP4 |

**Opening a tile.** The picture is lifted out of its place and grows to the stage, and a ledger comes up beside it: what it is, facts, and two or three notes. Under the picture is more of the thing, each picture with a line:

- Shopping Canvas for AI: the strip of five scenes (the film's playhead), then four stills with the film's own lines.
- Write Like Webex: the solution screen, the guideline system and the plugin in context.
- ZAO charts: all six, playing side by side while they are on screen, each under the question it answers.
- The team: no picture to lift; the six messages come up at length, two to a row.

`Esc`, "← Playground" or the stage's ground closes it. From the top of the stage the picture goes back to its place; further down it changes plainly.

**Radio.** One number, the frequency, 88 to 108.

- Three stations sit on the band, each a different kind of sound, which is why there are three: Keys 91.5 (music: sixteen notes, one every half second, on a loop), Indigo 98.6 (a voice: the real radio's intro), Tide 104.3 (the sea: a swell every six seconds). The keys say Music, Voice, Sea; the screen names the station. How much of one you receive is a Gaussian of your distance from it, 0.45 MHz wide; the rest is static.
- The screen is an oscilloscope, as on a music player: it draws the sound itself, 24 ms a sweep, each sweep starting where the wave crosses zero going up, so a held note stands still. Notes are smooth and repeat; a voice is a burst for every pulse of the vocal cords; the sea is slow and shapeless; static is fuzz. The loudest peaks round off against the glass. The AM / FM switch is gone (2026-12-12): it drew the carrier, which no radio or player shows, and it was an option with no reason a listener would know.
- The speaker's dots: sound leaves the centre and takes 0.9 s to reach the corner, and each dot shows how loud the sound was when the wave now passing it set out. So notes are rings, words are uneven rings, the sea is a slow tide, static is snow. The cursor pushes the dots aside (58 px reach), and a tap sends a ring out from under it (240 px a second, gone in two), with a low thump if the sound is on. The screen and the dots show what is on air at the volume set, whether or not the browser is playing it.
- The dial turns 270° across the band (arrow keys move 0.1 MHz, with Shift 1). A station key carries the needle there through whatever lies between.
- Sound is off until the switch is on. Static is filtered noise, Keys the loop written out by the same formula the screen draws, Tide low noise under the same six-second swell, and Indigo is the real radio's intro. The voice's loudness was measured from the recording (25 values a second) and drives the screen and the dots; its wave is modelled (a pulse train through three formants), because a page opened from disk can't read the recording's samples. The dial clicks once per MHz, in each material's own pitch. Leaving the row, opening a tile or leaving the page switches it off.
- A material changes how each part is made and nothing else: every material is one set of values for the same parts. Paper is pressed and raised, Cloth stamped with a paper label for a screen, Steel brushed with a dark glass, Blueprint drawn, Lacquer polished with bone keys. The cursor is the lamp, as on the homepage.

## Dropped

- The back-of-the-book flip (2026-12-12): the turn was too much. The fifth homepage line was dropped with it and asked back later the same day, at the foot of the index.
- Product cards cut from the film as the plate's hand (2026-12-12): it read as a shoe advert.
- The page as stacked sections of text and pictures, the yellow sticky slips, and the Labs shelf with its lone string and empty slots (2026-12-12). `pluck.html` is still in the folder, but nothing links to it.
- Studio Sync (2026-12-12), replaced by ZAO's charts, which move.
- The recognitions as ink stamps (2026-12-12): not readable, and a visitor could not tell what they were. The Colophon tile. The Radio as a line drawing with a dot wave.

## Rules it follows

- Ink and paper. Steel is the one material that leaves them, a blue-grey mixed from ink; it is there because the Radio is a study of materials.
- The opening runs on one number, `u`: 0 is the plate, 1 is the window. `PGProto.at(0.4)` in the console holds a frame; `PGProto.material('steel')` sets the Radio's material, and `PGProto.radio.tune(97.9)` its frequency.
- The running head's rule is the site's `PluckedLine`. `shared/string.js` is a plain script (no modules) so the page opens from `file://`.
- Reduced motion and phones cross-fade instead of opening a frame; the cards hold still, the messages are all there at once, the Radio's screen and dots hold one frame (the dots still part for the cursor), Rewind opens already finished and its handle moves without easing, and the films wait for Play.

## Before any of this ships

- **Copy.** The opener sentence and the messages' heading ("What colleagues wrote to me") are stand-ins, marked `STAND-IN COPY` in the HTML. The ledgers use sentences from `ai-shopping/README.md`, ZAO's data-visualization guideline and the live Build with AI page, and the stills use the film's own lines. All of it is Yankun's to approve.
- **Who wrote the messages.** Each is labelled "Colleague", because names stay out and I don't know the roles. A role ("Design director", "PM") would say more; only Yankun can supply them. The fifth went to three people and says so.
- **Radio.** Keys and Tide are made-up stations to give the dial something to find; Indigo is the real one. On the site this could become the real radio's skins. The sound has not been listened to by anyone yet: the keys' tune, the sea and the tap's thump need a human ear.
- **Rewind.** The run, its steps, the workspaces and every line of its copy are stand-ins. Undo is strictly last-first; whether a real product should let one step be undone out of order is a design question this does not answer. `PGProto.rewind.set(27)` holds it at 27 s; `PGProto.rewind.play()` runs it again.
- **The homepage's hand.** The live notebook tilts toward the cursor; the tucked cards would have to sit under it in the same 3D space, or be hidden until dealt. `monographIndex.ts` would own the row, as it owns Works cracking the cover. Phones get the row without the hand.
- **Hold to approve.** The four requests and the constants (0.45 s, the doubling) are mine, chosen so the lightest ask is half a second and the heaviest four; Yankun should tune them by hand. “Ask again” on the stage's foot is the prototype's own control, not part of the component. It has no opened view yet. It follows from the Workflows case study (an agent's actions approved by a person) but uses none of its screens. The first version (a tilted slip, a rubber stamp, a 244 px dial) was rejected on 2026-12-12 as nothing a real application would ship; references for the second were four recent.design posts where a product-sized control sits on a quiet stage. The faces on the messages are drawn, not anyone's likeness.
- **Grounds (2026-12-12).** The page is plain paper: its dot grid was removed ("it looks cheap"). The Radio stands on Vellum, not on the page's own colour, so the Paper material reads as an object; its raised edge was retuned for the darker ground (less white on the lit side, a deeper shadow).
- **Order (2026-12-12).** Thinking states opens the wall, beside Shopping Canvas for AI; Hold to approve and the team's messages are the second row; then Rewind, then Radio, then ZAO charts and Write Like Webex. The first row keeps the canvas at 16 : 9 at full width; between 901 and 1180 px the two stack so the film is never cropped.
- **Thinking states: four ways to draw the character.** `thinking-characters.html` is the comparison sheet the choice was made from (pen, brush, cut-out, print). On 2026-12-12 the brush was chosen as the default, with a switch to the cut-out; both are in the tile. The sheet is kept as a record and is not part of the playground.
- **Thinking states: the character.** Two versions were turned down on 2026-12-12. The first face (a plain body with two white pill eyes and nothing else) read as another assistant's mascot. The notebook as the character (the cover, its line, the ribbon, no face) was turned down outright; a copy is kept outside the repo. The face stays, with features of its own.
- **Thinking states.** The six lines under the state names are stand-in copy, marked `STAND-IN COPY`; the character has no name. It is ink on the card's white, on the case studies' Vellum, so it stays inside two colours. The ring and the pixels of the first version are gone: ink marks do their work. The Playground hand still has six cards; this piece has none yet.
- **ZAO charts.** The ledger's sentences are from `design-system/docs/data-visualization.md`; the charts say "Illustrative data" on themselves. ZAO is also plate 04 on the works page, so this tile shows only its charts.
- **Plate on phones.** On the site the plate would be live on the sheet and a still on phones, where the works page is a list.
- **Assets.** `assets/` and `fonts/` are copies (about 13 MB, mostly video). They are untracked.
- **Scope.** `portfolio-scope.md` still lists side projects as out of v1.
