# TALA v0.1.0 — Detailed Operations & User Guide

**Official UI Name:** TALA *(internal package, database, and environment identifiers retain `tugon` / `TUGON_` for data continuity)*  
**Stack (`HEAD`):** Next.js 16.5.3 (App Router, RSC), React 19.3.1, TypeScript, Vanilla CSS (`globals.css` + `hdmp.css`), PostgreSQL 16+, Node.js `>=22.18`  
**Demo Notice:** Local demo mode uses fictional accounts and invented cases. Never enter real records in demo mode.

---

## 1. Quick Start & Operational Commands

Run these commands from `src/frontend/` (see `src/frontend/package.json` and `scripts/demo.ts`):

| Task | Command | Notes |
|---|---|---|
| **Start TALA demo** | `npm run demo` | Seeds fictional data if needed, builds Next.js, starts server on **`http://localhost:3040`**, and starts the background reminder worker (`scripts/worker.ts`). Press `Ctrl+C` to stop. |
| **Enable phone QR access on LAN** | `TUGON_LAN=1 npm run demo` | Binds to `0.0.0.0` so phones on the same office network can scan QR slips (`/r/[token]`). |
| **Reset demo database** | `npm run db:reset-demo -- --yes` | **Destructive:** deletes everything entered and restores the starting demo dataset. |
| **Back up database & files** | `npm run backup -- <new folder>` | Writes a fresh snapshot; never overwrites an existing backup folder. Contains restricted cases and is **not encrypted by the app** — store securely. |
| **Restore into a new database** | `npm run restore -- <backup folder>` | Never overwrites the live database. Prints the command to open the restored copy. |
| **Run checks & build** | `npm run check` / `npm run typecheck` / `npm run build` | Validates types, checks, and production build. |
| **Run tests** | `npm run test:unit` · `npm run test:integration` · `npm run test:e2e` | Unit (`node --test`), integration, and end-to-end suites. |
| **Manage DB / worker directly** | `npm run db:start` · `npm run db:stop` · `npm run db:migrate` · `npm run worker` | Direct lifecycle helpers for non-demo operation. |

> **If reminders stop working:** `scripts/demo.ts` logs `Reminders have stopped working. Stop TALA with Ctrl+C and start it again.` Restart cleanly with `npm run demo`.

---

## 2. Demo Accounts (`seed/demo-accounts.json`)

Shared **local demo password**: `tugon-demo-2026` *(created by the demo seed only — never in any other mode)*.

| Username | Fictional Name | Office | Position |
|---|---|---|---|
| `manager` | Anna Foster | `hdmp_admin` | `manager` |
| `adminhead` | David Wilson | `hdmp_admin` | `admin_head` |
| `counsel` | Sarah Chen | `legal` | `legal_counsel` |
| `researcher` | Michael Torres | `legal` | `legal_researcher` |
| `assistant` | Jennifer Blake | `legal` | `legal_assistant` |
| `records` | Maria Lopez | `legal` | `records_officer` |
| `liaison` | James Mitchell | `legal` | `liaison_officer` |
| `sysadmin` | Kevin Stewart | `legal` | `tech_admin` |
| `focal` | Emily Parker | `hr_office` | `office_focal` *(future-enabled)* |
| `hospital` | Victoria Hayes | `hospital_a` | `office_focal` *(future-enabled)* |
| `receiver` | Robert Bennett | `admin_office` | `receiving_officer` *(future-enabled)* |
| `plo` | Christopher White | `plo` | `receiving_officer` *(future-enabled)* |
| `hrreceiver` | Amanda Rogers | `hr_office` | `receiving_officer` *(future-enabled)* |

> **Signatories without accounts** (recorded on letters/authority matrix only): Hon. Margaret Cooper (`governor_office`), Hon. Stephen Murray (`sp_secretariat`), Alexander Hunt (`admin_office`).  
> **External offices without accounts** (e.g., `governor_office`, `sp_secretariat`, `hospital_b`, `outside`) receive paper using QR slips at `/r/[token]`.

---

## 3. Navigation, Keyboard Shortcuts & Personalization

