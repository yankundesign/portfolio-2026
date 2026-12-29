# Works covers: three quieter tones

The grounds behind the six covers on the works page, less saturated, three ways. December 29, 2026.

**Hushed was picked, at 38%, and is in the site** (`site/src/components/notebook/WorkCovers.module.css`). `built/` is kept as it was that day, on this computer only (it is not in git): build it again and “Today” becomes the site's new tone.

Open `index.html` (it works from disk). Keys 1 to 4, or ← and →, change the set; the two sliders at the top right move the set's saturation and lightness, and Copy gives the numbers. A link keeps the setting (`?v=3&colour=30`). `?from=home` starts at the homepage, with the notebook shut.

| # | Set | Its rule | Saturation, all six, measured beside the screens |
| --- | --- | --- | --- |
| 1 | Today | the live page, unchanged | 100% |
| 2 | Hushed | each ground keeps its hue, light and dark, with 38% of its colour. ZAO's was already this quiet and is unchanged | 44% |
| 3 | Pale | each hue as a tint a step under the page's paper; the Playground's cloth is pale too | 26% |
| 4 | One ink | one hue, the site's ink, at six weights: dark screens on light grounds, light screens on deeper ones | 47% |

- The page is the site's own (`site/src/routes/HomeRoute`), built as it is; only the grounds and the screens' shadows are laid over it, in `src/tones.ts`. The screens are never touched.
- Colours are worked out in OKLCH and kept inside sRGB. Ebb's watercolour and the Playground's cloth are pictures, so they are filtered.
- Build: `node 03-prototype-explore/works-tone/build.mjs`.
