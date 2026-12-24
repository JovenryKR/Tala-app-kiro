# TALA Frontend Master Blueprint

**Official UI Name:** TALA (per [`docs/DECISIONS.md`](./DECISIONS.md); internal package/env/DB identifiers retain `tugon` / `TUGON_` for data continuity).  
**Stack:** Next.js 16.5.3 (App Router, RSC), React 19.3.1, TypeScript, Vanilla CSS (`globals.css` + `hdmp.css`), PostgreSQL. Zero paid dependencies; zero added runtime npm packages.

## 1. Product Benchmark Matrix

| Reference Product | Adopted Pattern in TALA | Intended Users | Benefit | Limitation / Adaptation |
|---|---|---|---|---|
| **Jira Service Management** | Intake triage & duplicate detection, operational queues by step/status, server-authoritative workflow transitions, SLA timeliness (`Overdue`, `Due soon`, `On track`), separation between internal and requester-visible history | Records, Legal Ops, Supervisors, Requesters | Clear accountability, consistent triage, no hidden transitions | Adapted to government legal-administrative wording (e.g., *endorsement*, *transmittal slip*, *clearance*), not IT tickets |
| **Asana** | Focused *My Work* / `Next for you`, clear task ownership, inline expandable case context, structured notification triage (`All`, `Unread`, `Deadlines & escalations`) | All HDMP staff | Lower cognitive load for daily work | Institutional assignments remain server-authoritative; no ad-hoc personal deletion of assigned duties |
| **ClickUp** | Multiple operational views (`List` and `Board` on the same authoritative dataset), advanced multi-facet filters, `⌘K` Quick Jump palette, per-user Density (`Comfortable` / `Compact`) | Supervisors, Legal Ops, High-frequency staff | Fast navigation and workload visibility without duplicating records | Drag-and-drop intentionally omitted on workflow states so transitions never bypass approval/validation rules |
| **Apple Human Interface Guidelines** | Clarity, restraint, semantic color tokens, Light & Dark appearances, user-selectable accent colors (`Rose`, `Indigo`, `Teal`, `Slate`), 44 px minimum target sizes, reduced-motion support, contextual breadcrumbs | All users | Predictable, legible, low-fatigue interface | Preserves web-native semantics and zero-JS progressive enhancement (`<details>`) |

## 2. Information Architecture

- **Global Header (`Shell.tsx`):** Brand link (`TALA`), permission-scoped Quick Jump (`⌘K` / `Jump to page`), `As of` historical date control, User Account menu (active appointment titles, Appearance / Accent / Density preferences, Sign out).
- **Primary Navigation (`<nav aria-label="Main">`):** Role-filtered links only:
  - `Dashboard` (`/`) — routes to `ManagerHome` for positions configured with `manager_page` or service cards + `ws-bar` for other roles
  - `Intake` (`/intake`) — submitters
  - `Paper hand-offs` (`/receive`) — all operational roles except `tech_admin`
  - `Letter totals` (`/letters`) — staff
  - `Reports` (`/reports`) — staff
  - `Notifications` (`/inbox`) — all signed-in users (`All`, `Unread`, `Deadlines & escalations`)
  - `Settings` (`/settings`) — `tech_admin` only
- **Deep Context Breadcrumbs (`<nav aria-label="Breadcrumb">`):** Rendered on `/case/[id]`, `/case/[id]/letter/[doc]`, `/case/[id]/send`, and `/slip/[id]`.
- **External No-Account Flow:** `/r/[token]` (QR-code receiving & return for external offices with no case-level disclosure).

## 3. Component Inventory

| Component | Path | Responsibility |
|---|---|---|
| `Shell` | `src/components/Shell.tsx` | Global layout, role-derived workspace label, nav, breadcrumbs, user menu, toast |
| `Preferences` | `src/components/Preferences.tsx` | Client-side Light/Dark, Accent, Density segmented controls persisted in `localStorage` (`tala-prefs-v1`) |
| `CommandMenu` | `src/components/CommandMenu.tsx` | Permission-scoped `⌘K` / `Ctrl+K` quick-jump dialog, browser-local Saved Views (`tala-views-v1:${userId}` restricted to list routes only), and `?` Help & Shortcuts tab |
| `ManagerHome`, `ServiceFilter` | `src/components/ManagerHome.tsx` | Executive/Supervisor exception-first workspace (`Waiting for you`, `At risk`, `Paper outside HDMP`, `Team workload`, `Where work piles up`, `This month`) |
| `HistoryFilter` | `src/components/HistoryFilter.tsx` | Client-side history category filter (`All`, `Workflow`, `Letters`, `Paper`, `Tasks`) with item counts |
| `CaseRecord`, `Timeline` | `src/components/CaseRecord.tsx` | Unified case facts, standalone section jump strip (`Case sections`), current action, route, closure checklist, letters, files, paper hand-offs, and filtered history |
| `ActionForm` | `src/components/ActionForm.tsx` | Reusable command form with idempotency keys, file retry dedup, `danger` styling, and inline `Cancel` |
| `Composer`, `Sheets` | `src/components/Composer.tsx`, `Sheets.tsx` | Letter drafting with sticky live print-matched preview and unsaved-change protection |
| `IntakeForm`, `ReceiveForm`, `SendForm`, `ConfigForm` | `src/components/*.tsx` | Domain workflows for intake, offline-resilient receiving, transmittal dispatch, and schema-driven config |
| `Small` | `src/components/Small.tsx` | `LoginForm` (with password toggle), `Notice` (`aria-live="polite"`), `SignOut`, `PrintButton`, `AddFile`, `AsOf` |

## 4. Companion Documentation Index (No Duplicates)
- **Visual System & Tokens:** [`UI-UX-DESIGN-SYSTEM.md`](./UI-UX-DESIGN-SYSTEM.md)
- **Audit Findings:** [`FRONTEND-AUDIT.md`](./FRONTEND-AUDIT.md)
- **Role & Authority Mapping:** [`ROLE_EXPERIENCE_MATRIX.md`](./ROLE_EXPERIENCE_MATRIX.md) & [`PERMISSIONS.md`](./PERMISSIONS.md)
- **Security & Concurrency:** [`FRONTEND_SECURITY_AND_CONCURRENCY_AUDIT.md`](./FRONTEND_SECURITY_AND_CONCURRENCY_AUDIT.md)
- **Accessibility:** [`ACCESSIBILITY-AUDIT.md`](./ACCESSIBILITY-AUDIT.md)
- **UAT & Open Decisions:** [`FRONTEND_UAT_SCENARIOS.md`](./FRONTEND_UAT_SCENARIOS.md) & [`OFFICE-DECISIONS.md`](./OFFICE-DECISIONS.md)
- **Implementation, Test & Readiness:** [`FRONTEND-IMPLEMENTATION-LOG.md`](./FRONTEND-IMPLEMENTATION-LOG.md), [`FRONTEND-TEST-REPORT.md`](./FRONTEND-TEST-REPORT.md), [`BEFORE-AFTER-REPORT.md`](./BEFORE-AFTER-REPORT.md), [`FRONTEND-DECISION-LOG.md`](./FRONTEND-DECISION-LOG.md), [`FRONTEND-READINESS-REPORT.md`](./FRONTEND-READINESS-REPORT.md)
