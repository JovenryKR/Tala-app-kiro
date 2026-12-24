# TALA UI/UX Design System

Centralized in [`src/app/globals.css`](../src/app/globals.css). Zero runtime CSS-in-JS dependencies.

## 1. Design Principles (Apple HIG + WCAG 2.2 AA)
- **Clarity & Deference:** Content and operational status come first; chrome stays quiet.
- **Consistency & Predictability:** One button grammar, one semantic tag vocabulary, one 4 px/8 px spacing scale.
- **Immediate Feedback:** Every action reports busy, success (`toast` / `role="status"`), or error (`role="alert"`) states.
- **Inclusive Target Sizes:** All interactive controls enforce `min-height: 44px` (WCAG 2.2 Target Size & Apple HIG).

## 2. Design Tokens (`:root`)

### Colors & Surfaces
- `--bg: #fdf0f4` (page canvas), `--card: #ffffff`, `--card-subtle: #fff9fb`, `--card-hover: #fff5f9`, `--soft: #fbe3ec`, `--bar: #3b1830`
- `--ink: #3b1830` (primary text), `--mut: #7a5468` (secondary text), `--line: #f2d3df`, `--edge: #a97b91`
- `--pri: #8a2c5e`, `--pri-hover: #742450`, `--on: #ffffff`
- **Semantic Status:** `--red: #b42318` / `--redbg: #ffe1dc` (overdue/error/danger), `--amb: #8a5100` / `--ambbg: #fff4dc` (due soon/warning), `--grn: #2f6b45` / `--grnbg: #e3f1e6` (on time/complete)

### Typography
- `--head`: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "Avenir Next", "Segoe UI", system-ui, sans-serif`
- `--body`: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif`
- `Letter` (`@font-face` Tinos Regular/Bold with `font-display: swap`) reserved exclusively for SVG/PDF letter previews.
- Scale: `--text-xs` (12px) to `--text-3xl` (26px); `.num` enforces `font-variant-numeric: tabular-nums`.

### Spacing, Radii, Elevation & Motion
- **Spacing:** `--sp-1` (4px), `--sp-2` (8px), `--sp-3` (12px), `--sp-4` (16px), `--sp-5` (20px), `--sp-6` (24px), `--sp-8` (32px), `--sp-12` (48px)
- **Radii:** `--r-sm: 8px`, `--r-md: 10px`, `--r-lg: 14px`, `--r-pill: 999px`
- **Shadows:** `--shadow-xs`, `--shadow-sm`, `--shadow-md`, `--shadow-lg`
- **Motion:** `--ease: cubic-bezier(0.22, 1, 0.36, 1)`, `--dur-fast: 140ms`, `--dur-med: 220ms`, disabled under `@media (prefers-reduced-motion: reduce)`.

## 3. Core Components
- **Buttons:** `.btn` (secondary), `.btn.pri` (primary), `.btn.quiet` (neutral), `.btn.danger` (destructive).
- **Tags:** `.tag`, `.tag.late`, `.tag.soon`, `.tag.ok`, `.tag.lock`.
- **Inline Actions (`ActionForm`):** Collapsible `<details className="act">` with primary/danger submit + `Cancel` dismissal.
- **Data Lists & Tables:** `.list`, `.item.r` / `.item.t`, `.cols` header, `.bar-track` / `.bar-fill` horizontal bars.
