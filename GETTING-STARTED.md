# TUGON / TALA — Getting Started Guide

**Accurate step-by-step guide for running, testing, and operating `tugon-app`**  
**Updated:** 25 December 2026

> **Note on Repository Layout:** This repository (`tugon-app`) runs an **Express + PostgreSQL backend** (port `3000`, `src/`) paired with a **Next.js 14 + React 18 frontend** (port `3001`, `frontend/`). Earlier docs imported from the sibling `task-monitoring` prototype referenced port `3040` and `npm run demo`; use the verified commands below for `tugon-app`.

---

## 1. Prerequisites

- **Node.js** `>=20.0.0` (verified on Node `v26.5.0`)
- **PostgreSQL** `15`–`18` (macOS Homebrew: `brew install postgresql@18`)

---

## 2. Quick Start (5 Minutes)

### Option A — Frontend Only (Local Demo Mode, No Database Needed)
```bash
cd "/Users/hdmp/Documents/Codex/Personal Project/TUGON/tugon-app"
npm run dev:site
```
Open **http://localhost:3001** → click any of the **9 Local Demo Mode personas** on `/login`.

### Option B — Full Stack (PostgreSQL + Express API + Next.js Frontend)
```bash
# 1. First-time setup (auto-starts Homebrew PostgreSQL 15-18, creates role/DB, migrates, seeds)
./scripts/setup-local.sh

# 2. Start BOTH Backend (:3000) and Frontend (:3001) with one command
npm run dev
```

- **Frontend UI:** http://localhost:3001 *(visiting http://localhost:3000 automatically redirects to `:3001`)*
- **API Health Check:** http://localhost:3000/health *(also proxied at http://localhost:3001/api/health)*
- **Stop servers:** press `Ctrl + C`.

---

## 3. Live Server Demo Credentials (`db/seed/development.sql`)

Office: **`HDMP Legal Services`** (`HDMP_LEGAL`) · Password: **`tugon-demo-2026`**

| Username | Role | Workspace |
|---|---|---|
| `jane_manager` | `manager` | Executive Oversight |
| `admin_head` | `admin_head` | Operational Supervision (W4 initialing per Ruling N4) |
| `mary_counsel` | `legal_counsel` | Legal Review & W1/W6 Counsel |
| `john_researcher` | `legal_researcher` | Legal Operations & Letter Composer |
| `alice_records` | `records` | Records & Registry (Intake & Reconciliation) |
| `bob_liaison` | `liaison` | Dispatch & Custody (W6 Sealed Envelope per Ruling 3.1) |

*(Additional personas — `carlo_techadmin`, `elena_dual` multi-role, and provisional `dr_garcia` requester — are available in Local Demo Mode on `/login`.)*

---

## 4. Verification & Testing Commands

```bash
# Backend type-check, compile, and unit tests (4/4 tests)
npm run type-check && npm run build && npm run test:unit

# Backend PostgreSQL integration & permission tests (requires PostgreSQL running)
npm run test:integration && npm run test:permissions

# Frontend RBAC, workflow, concurrency, contrast & PWA tests (20/20 tests)
npm run test:frontend

# Frontend strict TypeScript, ESLint, and Next.js production build (16/16 pages)
cd frontend && npm run type-check && npm run lint && npm run build
```

---

## 5. Key Commands Reference

| Command | Purpose |
|---|---|
| `./scripts/setup-local.sh` | Auto-start PostgreSQL, create `tugon`/`tugon_dev`, migrate & seed |
| `npm run dev` | Start **both** Express API (`:3000`) and Next.js UI (`:3001`) |
| `npm run dev:api` | Start Express backend API only (`:3000`) |
| `npm run dev:site` | Start Next.js frontend only (`:3001`) |
| `npm run build:all` | Build both backend (`dist/`) and frontend (`.next/`) |
| `npm run db:reset` | Drop, recreate, migrate, and re-seed `tugon_dev` |

---

## 6. Troubleshooting

- **`EADDRINUSE` on port `3000` or `3001`**: Find and stop the existing process with `lsof -i :3001` then `kill <PID>`.
- **PostgreSQL not running**: Run `./scripts/setup-local.sh` (it automatically detects and starts `postgresql@18`/`@15` via Homebrew).
- **Need detailed role workflows**: See [docs/frontend/FRONTEND_USER_AND_OPERATIONS_GUIDE.md](docs/frontend/FRONTEND_USER_AND_OPERATIONS_GUIDE.md) and [docs/frontend/FRONTEND_MASTER_BLUEPRINT.md](docs/frontend/FRONTEND_MASTER_BLUEPRINT.md).
