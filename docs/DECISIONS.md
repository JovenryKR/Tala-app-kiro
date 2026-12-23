# TUGON Decisions Log

**Version:** 0.1 · **Date:** 21 December 2026 · **Status:** Foundation decisions

## Overview

This document records all architectural and design decisions, conflicts resolved, and open questions requiring HDMP and PICTP approval.

---

## Decisions made in M0 

### Decision: Modular monolith architecture

**Issue:** How to structure a system with tight permission and audit requirements.

**Chosen:** One codebase, one database, clear module boundaries (Identity, Cases, Workflow, Records, Logistics, Reporting, Configuration).

**Reason:** 
- Single office, tight data consistency requirements, strong need for ACID transactions.
- Each module owns its tables; no cross-module writes.
- Easier to reason about permissions and audit trails.
- Can split later if needed.

**Impact:** Development simpler initially, but requires careful API design between modules.

---

### Decision: PostgreSQL with append-only audit logs

**Issue:** How to ensure immutable history and permission trails.

**Chosen:** PostgreSQL 15 with append-only event tables (case_history, task_history, etc.). No updates to core records; only inserts.

**Reason:**
- Complex relational data (cases → steps → tasks → assignments).
- Full ACID compliance required for reference allocation and receipts.
- Native JSON support for flexible metadata.
- Immutable events preserve full history with actor and timestamp.

**Impact:** Queries for historical views must reconstruct from events, not filter current state. Slightly more complex reporting but auditable.

---

### Decision: Configuration as versioned data, not code

**Issue:** Office needs to change letter types, routes, signatories without code changes.

**Chosen:** Letter types, workflows, routes, templates, signatories stored in configuration_revisions table. All dated and versioned.

**Reason:**
- Administrator publishes configuration; cases pinned to their creation version.
- Rolling back a configuration is a one-step operation.
- In-flight cases unaffected by configuration changes.
- Proves extensibility (acceptance drill T24).

**Impact:** Configuration schema frozen; only data changes. Admin UI needed for configuration publishing (M6).

---

### Decision: Local file storage for demo

**Issue:** How to store PDFs and uploaded files.

**Chosen:** Local filesystem (`storage/files/`). Pluggable interface for S3 later.

**Reason:**
- No paid services needed for demo.
- Simple backup (copy folder).
- Tests can inspect files.
- Interface allows S3 swap later.

**Impact:** Not suitable for multi-instance deployment. Single-machine demo only.

---

### Decision: JWT authentication (bearer token)

**Issue:** How to authenticate requests.

**Chosen:** JWT (JSON Web Token) in Authorization header. Token contains user ID, office, roles.

**Reason:**
- Stateless (no session table needed for MVP).
- Standard, widely understood.
- Can be swapped for OAuth/OIDC later.

**Impact:** No real identity provider in demo (uses static JWT generation). Real authentication TBD with PICTP (D05).

---

### Decision: TypeScript strict mode everywhere

**Issue:** How to catch permission bugs early.

**Chosen:** `tsc --strict`, no `any` types allowed. Shareable types between modules.

**Reason:**
- Permission bugs at runtime are costly.
- Catching them at compile time is better.
- Consistency across backend and types.

**Impact:** Slower development initially, but more reliable. All tests must have full types.

---

## Conflicts resolved

### Conflict: Where should the Legal Researcher sit in W4?

**Sources say:**
- Plan §7.1 (Doc A, B merged): "Evaluation, drafting, initials, Manager signature, release"
- Doc A chart: Researcher does drafting; Admin Head should initial, not researcher

**Ruling (N4):** Admin Head initials W4 letters, not the researcher. This prevents the drafter from clearing their own work.

**Implementation:** W4 workflow step_id='initial' has role_code='admin_head'. Researcher does draft but cannot mark as reviewed.

---

### Conflict: W1 SP authority applicability

**Sources say:**
- Plan §7.1: "Determine SP applicability before signature" (N1)
- Chart shows blanket SP referrals for all instruments

**Ruling (N1):** Legal must explicitly record whether SP authority applies to each instrument. Unknown blocks signing.

**Implementation:** Cases require metadata.sp_authority_applies (confirmed, unknown, or N/A). Closure blocked until set.

---

### Conflict: W6 Liaison visibility

**Sources say:**
- Plan §11: Liaison sees transmittal number and destination only
- Original monitor shows Liaison can see case titles

**Ruling (3.1):** Liaison sees TR-YYYY-NNNNN and office destination only. Never:
- Case reference (LS-YYYY-NNNN)
- Subject or respondent
- Any count

