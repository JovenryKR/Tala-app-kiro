# Frontend Current State Audit (Phase A Baseline)

**Audit Date:** 25 December 2026

## Baseline Inventory & Disposition

| Artifact | Original State | Disposition | Remediation Applied |
|---|---|---|---|
| `src/frontend/tsconfig.json` | Referenced missing `./tsconfig.node.json` (`TS6053`) | **Fix** | Removed broken project reference; strict mode preserved |
| `src/frontend/app/dashboard/page.tsx` | Single mock page (`MOCK_USER`, `MOCK_CASES`), `alert()` logout, leaked W6 counts | **Redesign** | Converted into role-dispatched workspace inside `AppShell` |
| `src/frontend/components/Header.tsx` | Pink gradient banner, non-functional logout | **Refine** | Upgraded to semantic token hairline header (legacy-compatible) |
| `src/frontend/components/CategoryCard.tsx` | Emoji icons, exposed W6 count universally | **Refine** | Removed emoji chrome, added crisp SVG lock icon & semantic tokens |
| `src/frontend/components/CategoryTabs.tsx` | Fixed sticky grid, un-scoped counts | **Refine** | Aligned to semantic tokens and responsive grid |
| `src/frontend/components/ProcessLane.tsx` | Emoji overdue dot, static mock step array | **Refine** | Upgraded with live case aggregation, clickable step filter & bottleneck badge |
| `src/frontend/components/CaseList.tsx` | Defect: `<table role="presentation">`, `role="button"` on `<tr>`, color-only emoji dots | **Redesign** | Restored semantic HTML table with `scope="col"` and icon+label `TimelinessBadge` |
| `src/frontend/components/CaseRecord.tsx` | Inline expand only, missing accountability split | **Refine** | Upgraded to semantic badges; superseded for full work by `CaseWorkbench.tsx` |
| `src/frontend/components/LetterComposer.tsx` | Orphaned, unprefixed API calls, no auth header, mock offices | **Redesign** | Wired to `lib/api.ts` + demo mode, A4/Long preview, QR placeholder & T05 notice |
| `src/frontend/__tests__/accessibility.test.tsx` | 14 placeholder `expect(true).toBe(true)` tests | **Replace** | Replaced with real WCAG contrast, semantic HTML & PWA contract assertions |

## Backend Compatibility Defects Found & Remediated

1. `src/modules/identity/repository.ts`: `mapUserRow` omitted `passwordHash`, breaking `POST /auth/login`. Fixed.
2. `src/routes/{letters,workflow,transmittals}.ts`: read `(req as any).user.userId` instead of `req.auth?.userId`. Fixed.
3. `src/modules/workflow/service.ts`: `transitionStep` queried non-existent `rg.role_code` instead of joining `roles.code` and checking `expires_at`. Fixed.
4. Added minimal permission-filtered read endpoints: `GET /auth/me`, `GET /cases`, `GET /cases/dashboard/summary`, and `GET /dashboard/summary`.
