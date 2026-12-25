# TUGON Frontend — Detailed Operations & User Guide

**Repository:** `tugon-app` · **Updated:** 25 December 2026  
**Stack:** Express 4 + PostgreSQL 18 (`src/`, `:3000`) + Next.js 14.2.35 + React 18 + Tailwind CSS (`frontend/`, `:3001`)

---

## 1. Starting & Running TUGON

| Mode | Command (from repo root) | URL |
|---|---|---|
| **Full Stack (Recommended)** | `npm run dev` | **http://localhost:3001** (API on `:3000`; `:3000/` redirects to `:3001`) |
| **Frontend Only (Demo Mode)** | `npm run dev:site` | **http://localhost:3001** (no PostgreSQL required) |
| **Backend API Only** | `npm run dev:api` | **http://localhost:3000/health** |
| **First-Time Local DB Setup** | `./scripts/setup-local.sh` | Auto-starts Homebrew PostgreSQL 15–18, migrates & seeds |

---

## 2. Signing In

- **Live Server Auth (`/login`):** Select `HDMP Legal Services`, use any seeded user (`jane_manager`, `admin_head`, `mary_counsel`, `john_researcher`, `alice_records`, `bob_liaison`) with password **`tugon-demo-2026`**.
- **Local Demo Mode (`/login`):** Click any of the **9 persona cards** on the right (includes `carlo_techadmin`, multi-role `elena_dual`, and provisional `dr_garcia`) to evaluate all workspaces without PostgreSQL.

---

## 3. Navigation, Shortcuts & Customization

- **Routes:** `/dashboard` (role-dispatched), `/my-work`, `/cases`, `/queues`, `/cases/[id]`, `/approvals`, `/custody`, `/intake`, `/analytics`, `/admin`, `/portal`.
- **Shortcuts:** `⌘K` / `Ctrl+K` (permission-filtered Global Search), `?` (Help & Institutional Rules Glossary), `Escape` (close dialogs/drawers), `Tab`/`Shift+Tab`.
- **Preferences (User Menu → Appearance & preferences):** Light / Dark / System, 5 WCAG 2.2 AA accent presets (`TUGON Rose`, `Civic Navy`, `Forest Sage`, `Judicial Slate`, `Bronze Amber`), Comfortable / Compact density, Simplified / Advanced toggle. Semantic status colors (`Overdue`, `Due soon`, `On time`, `W6 Restricted`) stay locked.

---

## 4. Role Workspaces & Institutional Guardrails

- **Manager (`jane_manager`):** Executive Oversight — pending signatures, overdue exceptions, W1 SP Authority gate (**Ruling N1**), bottlenecks, workload, KPIs & authorized CSV/JSON export.
- **Admin Head (`admin_head`):** Operational Supervision — W4 initialing queue (**Ruling N4**), pending acknowledgments, blocked items, workload balancing.
- **Legal Counsel (`mary_counsel`):** Legal Review, W1 SP authority determination, authorized W6 member investigations.
- **Legal Researcher (`john_researcher`):** Legal Operations, Letter Composer (`A4`/`Long` preview, **T05** version superseding), blocked from self-initialing own W4 drafts (**N4**).
- **Records Officer (`alice_records`):** Intake (`/intake`) with duplicate detection, daily reconciliation (**T21**), closure evidence checks, config review.
- **Liaison Officer (`bob_liaison`):** Dispatch & Custody (`/custody`), QR transmittals, partial receipt deficiency (**T12**), and **W6 Sealed Envelope masking (Ruling 3.1)** — sees only `TR-YYYY-NNNNN`, destination, and status.
- **Tech Admin (`carlo_techadmin`):** System Administration (`/admin`) — versioned config publish/rollback (**T19**), personnel/delegations, PH 2026 holidays, system health, config export. Zero confidential case content.
- **Multi-Role (`elena_dual`):** Switch active authority (`Admin Head` ↔ `Legal Counsel`) in the TopBar switcher.
- **Authorized Requester (`dr_garcia`, Provisional):** Simplified `/portal` — own non-W6 submissions only.

---

## 5. Companion Docs
- [GETTING-STARTED.md](../../GETTING-STARTED.md) · [COMPLETION-SUMMARY.md](../../COMPLETION-SUMMARY.md)
- [FRONTEND_MASTER_BLUEPRINT.md](FRONTEND_MASTER_BLUEPRINT.md) · [FRONTEND_UAT_SCENARIOS.md](FRONTEND_UAT_SCENARIOS.md) · [OPEN_INSTITUTIONAL_DECISIONS.md](OPEN_INSTITUTIONAL_DECISIONS.md)
