# Role Experience Matrix (Phase C)

Reconciled with `docs/PERMISSIONS.md` and `docs/DECISIONS.md`.

| Role Code | Default Workspace | Primary Priorities | W6 Access | Key Authorized Actions |
|---|---|---|---|---|
| `manager` | Executive Oversight (`/dashboard`) | Pending decisions, overdue exceptions, bottlenecks, workload, KPIs | Members only (zero counts otherwise) | Approve & sign (gated by N1), return, escalate, close, export authorized scope |
| `admin_head` | Operational Supervision (`/dashboard`) | W4 initialing queue, pending acknowledgments, blocked items, workload | Members only | Initial W4 correspondence (Ruling N4), reassign, return |
| `legal_counsel` | Legal Review & Counsel (`/dashboard`) | Legal review queue, W1 SP checks, member W6 files | Members only | Clear legal review, set W1 SP authority, draft/return |
| `legal_researcher` | Legal Operations (`/dashboard`) | Assigned drafts, revision notes, Letter Composer, deadlines | Members only | Draft letters, submit for review (blocked from self-initialing W4 per N4) |
| `records` | Records & Registry (`/dashboard`) | Intake verification, duplicate detection (T21), releases, config approval | Members only | Register incoming, verify intake, close with evidence, approve config |
| `liaison` | Dispatch & Custody (`/dashboard`) | QR transmittals, handovers, receiving receipts | **Never** (Ruling 3.1: `TR-YYYY-NNNNN` + destination + status only) | Record full/partial receipt (T12) |
| `tech_admin` | System Administration (`/admin`) | Versioned workflows, personnel/roles, holidays, health, config export | **Never** (zero case content) | Draft/publish/rollback config with impact preview |
| `requester` *(provisional)* | Service Portal (`/portal`) | Submit requests, view own status updates | **Never** | Submit request, view own non-W6 submissions |

**Multi-Role Context Switching**: Accounts holding multiple roles (e.g., `elena_dual` with `admin_head` + `legal_counsel`) display an active-authority switcher in `TopBar` and sidebar context badge.
