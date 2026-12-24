# Frontend Accessibility Audit (WCAG 2.2 AA)

**Status:** Automated contract checks PASS; manual assistive-technology verification pending.

## Remediated Baseline Defects
1. **Broken Table Semantics (High)**: Removed `role="presentation"` from `CaseList.tsx` `<table>` and built `DataTableView.tsx` with semantic `<table>`, `<caption>`, `<th scope="col">`, and `aria-sort`.
2. **Color-Only Status Dots (High, WCAG 1.4.1)**: Replaced bare emoji dots (`🔴`/`🟡`/`🟢`) with `TimelinessBadge` pairing distinct SVG icon + explicit text label + bordered surface.
3. **Interactive Table Row Semantics (Medium)**: Replaced `role="button"` on `<tr>` with explicit accessible `<button>` controls inside cells.
4. **Missing Focus/Motion Support (Medium)**: Added `2px solid var(--accent-primary)` `:focus-visible` outlines, skip-to-content link, and `@media (prefers-reduced-motion: reduce)`.

## Automated Contrast Verification (`accessibility.test.tsx`)
- All 5 accent presets (`rose`, `navy`, `sage`, `slate`, `amber`) pass **≥ 4.5:1** contrast for both button ink-on-accent and accent-on-surface in **Light and Dark** modes.
- All 5 locked semantic status pairs (`overdue`, `duesoon`, `ontime`, `restricted`, `info`) pass **≥ 4.5:1** in **Light and Dark** modes.
- Primary and muted text pass **≥ 4.5:1** on surface in Light and Dark modes.

## Remaining Manual Checks (Do Not Claim Full Conformance Yet)
- Screen reader announcements (VoiceOver macOS, NVDA Windows) across modal focus traps and drawers.
- Physical mobile touch target audit at 375px and keyboard-only Kanban workflow check.
- Zoom/reflow verification at 200% and 400% browser zoom.
