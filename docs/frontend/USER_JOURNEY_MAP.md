# User Journey Map (Provisional Scenarios for UAT)

*Note: Validated against approved backend specs (`docs/ARCHITECTURE.md`, `docs/TESTING.md`). Live staff observation pending UAT.*

| Critical Workflow | Entry Point | Primary Actor(s) | Key Steps | Failure / Recovery Path | Completion Evidence |
|---|---|---|---|---|---|
| **W4 Correspondence (v1 → return → v2 → sign)** | `/intake` → `/cases` → `/approvals` | Records, Researcher, Admin Head, Manager | Register (`LS-YYYY-NNNN`) → Draft v1 → Submit → Admin Head returns (T05 supersedes v1) → Draft v2 → Admin Head initials (N4) → Manager signs | Drafter blocked from self-initialing; stale revision raises 409 banner | Immutable `case_history` events + versioned draft record |
| **W1 Agreement SP Authority Gate (N1)** | `/dashboard` / `/approvals` | Legal Counsel, Manager | Review MOA → SP status is `unknown` (signing disabled) → Legal sets `confirmed` or `not_applicable` → Manager signs | Premature sign button disabled with Ruling N1 explanation | `sp_authority_set` audit event before approval event |
| **W6 Restricted Matter Isolation (T09, 3.1)** | `/cases/[id]`, `⌘K`, `/custody` | Legal Counsel (member), Liaison (carrier), non-member | Member accesses record → Liaison sees only `TR-YYYY-NNNNN` + destination → Non-member gets 403/empty state | Direct URL access shows neutral denial with zero metadata leak | Automated RBAC suite (`permissions.test.ts`) |
| **Physical Custody & Partial Receipt (T11, T12)** | `/custody` | Liaison, Receiving | Open in-transit manifest → Enter page count & receiver signature → Submit | Page count `< expectedPages` flags `partial` deficiency | Updated custody trail & receiver signature log |
| **W7 Ordinance Turnover vs Enactment (7.1)** | `/cases/[id]` | Liaison, Records, Manager | Record focal turnover → Follow-through stays open → Record enactment separately | UI never conflates turnover timestamp with enactment | Separate `turnover` and `enactment` history entries |
| **Config Revision Publish & Rollback (T19)** | `/admin` | Tech Admin, Records | Inspect draft impact notes → Confirm publish modal → Active version updates | In-flight cases stay pinned; superseded version supports rollback | `configRevisions` status transition |