### Routes & Role-Filtered Navigation (`Shell.tsx`)
| Route | Label | Who Sees It | Purpose |
|---|---|---|---|
| `/` | Dashboard | All signed-in users | `ManagerHome` for positions with `home='manager_page'`, or **8 Service Cards** (7 services + Task Tracker) + `.ws-bar` for legal/operational roles |
| `/intake` | Intake | Submitters | Register incoming requests, check duplicates, attach files, daily paper-log reconciliation |
| `/receive` | Paper hand-offs | All operational roles (not `tech_admin`) | Scan QR or type reference, confirm pages/items/condition, flag deficiencies, queue offline confirmations |
| `/letters` | Letter totals | Staff | Track letter production totals and counts |
| `/reports` | Reports | Staff | Turnaround time, returns, and overdue share for a chosen period |
| `/inbox` | Notifications | All signed-in users | Filter by **All**, **Unread**, or **Deadlines & escalations** |
| `/settings` | Settings | `tech_admin` only | Non-programmer config (`draft → preview & check → publish now/later → restore revision`), positions, offices, holidays, staff |
| `/case/[id]` | Case Record | Authorized users (Service 6 members-only) | Unified case facts, section jump strip, current action, route, closure checklist, letters, files, paper trail, filtered history |
| `/case/[id]/letter/[doc]` | Letter Composer | Authorized writers/reviewers | Draft body, live print-matched preview (`A4` or `Long`), save & route for review |
| `/case/[id]/send` & `/slip/[id]` | Send Paper / Slip | Authorized senders | Select package items, destination, carrier; print QR transmittal slip |
| `/r/[token]` | External QR Flow | External offices (no account) | Scan QR slip to confirm receipt (once) or log physical return to HDMP with zero case-level disclosure |

### Shortcuts & Global Controls
- **`⌘K` / `Ctrl+K`** (`CommandMenu.tsx`): Permission-scoped Quick Jump dialog, plus browser-local **Saved Views** (`tala-views-v1:${userId}`, scoped to list routes only).
- **`?`**: Opens the **Help & Shortcuts** tab inside `CommandMenu`.
- **`As of` Date Selector**: Views the exact position at the end of a past date (**read-only** — you cannot perform actions on a past day).
- **Account Menu (`details.menu`)**:
  - Lists **every active appointment title** for multi-role users (`.ws-bar` also displays `(+N more)` so authority is explicit).
  - **Appearance**: `Light` or `Dark`.
  - **Accent Color**: `Rose`, `Indigo`, `Teal`, or `Slate` (persisted in `localStorage` under `tala-prefs-v1`).
  - **Density**: `Comfortable` or `Compact`.
  - **Sign out**.
- **Color + Word Rule**: Status colors are always paired with words — **Red** = `Overdue`, **Amber** = `Due soon` (within 2 working days), **Green** = `On time` (finished on time).
- **Clickable Numbers**: Every count/KPI number links directly to the exact underlying records it counts.

---

## 4. Role-by-Role Operating Guide

1. **Manager (`manager`, Anna Foster — Executive Oversight)**
   - Lands on `ManagerHome` showing **Waiting for you**, **At risk**, **Paper outside HDMP**, **Team workload**, **Where work piles up**, and **This month**.
   - Use top service filter buttons to focus on one service at a time; drill into any number to review supporting cases.
   - Assign/move tasks, adjust deadlines with a reason, escalate, review reports, and sign cleared letters (no `/settings`; Service 6 visible only if added as a member).

2. **Admin Head (`adminhead`, David Wilson — Operational Supervision)**
   - Lands on `ManagerHome` (or cards per position config).
   - Monitors unassigned work, clears/reviews letters written by others (never own writing), resolves overdue items, balances team workload, and reassigns tasks.

3. **Legal Counsel (`counsel`, Sarah Chen — Legal Operations)**
   - Uses 8 Service Cards + `.ws-bar`.
   - Performs legal evaluations, reviews drafts, and handles restricted Service 6 cases where explicitly added as a member.

4. **Legal Researcher & Legal Assistant (`researcher`, `assistant` — Legal Operations)**
   - Uses 8 Service Cards + `.ws-bar`.
   - Opens assigned cases from **Next for you**, Task Tracker, or service lists; drafts correspondence in `Composer`; routes letters for review (**cannot clear own writing**); responds to **Return** tasks.

5. **Records Officer (`records`, Maria Lopez — Records & Registry)**
   - Registers intakes, verifies duplicates before issuing case numbers, performs **daily paper-log reconciliation** under **Intake**, releases signed packages, and verifies mandatory **Closure checklist** evidence.

6. **Liaison Officer (`liaison`, James Mitchell — Liaison & Custody)**
   - Logs official receipts of hospital requests (hospitals without accounts do not sign in), carries and hands off physical packets, records receipts on `/receive`, and handles sealed Service 6 transmittals (**sees transmittal reference & destination only — never case reference, subject, or counts**).

7. **Technical Administrator (`sysadmin`, Kevin Stewart — System Administration)**
   - Only role with access to **`/settings`**.
   - No **Paper hand-offs** access and **cannot be added to Service 6 cases**.
   - Manages positions (title, permissions, home page, assignment rights), offices allowed to sign in, letter types, routes, signing authority, headers, print sizes, holidays, staff, and background jobs **without writing code**.

