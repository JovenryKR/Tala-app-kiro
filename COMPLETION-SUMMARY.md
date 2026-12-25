# TUGON / TALA — Project Completion & Reconciliation Summary

**Date:** 25 December 2026  
**Repository:** `/Users/hdmp/Documents/Codex/Personal Project/TUGON/tugon-app`  
**Status:** Verified locally for stakeholder review & UAT (not deployed to production)

---

## 1. Current Verified Architecture

| Layer | Technology & Location | Port / Entry |
|---|---|---|
| **Backend API** | Node.js + Express 4 + TypeScript strict + PostgreSQL 18 (`src/`, `db/migrations/`) | `http://localhost:3000` (`npm run dev:api`) |
| **Frontend UI** | Next.js 14.2.35 (App Router) + React 18 + Tailwind CSS + Zustand (`frontend/`) | `http://localhost:3001` (`npm run dev:site`) |
| **Global Launcher** | Unified full-stack dev script (`scripts/start-all.mjs`) + Next.js `/api/*` proxy + Express `/` redirect | `npm run dev` |

> **Documentation Reconciliation Note:** Earlier files imported from the sibling `task-monitoring` prototype (`016322e`) referenced Next.js 16, port `3040`, `npm run demo`, and `src/server/*` (which were never copied into `tugon-app`). Incomplete partial-migration routes were preserved in `archive/tala-v0.1.0-partial/` without data loss, and `tugon-app` runs cleanly end-to-end on `:3000` + `:3001`.

---

## 2. Verified Test & Build Evidence (Actual Runs in `tugon-app`)

| Suite / Check | Result | Scope |
|---|---|---|
| `npm run type-check && npm run build` | **PASS** | Express API strict TypeScript compile (`0` errors) |
| `npm run test:unit` | **PASS (4/4)** | Health, identity permissions, reference format |
| `npm run test:integration` | **PASS (5/5)** | PostgreSQL 18 `T01` atomic unique references, idempotency retry, 5-digit `TR`, `T09` W6 isolation, `T10` revocation |
| `npm run test:permissions` | **PASS (2/2)** | `T09`, `T10` permission boundary checks |
| `npm run test:frontend` | **PASS (20/20)** | RBAC, W6 isolation (`T09`), Liaison sealed envelope (`3.1`), Tech Admin separation, W4 `N4`, W1 `N1`, W7 `7.1`, `T05`, `T13`, `T19`, WCAG 2.2 AA contrast, semantic HTML, PWA manifest |
| `cd frontend && npm run type-check && npm run lint && npm run build` | **PASS** | `0` TS errors, `0` ESLint warnings, `16/16` pages compiled (`87.3 kB` shared First Load JS) |

---

## 3. Key Bugs Found & Fixed During Audit

1. **Auth & Seed Login**: Fixed `mapUserRow` missing `passwordHash`, replaced dummy `$2a$10$000...` seed hashes with a valid bcrypt hash for `tugon-demo-2026`, enabled office code (`HDMP_LEGAL`) or UUID login in `POST /auth/login`, and added `GET /auth/offices` + `GET /auth/me`.
2. **Auth Middleware Mismatch**: Replaced undefined `(req as any).user.userId` with `req.auth?.userId` across `letters.ts`, `workflow.ts`, and `transmittals.ts`, and fixed `role_grants` → `roles.code` join in `workflow/service.ts`.
3. **Transmittals & Handoffs**: Fixed Express route shadowing (`GET /transmittals/search` moved before `GET /transmittals/:transmittalId`), enforced **T11 idempotent receipts** (preventing duplicate `custody_entries`), and enforced **Ruling 3.1 / T09** W6 masking in `searchTransmittals`.
4. **PostgreSQL Setup & Integration Tests**: Updated `scripts/setup-local.sh` for Homebrew PostgreSQL 15–18 and macOS `$USER`, and bound `withTransaction` to `AsyncLocalStorage` in `src/db/client.ts` so transactional integration tests isolate properly.
5. **Global Frontend Connection**: Restored role-based `/dashboard`, added Next.js `/api/*` proxy, Express `/` → `:3001` redirect, and single-command `npm run dev`.

---

## 4. Remaining Gates Before Production Pilot

1. Resolve open institutional decisions **D01–D08** ([docs/DECISIONS.md](docs/DECISIONS.md), [docs/frontend/OPEN_INSTITUTIONAL_DECISIONS.md](docs/frontend/OPEN_INSTITUTIONAL_DECISIONS.md)).
2. Complete manual **T16** (A4/Long print & QR scan) and **T17** (real phone + VoiceOver/NVDA accessibility) checks ([docs/frontend/FRONTEND_UAT_SCENARIOS.md](docs/frontend/FRONTEND_UAT_SCENARIOS.md)).
3. Replace demo JWT/password auth with PICTP-approved identity provider & MFA (**D05**).
4. Obtain explicit production deployment authorization.