**Implementation:** W6 cases filtered before any query returns to non-members. Liaison dispatch shows only transmittal_id and destination.

---

### Conflict: Turnover vs. enactment in W7

**Sources say:**
- Plan §7.1: "TUGON's work ends at turnover; a formal-action step stays open"
- Chart shows end at "approval"

**Ruling (7.1, T08):** Turnover is "focal receipt recorded". Enactment/adoption/signing are separate steps for commissioned follow-through. Turnover cannot be reported as enactment.

**Implementation:** W7 workflow has separate steps: turnover, enactment (optional). Case can close at turnover; linked task stays open only if follow-through requested.

---

## Open decisions (D01–D08)

These decisions must be made by HDMP and PICTP before pilot.

| ID | Topic | Chosen default (demo) | Required approval | Status |
|---|---|---|---|---|
| **D01** | W4 (09–11) intake source, reviewer, signer, alternate, closure rights | Manager signs; Admin Head initials; LegalResearcher drafts | HDMP and Legal | Pending |
| **D02** | Deadlines, working days, holiday calendar, escalation owners | Plan §3.5 sample durations + PH holidays 2026 | Supervisor | Pending |
| **D03** | Memo specimen, paper sizes, header layout, printed proof | Generic fictional memo, A4 and 8.5×13" Long | Records and office head | Pending |
| **D04** | Letter count definition, cancellations, import range | First save with non-empty body, exclude drafts | Product owner | Pending |
| **D05** | Account delegation, MFA, session timeout, upload limits, retention | No MFA; 2 hour session; 50 MB/file; 7 year retention | Records, privacy lead, PICTP | Pending |
| **D06** | Stack, hosting, backup, deployment, service targets | Node.js, PostgreSQL, local FS; p95 < 2s; RPO 1h, RTO 2h | PICTP | Pending |
| **D07** | W1–W7 route cards, signing authority for all types, evidence per type | Plan §9 starting values | Legal, HR, process owners | Pending |
| **D08** | W4 scope, pilot staff, success criteria, stop authority | W4 only (W1–W3, W5–W7, W6 behind flags) | HDMP manager | Pending |

---

## Demo settings (not approved)

These settings are suitable for fictional data only. Before live use, PICTP must approve production values.

| Setting | Demo value | Production TBD |
|---|---|---|
| Session timeout | 2 hours | Per D05 |
| Multi-factor auth | None | Per D05 |
| File upload limit | 50 MB/file, 500 MB/case | Per D05 |
| Data retention | 7 years | Per D05 |
| Backup schedule | Manual (not automated) | Per D06 |
| Logging | Console + file | Per D06 |
| Identity provider | Static demo JWT | Per D06 |

---

## Known risks and mitigations

| Risk | Mitigation | Test |
|---|---|---|
| False closure (receipt treated as completion) | Require all mandatory evidence on file; validate at closure | T07 |
| Restricted case disclosed to unauthorized user | Case membership check on every operation | T09 |
| Wrong signing authority | Store actual signer at dispatch time; recreate from authority matrix | Release control 3 |
| Custody lost between offices | Transmittal with QR + receipt with item verification | T11–T12 |
| Deadlines incorrect or missing | Compute from start, holidays, pauses; never let user type | T13 |
| Configuration change breaks in-flight cases | Version routes at case creation; only new cases use new config | T19 |
| Reference collision on concurrent registration | Atomic allocation with unique constraint + idempotency key | T01 |
| W6 disclosure via counts, search, or export | Filter all projections by case membership before returning | T09–T10 |

---

## Architecture decisions

### No microservices

**Chosen:** Monolith with module boundaries, not separate services.

**Reason:** Small office, single database needed for ACID transactions on receipt and reference allocation. Microservices would complicate testing and permission checks.

### Append-only audit trail

**Chosen:** Insert-only event tables; never update or delete history.

**Reason:** Legal audit requirement. Corrections recorded as new events. Historical views rebuilt from events.

### Transactional outbox (future)

**Chosen:** Events committed with data; background job publishes (not in M0–M7).

**Reason:** Ensures consistency. External systems can subscribe to events without polling.

### No executable configuration

**Chosen:** Configuration is data only: JSON, YAML, or SQL. No code generation or templating.

**Reason:** Administrative users are non-technical. Executable config would be a security risk.

---

## Questions for future sessions

- How should W1 affidavit notarization be recorded? (N1 open)
- What is SCO? What is SDO? (Glossary, D01)
- Who approves the transition from supervisor approval to real policy? (Governance)
- Should we implement configuration UI before or after W4 pilot? (Roadmap)
- How should multi-office deployments work? (Out of scope for single-office build)