8. **Future-Enabled Office Roles (`focal`, `hospital`, `receiver`, `plo`, `hrreceiver`)**
   - **Office Focal / Requester**: Submits requests and views status-only progress (never sees internal notes, escalation reasons, or other offices' cases).
   - **Receiving Officer**: Confirms receipt of packages addressed to their office (never confirms packages they sent or carried).

9. **External Offices Without Accounts (`/r/[token]`)**
   - Scan the QR code on the printed transmittal slip with a phone, count pages, enter name and position, and confirm receipt once (HDMP is notified each time).
   - When returning paper, scan the same slip to log who carries it back; TALA keeps the paper attributed to that office until HDMP confirms return on the case.
   - If the phone cannot reach TALA, HDMP records the signed receiving copy directly on the case.

---

## 5. Core Day-to-Day Workflows

### A. Intake & Duplicate Check (`/intake`)
1. Select the service and letter type.
2. Enter originating office, subject, and arrival date/time; attach a file if available.
3. Records checks for duplicates and registers the record to issue its case number.
4. During outages, log arrivals and hand-offs on paper, then enter them under **Intake → daily check** so unmatched lines stay flagged until reconciled.

### B. Working a Case (`/case/[id]`)
- Check the **Case sections** jump strip, current step, owner, paper location, and missing requirements.
- Execute the action shown beneath the current step; if blocked, the page states what is missing.
- **Return** sends the case back with comments and opens a correction task.
- **Put on hold** pauses the deadline; **Resume** continues it.
- Use **History filter** (`All`, `Workflow`, `Letters`, `Paper`, `Tasks`) to inspect append-only audit events.

### C. Drafting, Clearing & Printing a Letter (`/case/[id]/letter/[doc]`)
1. Choose **Write** beside the letter type — heading, reference, date, recipient, subject, and signatory populate automatically.
2. Type the body only; choose **`A4`** or **`Long`**. Live preview matches printed output at **100% scale**.
3. Save and send for review. **A different authorized person must clear it.**
4. Print the cleared PDF for wet/paper signature, then record the signature in TALA.
5. **Version Rule (T05):** Editing a cleared letter creates a new version and requires fresh clearance.

### D. Sending, Receiving & Returning Paper (`/case/[id]/send`, `/slip/[id]`, `/receive`)
1. On the case, choose **Send paper**, pick items included, destination, and carrier (send one package per office if two offices need copies).
2. Print the slip with the QR code.
3. At HDMP receipt (`/receive`), scan the QR code or type the reference, verify pages/items/condition, and flag anything missing or damaged — **only accepted items transfer custody**, and a deficiency task opens automatically for discrepancies.
4. **Offline receiving:** If disconnected, confirmation queues on the device clearly marked as *not received yet* and sends when signing back in online.

### E. Closing a Case
- Open the **Closure checklist** on `/case/[id]`.
- Closure succeeds **only when every required evidence item is on file** (a delivery receipt alone is not sufficient).

### F. Changing Settings Safely (`/settings`, `tech_admin`)
1. Edit the item (letter type, route, signatory, header, print size, holiday, position, staff) and save a **draft** with a reason.
2. Review the **preview and rule check** (rule-breaking configs cannot be published; removing a step or proof requires explicit acknowledgment).
3. **Publish now** or schedule for a future date (future changes can be withdrawn before taking effect unless depended on by another setting).
4. **In-flight safety:** Open cases keep the settings they started with, and existing PDFs never change. Restore any earlier revision if rollback is needed.

---

## 6. Companion Documentation (in `HEAD`)

- [`docs/USER-GUIDE.md`](../USER-GUIDE.md) — Concise original TALA user guide
- [`docs/STAFF-TRAINING.md`](../STAFF-TRAINING.md) — Role training curriculum
- [`docs/QUICK-START-CHECKLIST.md`](../QUICK-START-CHECKLIST.md) — Pre-pilot verification checklist (`T16`, `T17`, `D01–D08`)
- [`docs/DEPLOYMENT-GUIDE.md`](../DEPLOYMENT-GUIDE.md) — Dev → Pilot → Production deployment guide
- [`docs/FRONTEND_MASTER_BLUEPRINT.md`](../FRONTEND_MASTER_BLUEPRINT.md) — Architecture, benchmarks & component inventory
- [`docs/ROLE_EXPERIENCE_MATRIX.md`](../ROLE_EXPERIENCE_MATRIX.md) — Role & authority mapping
- [`docs/OFFICE-DECISIONS.md`](../OFFICE-DECISIONS.md) — Open institutional decisions (`D01–D08`)
