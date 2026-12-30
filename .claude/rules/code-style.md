# Code Style

## Stack

- **Vite + React 19 + TypeScript** — single-page application with client-side routing
- **React Router v7** — real URLs, SPA fallback on deploy
- **CSS Modules** (`*.module.css`) for component-scoped styles
- **Plain CSS** with design tokens — no Tailwind, no CSS-in-JS, no component libraries
- **Self-hosted fonts** (woff2) with `font-display: swap`

## React conventions

- Functional components only, TypeScript strict mode
- Props defined as interfaces, exported alongside the component
- Interaction logic lives in custom hooks (`src/interactions/`), not inline in components
- Components are pure: props in, JSX out. Route components wire together components and data.
- CSS Modules for component-scoped styles; global styles in `src/styles/`

## Component organization

Four subdirectories in `src/components/`, one per layer, plus `shared/`. The homepage itself is `routes/HomeRoute.tsx`, which serves both `/` and `/works`.

- **`notebook/`**: the Field Notebook (homepage object and works page).
  - `Notebook.tsx`: the 3D book.
  - `FieldCover.tsx`: the front board.
  - `NotebookWorks.tsx`: the works spread. `WorksList.tsx` is the list on it, and `WorkCovers.tsx` the six covers.
  - `MobileContents.tsx`: the works page on phones.
- **`project/`**: project detail (vertical scroll, plate and reading layouts). `LiveBoard.tsx` is a board with the product running on it (Pixel & Prop).
- **`playground/`**: the playground's tiles (`ThinkingStates`, `CanvasFilm`, `HoldToApprove`, `TeamMessages`, `Rewind`, `Radio`, `ZaoCharts`, `WriteLikeWebex`), the opened view (`Opened`), the six cards (`PlaygroundCards`), and one stylesheet scoped under `.root`. The route is `routes/PlaygroundRoute.tsx`.
- **`about/`**: the About page's own pieces: `SitePlan` (the site as a house in plan perspective) and `PlanFooter` (the foot: a plan that stands up). The rest of the page is `project/`'s notebook pieces, composed in `routes/AboutRoute.tsx`.
- **`shared/`**: reusable across layers: `Grain.tsx`, `FigCaption.tsx`, `CompanyMark.tsx` (Webex and SAP in the homepage's introduction), ink filters, the wash tuner.

## CSS

- Use design tokens from `tokens.css` via `var(--token-name)` — never hardcode color or spacing values
- CSS Modules for components (`.module.css`), global styles only for tokens/reset/typography
- No icon libraries — use inline SVG or omit

## TypeScript

- Strict mode enabled
- Interaction code lives in `src/interactions/`:
  - `notebookEngine.ts`: a plain class that drives the book.
  - `useNotebook`: the thin hook around the engine.
  - Plain classes: `monographPointer.ts`, `monographIndex.ts`, `roleGlitch.ts` (the line under the homepage's name), `pluckedLine.ts`, `cursorLabel.ts`, `plateCarry.ts` (the cover carried between the works page and a case study), `ruleStrings.ts` (the case studies' ringing rules), `screenView.ts` (a board's screen enlarged), `letterField.ts` (the About title's letters), `wheatDrawing.ts` and `wheatField.ts` (the notebook's cover: what is drawn on it, by rule, and what moves it, with its shaders in `wheatFieldShaders.ts`), `planPen.ts`, `planHouse.ts` and `sitePlan.ts` (the About floor plan: the perspective and the figures, what is in the house, and what moves it) and `standsUp.ts` (the About foot's model, with its shaders in `standsUpShaders.ts`).
  - `playground/`: the playground's pieces as plain functions, `mountX(): () => void`, each addressing its tile's parts by class name (`kit.ts` has their shared `Scope` and `stage`); `page.ts` is the page as a window. `playgroundHand.ts` (the homepage's hand of cards) and `playgroundWindow.ts` (what the page opens from) sit beside them, with `usePlaygroundHand`.
  - Hooks: `useMonographPointer`, `useRoleGlitch`, `useTrailingPeek`, `useFollowLabel`, `usePlateLanding`, `useInputModality`, `useMediaQuery`, `useReducedMotion`, `useRunningHead`, `useBoardVideo`, `useBoardSequence`, `useInspect`.
  - `motion.ts`: easing and tween.
- Each hook returns state and handlers that components consume.
- Per-frame, imperative animation belongs in a plain class or inside effects, not in hook bodies. The project's React hooks lint rules reject refs read or written during render.

## Animation

- Start with CSS transitions and Web Animations API
- Add Framer Motion only if CSS/WAAPI feel limited — don't pre-install
- All motion respects `prefers-reduced-motion` with dignified static fallback (cross-fade, not instant cut)

## Images

- Screenshots: WebP with PNG fallback
- Always use the editorial plate pattern: 1px ink rule border, mono caption below (`fig. 01 · description` in case studies; the works page's covers have two lines in Geist instead)
- Lazy-load below the fold
- Hand-drawn marks: inline SVG, stroke 1.2–1.6px, ink blue, round line caps
- Process artifact rotation via CSS `transform: rotate(±2deg)` — never bake rotation into images

## Performance targets

- Lighthouse 95+ across all categories
- Fonts self-hosted, `font-display: swap` with `size-adjust` fallback
- Paper grain SVG inlined in CSS, not a separate request

## Accessibility

- All color contrast WCAG AA minimum
- Hand-drawn SVGs: descriptive `aria-label` or `aria-hidden="true"` if decorative
- Marginalia has real text for screen readers
- Focus states: 1.5px ink rule, offset 2px
- Keyboard navigable:
  - Enter or Space on the notebook opens it, and focus lands on the first contents entry.
  - Tab moves through the contents.
  - Esc or the Close tab closes the book.
- Typography uses `rem` units
