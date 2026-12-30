# Design Tokens

Copy-pasteable values from `00-brief/vibe-guideline.md`. Use these exactly.

## Color

```css
--ink: #16265e;            /* Primary: type, rules, marks, most UI */
--ink-soft: #2a3a7a;       /* Secondary: captions, metadata inline */
--ink-muted: rgba(22, 38, 94, 0.2); /* Hairline rules, dividers */
--ink-faint: rgba(22, 38, 94, 0.08);
--paper: #f4f1ea;          /* Background */
--paper-soft: #ebe6d9;     /* Callouts, quote blocks, subtle panels */
--paper-shadow: #ddd6c2;
--sticky: #f1e6b8;         /* Sticky note process artifacts */
```

Only two colors (ink + paper). No grays, no accent colors. If a third color feels needed, use ink blue at heavier weight instead.

## Typography

| Role | Font | Weights | Size |
|---|---|---|---|
| Display XL (cover) | Fraunces | 300–500, `opsz` 144 | 88–104px, lh 0.88, tracking -0.03em |
| Display L (project titles) | Fraunces | 300–500 | 56–64px, lh 0.95 |
| Display M (section heads) | Fraunces | 300–500 | 32–40px |
| Body large (essay lead) | Fraunces | 300, 400i | 22px / 1.5 |
| Body (essay) | Fraunces | 300, 400i | 18px / 1.55 |
| Case-study reading text | Geist (`--font-reading`) | 330 | 16px / 24px, max 33rem (`--measure-reading`) |
| Case-study credits, the next project's line | Geist | 330 | 16px / 24px (15px on a phone) |
| Asides (margin notes, About's captions, the homepage's introduction) | Geist | 350 (`--weight-aside`) | 15px / 24px |
| Homepage: the name | Fraunces | 340, 340i (to 640 under the cursor) | 32px, lh 1.25, tracking -0.015em |
| Homepage: the line under the name | Geist Mono (`--font-mono-geist`) | 400 | 14px / 24px |
| The notebook's cover: title, years | Geist | 400, 300 | 4.24% and 2.88% of the cover's width (18px and 12px at 1440 × 900); 1.25 times that at 900px and under (`--type` in `FieldCover.module.css`), tracking -0.015em and 0.01em |
| Homepage: the index | Fraunces | 350 | 16px; its marks Geist Mono, 11px, tracked 0.12em |
| Case studies: the title (the only Fraunces on the page) | Fraunces | 300, 300i | `--type-xl`, 153px at 1440 (56px on a phone), lh 0.92, tracking -0.045em |
| Case-study chapter word, next project | Geist | 360 | 40px (32px on a phone), lh 1.05, tracking -0.035em |
| Case-study big number | Geist | 330 | 48px (36px on a phone), lh 1, tracking -0.04em |
| Case-study poster line | Geist | 300 (300i when it is a quote) | 72px (40px on a phone), lh 1.02, tracking -0.045em |
| Case studies: a line (the title's line, claim, section title, result, lesson, stage) | Geist | 360 (`--weight-line`) | 22px (`--text-line`), lh 1.22, tracking -0.022em |
| Case studies: a quote | Geist | 360i | 22px (`--text-line`), lh 1.26, tracking -0.02em |
| Playground: an opened tile's title | Geist | 400 | 24px (22px on a phone), lh 1.22, tracking -0.022em |
| Case studies and playground: small words (steps, drawing labels, tile names) | Geist | 400 (`--weight-word`; 540 for the scene that is playing) | 16px |
| Works page: a cover's name | Geist | 500 | 1.13% of the spread, 12.5–15.5px (14px on a phone), lh 1.36, tracking -0.01em |
| Works page: its second line, and the label beside the name | Geist | 350 | 1.02% of the spread, 11.5–14px (12.5px on a phone), lh 1.36 |
| Caption / metadata | JetBrains Mono | 300, 400 | 11–12px, tracked 0.1em |
| Caption / metadata on case studies | JetBrains Mono | 300 (`--weight-label`) | 12px, tracked 0.08em (captions 0.04em, lh 1.5) |
| Marginalia (v1) | Caveat | 400, 500 | 2–6 words max |

## Spacing & Grid

- **Max content width:** 1280px
- **Columns:** 12 desktop, 6 tablet, 4 mobile
- **Gutter:** 24px desktop, 20px tablet, 16px mobile
- **Margins:** 60px desktop, 32px tablet, 24px mobile
- **Baseline unit:** 8px

## Motion

- Small reveals: 240ms ease-out
- Page transitions: 480ms custom ease-out with slight overshoot
- Page turn / cover open: 600–800ms, `cubic-bezier(0.4, 0.0, 0.2, 1)`
- Hover states: 160ms ease-out
- Cover unfold easing: `cubic-bezier(0.34, 1.2, 0.64, 1)`

## Paper Grain

SVG noise at ~6% opacity, fixed to viewport, multiply blend mode. Inline in CSS, not a separate asset.
