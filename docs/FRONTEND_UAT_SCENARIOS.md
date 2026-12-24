# Frontend Role-Based UAT Scenarios & Recovery

All scenarios use **fictional demo data only** (`seed/demo-accounts.json`).

## 1. Role-Based Acceptance Scenarios

| Role (Demo Account) | Scenario | Steps | Expected Outcome |
|---|---|---|---|
| **Manager** (`manager`) | Executive oversight & reassignment | Open `/`, inspect `Waiting for you`, `At risk`, `Paper outside HDMP`, `Team workload`; click `Reassign` on a late case, then `Cancel` | Dedicated `ManagerHome` (no 1–8 cards); `Cancel` closes inline form cleanly without changing data |
| **Admin Head** (`adminhead`) | Task Tracker List & Board views | Open `/?s=tasks&who=all`, switch to `Board`, filter `Overdue`, open a case via breadcrumb | Both `List` and `Board` show identical authoritative tasks; 4 status columns render cleanly |
| **Legal Researcher** (`researcher`) | Letter drafting & sticky preview | Open a draft case → `Open the letter`, type body, verify sticky preview & `Unsaved changes` tag, try navigating away | Preview stays visible while scrolling; unsaved-change prompt prevents accidental loss |
| **Records Officer** (`records`) | Intake registration & destructive styling | Open `/intake`, review pending entry & possible duplicates, expand `Reject` and verify red `.btn.danger` styling, click `Cancel` | Duplicate check visible; destructive action visually differentiated and safely cancellable |
| **Liaison** (`liaison`) | Paper hand-offs & QR slip | Open `/receive`, open a transmittal slip `/slip/[id]`, verify breadcrumb back to case | Slip prints cleanly (chrome hidden via `@media print`); QR opens `/r/[token]` with no case leakage |
| **Tech Admin** (`sysadmin`) | Settings, Quick Jump & Access scoping | Press `⌘K` (or click `Jump`), type `Settings`, confirm navigation; confirm `researcher` does NOT see `Settings` in `⌘K` | Only permitted routes appear; config preview warns before giving up proofs |
| **All Roles** | Appearance, Accent, Density & Inbox triage | Open account menu → switch `Dark`, `Indigo`, `Compact` → reload; open `/inbox` → filter `Unread` and `Deadlines & escalations` | Preferences persist across reloads with WCAG 2.2 AA contrast; inbox filters accurately |

## 2. Open Institutional Decisions
Tracked canonically in [`docs/OFFICE-DECISIONS.md`](./OFFICE-DECISIONS.md) and [`docs/DECISIONS.md`](./DECISIONS.md):
- **D01:** W4 clearance authority, returning cleared letters to drafting, signing authority checks.
- **D02 / D04:** Deadline/hold measurement, appeal periods, time-to-closure start points, letter-total attribution.
- **D05:** QR code no-account confirmation policy, random Service 6 reference numbering, encrypted backups.
- **D06 / D07:** Production performance/recovery targets, follow-through closure rules.

## 3. Rollback Instructions
No database schema or backend contract changes were introduced by this frontend redesign. To roll back solely the frontend changes:
```bash
git checkout checkpoint-2026-12-24-before-ui-audit -- src/app/globals.css src/app/page.tsx src/app/inbox/page.tsx src/components/Shell.tsx src/components/ManagerHome.tsx src/components/ActionForm.tsx src/components/Small.tsx src/components/Composer.tsx
```
Remove `src/components/Preferences.tsx`, `src/components/CommandMenu.tsx`, and `src/app/loading.tsx`, then rebuild.
