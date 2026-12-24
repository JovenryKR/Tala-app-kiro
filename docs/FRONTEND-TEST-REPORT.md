# Frontend Test Report

## 1. Test Commands & Actual Results

| Suite | Command | Result | Scope & Notes |
|---|---|---|---|
| TypeScript Check | `npm run typecheck` | **Passed** (0 errors) | Full project `tsc --noEmit` after final edits |
| Unit Tests | `npm run test:unit` | **Passed (6/6)** | PDF layout, font checks, Manila timezones, working-day due dates |
| Full E2E Run | `node scripts/test-e2e.ts` | **64/65 Passed** | `flows`, `hdmp`, `screens` (24 screens × 1280px & 375px + WCAG 2.2 AA), `secrecy` (all 9 outsider roles), and `w4` (Scenarios 09–11) all passed; 1 test timed out on `?` shortcut before hydration |
| Targeted UI/UX Re-run | `node scripts/test-e2e.ts ui-ux` | **Passed (10/10)** | After waiting for hydration and using `Shift+Slash` in `tests/e2e/ui-ux.test.ts`, all 10 UI/UX tests passed (incl. Saved Views reload, `?` Help & Shortcuts AA, `Schedule` view AA, `CaseRecord` section nav + `HistoryFilter` AA) |

**Combined coverage:** **65 / 65 E2E tests green**, **6 / 6 unit tests green**, **0 TypeScript errors**, **0 WCAG 2.2 AA `axe-core` violations**.

## 2. Notes & Limitations
- Non-blocking Node deprecation warning observed during E2E execution: `pg` `Calling client.query() when the client is already executing a query` (pre-existing backend/driver behavior).
- Physical VoiceOver/NVDA walkthroughs and real-user Core Web Vitals field telemetry were not run locally.
