# Role Experience Matrix

Derived directly from [`src/server/schema.ts`](../src/server/schema.ts), [`src/server/identity.ts`](../src/server/identity.ts), and [`docs/PERMISSIONS.md`](./PERMISSIONS.md). Only offices listed in settings sign in (currently HDMP). Other offices use QR slips at `/r/[token]`.

| Institutional Role | Workspace Label | Default Home | Primary Information & Priorities | Permitted Navigation | Key Access Boundaries |
|---|---|---|---|---|---|
| `manager` | Executive Oversight | `ManagerHome` (when position `home='manager_page'`) | Decisions/signatures waiting, at-risk/overdue cases, paper outside HDMP, team workload, bottlenecks, monthly performance | Dashboard, Intake, Paper hand-offs, Letter totals, Reports, Notifications | No `/settings`; Service 6 visible only if explicitly added as a member |
| `admin_head` | Operational Supervision | `ManagerHome` (or cards per position setting) | Unassigned work, clearances/reviews, overdue items, reassignment, workload balancing | Dashboard, Intake, Paper hand-offs, Letter totals, Reports, Notifications | No `/settings`; cannot clear own writing; Service 6 members-only |
| `counsel` | Legal Operations | Service Cards + `ws-bar` | Assigned legal actions, restricted case evaluations (where member), letter review | Dashboard, Intake, Paper hand-offs, Letter totals, Reports, Notifications | No `/settings`; Service 6 members-only |
| `researcher` | Legal Operations | Service Cards + `ws-bar` | Drafting letters (`Composer`), completing route steps, responding to returns | Dashboard, Intake, Paper hand-offs, Letter totals, Reports, Notifications | Cannot assign other staff by default; cannot clear own writing |
| `records` | Records & Registry | Service Cards + `ws-bar` | Intake registration, duplicate detection, daily log reconciliation, releasing signed packages | Dashboard, Intake, Paper hand-offs, Letter totals, Reports, Notifications | Service 6 members-only; cannot clear/sign letters |
| `liaison` | Liaison & Custody | Service Cards + `ws-bar` | Official receipt of hospital requests, carrying/handing off packages, reconciliation log | Dashboard, Intake, Paper hand-offs, Notifications | Services 1–5 & 7; sealed Service 6 shows reference & destination only |
| `requester` *(future-enabled)* | Service Portal | Service Cards + `ws-bar` | Own submitted requests, clarification/draft reviews sent to office | Dashboard, Intake, Paper hand-offs, Notifications | Status-only view; never sees internal notes, escalation reasons, or other offices' cases |
| `receiver` *(future-enabled)* | Receiving Office | Service Cards + `ws-bar` | Packages addressed to their office, confirming receipt | Dashboard, Paper hand-offs, Notifications | Never confirms packages they sent or carried |
| `tech_admin` | System Administration | Service Cards + `ws-bar` | Draft/check/publish/restore settings, people & appointments, offices, background jobs, activity log | Dashboard, Notifications, Settings | No Paper hand-offs; cannot be added to Service 6 cases |

## Multi-Role Handling
When an actor holds multiple active appointments (`a.appts.length > 1`), `Shell` lists **every** active appointment title inside the account menu (`details.menu`), and `.ws-bar` displays the primary appointment with `(+N more)` so authority context is always explicit. Server-side checks evaluate effective appointments on every request.
