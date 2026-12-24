# Frontend Test Plan

## Automated Verification Suites

| Suite | Command | Scope | Latest Result |
|---|---|---|---|
| **Backend Type-Check & Build** | `npm run type-check && npm run build` | Express API & module types | PASS (0 errors) |
| **Backend Unit Tests** | `npm run test:unit` | Health, identity permissions, reference format | PASS (3/3 suites, 4/4 tests) |
| **Frontend RBAC & Rulings** | `npx jest --config src/frontend/jest.config.cjs` | T09, Ruling 3.1, Tech Admin, N4, N1, 7.1, Exports, Requester, Notifications | PASS (9/9 tests) |
| **Frontend Workflows & Concurrency** | `npx jest --config src/frontend/jest.config.cjs` | T13, T19 stale edit, T05 version superseding, store consistency | PASS (4/4 tests) |
| **Frontend Accessibility Contract** | `npx jest --config src/frontend/jest.config.cjs` | WCAG 2.2 AA contrast math (5 themes × Light/Dark + semantic status), semantic table guard, non-color badges, PWA manifest | PASS (7/7 tests) |
| **Frontend Type-Check, Lint & Build** | `cd src/frontend && npm run type-check && npm run lint && npm run build` | Strict TS, Next ESLint, production build | PASS (0 errors, 0 warnings, 15/15 pages) |

## Manual Verification Still Required Before Pilot
- VoiceOver / NVDA walkthrough on `/dashboard`, `/cases`, `/cases/[id]`, and `/approvals`.
- Real mobile (375px) & desktop (1280px+) visual review and printed A4/Long PDF proof (D03).
- Live PostgreSQL integration test execution (`npm run test:integration` requires active PostgreSQL instance).
