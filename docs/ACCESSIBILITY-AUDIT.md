# Accessibility Audit (WCAG 2.2 Level AA)

## 1. Automated Verification
- **Tool:** `@axe-core/playwright` with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`.
- **Coverage:** 24 screens at both `1280px` and `375px` (`tests/e2e/screens.test.ts`) + `/login` with password toggle (`tests/e2e/ui-ux.test.ts`).
- **Result:** **0 violations** across all tested screens and viewports.

## 2. Manual & Structural Checks
- **Keyboard Navigation:** Verified `Tab` from `Skip to content` to service cards, `Enter` to open service register, and keyboard expansion/collapse of multiple case rows (`screens.test.ts`).
- **Focus Visibility:** `:focus-visible` enforces `3px solid var(--pri)` with `2px` offset across buttons, links, inputs, and file labels.
- **Target Sizes:** Interactive controls maintain `min-height: 44px` (exceeding WCAG 2.2 2.5.8 24×24px minimum).
- **Reflow (WCAG 1.4.10):** Verified zero horizontal scroll (`scrollWidth <= innerWidth`) across `320px`, `768px`, `1024px`, and `1440px` on `/`, `/?s=W4`, `/case/[id]`, and `/reports`.
- **Motion (WCAG 2.3.3):** `@media (prefers-reduced-motion: reduce)` disables all transitions and keyframe animations.
- **Live Regions:** `Notice` toast uses `role="status"` and `aria-live="polite"`; form errors use `role="alert"`.

## 3. Limitations & Remaining Items
- Full screen-reader voiceover traversal (NVDA/VoiceOver) was not executed in this automated environment; semantic landmarks, `aria-current`, `aria-expanded`, and `aria-pressed` were verified in DOM and `axe-core`.
