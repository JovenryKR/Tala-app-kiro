# TUGON Architecture

**Date:** 21 December 2026 · **Version:** 0.1 · **Status:** Foundation for M0

## Overview

TUGON is a legal services document monitoring system for HDMP's Legal Services office. It answers five questions for any matter: who has it, what is due, where the paper is, what blocks it, and what proves completion.

**Technology stack:**
- **Frontend:** Next.js 15 with TypeScript, React 19 (SPA mode)
- **Backend:** Node.js with TypeScript, Express.js
- **Database:** PostgreSQL 15
- **File storage:** Local filesystem (pluggable interface)
- **PDF rendering:** pdfkit
- **Testing:** Jest, Supertest, Vitest

**Architecture pattern:** Modular monolith with clear separation:
- Identity module (authentication, roles, delegations)
- Cases module (case record, versions, decisions)
- Workflow module (transitions, tasks, deadlines)
- Records module (versions, approvals, clearance)
- Logistics module (custody, dispatch, receipts)
- Reporting module (read-only projections)
- Configuration module (dated definitions)

No module writes another's core tables. Coordination happens via events (transactional outbox pattern for future work).

## Key design decisions

### 1. Monolith, not microservices

Rationale: Small team, single office, tight data consistency requirements. Easier to reason about permissions and audit trails. Can split later if needed.

### 2. Modular within monolith

Rationale: Clear contracts between modules, testable independently. Each module owns its tables and API.

### 3. PostgreSQL, not NoSQL

Rationale: Complex relational data (cases → steps → tasks → assignments). Atomic transactions needed for reference allocation and dispatch receipts. Full ACID compliance required for audit integrity.

### 4. TypeScript everywhere

Rationale: Catch permission bugs at compile time, shareable types between client and server, consistency.

### 5. Configuration as code, not UI-only

Rationale: Administrators draft in YAML or JSON, version control changes, preview on sample data before publishing. Routes, deadlines, letter types, signatories all configurable without code changes.

### 6. Immutable file storage with versioning

Rationale: Reprints must reuse saved PDFs, not regenerate. Version history tied to clearance. Backups must restore exact originals.

### 7. Event sourcing for audit trail

Rationale: Append-only history with actor and role at event time. Corrections recorded as new events. Historical queries rebuilt from events, not by filtering current state.

---

## Modules and boundaries

### Identity (`modules/identity`)

**Owns:** Users, roles, delegations, office memberships, case memberships (W6 restricted access).

**API:**
- Create user (admin)
- Grant role to user in office
- Delegate role with expiry
- Add user to restricted case
- Revoke access

**Constraints:**
- Server checks every request for active role in office, case membership for restricted cases.
- Delegation expiry is checked at operation time, not pre-expired.
- W6 restricted access checked before any case metadata is returned.

### Cases (`modules/cases`)

**Owns:** Case records, metadata (reference, type, owner, due date), status (open/closed/escalated), step assignments.

**API:**
- Create case (linked to intake submission)
- Retrieve case with permission check
- Update metadata (owner, due date recomputation)
- Get cases for dashboard (permission-filtered)
- Close case with evidence check

**Constraints:**
- Case pinned to workflow version at creation.
- Status computed from task states and closure evidence.
- W6 cases hidden from non-members in all queries.

### Workflow (`modules/workflow`)

**Owns:** Workflow definitions (steps, transitions, deadlines), task instances, task assignments, task history.

**API:**
- Transition case to next step (validate role, prerequisites, revision)
- Assign task to user
- Reassign task (creates history event)
- Mark task complete
- Get tasks for user, with permission filtering

**Constraints:**
- One active assignment per task at a time.
- Transition creates next task only once (idempotent with request ID).
- Deadline computed from start time, holidays, pauses.

### Records (`modules/records`)

**Owns:** Document versions, clearances, approvals, production counts, letter totals.

**API:**
- Save version (create or fail on conflict)
- Get version with permission check
- Record clearance (tied to version ID)
- Retrieve prior versions for history
- Count letters (created, signed, released)

**Constraints:**
- Version immutable once saved.
- Clearance bound to one version; changed body/header/signatory creates new version.
- Letter count increments only on first save with non-empty body.

### Logistics (`modules/logistics`)

**Owns:** Dispatches, transmittals, receipt items, custody history.

**API:**
- Dispatch (create transmittal, check authority, generate QR)
- Receive (validate destination and carrier, record accepted/rejected items, create deficiency tasks)
- Get custody trail for case
- Get dispatches for case

**Constraints:**
- Dispatch requires cleared version references.
- Receipt commits custody change and deficiency tasks atomically.
- QR scanning is stateless; duplicate scan returns existing receipt.

### Reporting (`modules/reporting`)

**Owns:** Read-only projections for dashboard, task tracker, letter totals, indicators.

**API:**
- Get dashboard data (cases by step, by indicator, counts)
- Get tasks for user (all, assigned-to-me, unassigned, supervisor-managed)
- Get letter totals (by period, type, status)
- Drill-down from number to detail list

**Constraints:**
- All queries permission-filtered server-side.
- Never returns restricted case data to non-members.
- Counts derived from events, not materialized.

### Configuration (`modules/configuration`)

**Owns:** Letter types, workflows, routes, templates, print profiles, role appointments, signatory matrix, holiday calendar.

**API:**
- Publish configuration (validate, effective date, prior version)
- Preview configuration effect on sample data
- Rollback to prior version
- Get active configuration as of date

**Constraints:**
- Never executable code in configuration.
- Configuration changes never alter in-flight cases.
- Routes versioned; cases stay on creation version.

---

## Database schema boundaries

Each module owns its tables. No foreign key to another module; instead, operational keys (reference, task ID, dispatch ID).

```
Identity:
  offices, users, role_grants, delegations, case_memberships

Cases:
  cases, case_history (append-only)

Workflow:
  workflows, steps, tasks, task_assignments, task_history

Records:
  documents, document_versions, approvals, production_counts, letter_totals

Logistics:
  dispatches, transmittal_items, receipts, receipt_items, custody_trail

Reporting:
  (materialized views, not tables; built from events)

Configuration:
  letter_types, routes, templates, print_profiles, role_appointments, calendars, configuration_revisions
```

---

## API operation contract (pseudo-spec)

Every operation follows this pattern:

```
POST /api/[module]/[resource]
Authorization: Bearer {token}
Content-Type: application/json
X-Request-ID: {retry-scoped ID}

Body:
  {
    "operationId": "...",
    "expectedRevision": {version},  // for edits
    "...": "..."
  }

Response 200/201:
  {
    "resourceId": "...",
    "version": N,
    "createdAt": "...",
    "...": "..."
  }

Response 409:
  {
    "code": "STALE_EDIT",
    "message": "...",
    "currentVersion": N
  }

Response 403:
  {
    "code": "FORBIDDEN",
    "message": "..."
  }

Response 422:
  {
    "code": "VALIDATION_ERROR",
    "fields": {
      "fieldName": "error message"
    }
  }
```

Retry-safe with `X-Request-ID` and idempotency key stored per actor, operation, office.

---

## Testing strategy

**Unit tests:** Module logic without database (mocked queries).

**Integration tests:** Modules with PostgreSQL container, transactional rollback between tests.

**Permission tests:** Each module has a permission test file verifying that unauthorized operations are denied.

**End-to-end tests:** Critical paths (W4 scenario from intake to closure with three versions) with full stack.

**Accessibility tests:** Dashboard at 375 and 1280px, keyboard navigation, screen reader compatibility.

---

## Configuration and extensibility

### Letter types

Stored in `configuration_revisions.letter_types[]`:

```yaml
letterTypes:
  - code: "09"
    category: "W4"
    name: "Response letter"
    closureEvidence:
      - signatureId
      - deliveryReceiptId
      - replyOrDispositionId
```

Adding a 20th type requires only configuration, no schema change.

### Routes

Stored in `configuration_revisions.routes[]`:

```yaml
routes:
  W4Correspondence:
    steps:
      - stepId: "evaluate"
        role: "LegalResearcher"
        targetDaysOpen: 2
      - stepId: "draft"
        role: "LegalResearcher"
        targetDaysOpen: 3
      # ... more steps
```

Changing deadlines, adding steps, changing roles: all configuration.

### Signatories

Stored in `role_appointments` with effective dates:

```yaml
roles:
  - office: "HDMP"
    roleId: "Manager"
    holderName: "Jane Doe"
    effectiveDate: "2026-12-01"
    endDate: null
```

When an office head changes, a new appointment takes effect. Old PDFs stay identical (they captured the signer's name at render time).

---

## Security model

### Authentication

Bearer token (JWT or session-based, to be chosen with PICTP).

### Authorization

Three checks per request:
1. **Identity:** Is the token valid?
2. **Role:** Does this user have the role required?
3. **Data:** Can this role see this data?

Always checked on the server. Frontend hiding is not security.

### Sensitive operations

- **Case closure:** Requires all mandatory evidence on file, role authorized, revision matches.
- **Dispatch:** Requires cleared versions, role authorized, destination validated.
- **Receipt:** Requires destination and carrier check before accepting items.
- **Configuration publish:** Requires PICTP or Records role.

### Audit trail

Every operation logged with:
- Actor (user ID)
- Role (at time of operation)
- Operation (what changed)
- Timestamp
- Request ID (for deduplication)

Corrections recorded as new events, never edited or deleted.

---

## Deployment and operations

**Environments:** Development (local), Staging (isolated), Production (separated by PICTP).

**Database:**
- Development: Local PostgreSQL (Docker container)
- Staging/Production: AWS RDS Aurora Serverless v2 or managed PostgreSQL

**File storage:**
- Development: Local `./storage/files`
- Staging/Production: AWS S3 behind a local interface

**Logging:**
- Development: Console
- Staging/Production: Structured JSON to CloudWatch / ELK stack

**Monitoring:**
- Request count, latency by endpoint
- Error rate by code
- Background job queue age
- Database connection pool health

---

## Known risks and mitigations

| Risk | Mitigation | Owner |
|---|---|---|
| False closure | Require all mandatory evidence on file; validate at closure time. Release control 3 | Legal |
| Restricted case disclosed | Check case membership on every operation; never return metadata for non-members. Release control 1 | PICTP |
| Wrong authority | Store actual signer at dispatch time; recreate from approval + authority matrix + dated appointments. Release control 3 | Legal |
| Custody lost | Every hand-off creates transmittal with QR; receipt commits custody and items atomically. Release control 2 | Liaison |
| Deadlines incorrect | Compute from start, holidays, pauses; store original and adjustments. Never let user type. Release control 5 | Supervisor |
| Configuration breaks active cases | Version routes at case creation; only new cases use new config. Never auto-apply changes. Roll back by publishing prior version | PICTP |

---

## Next steps (M1 through M7)

- **M0:** This document, database schema, seed data, test infrastructure ✓
- **M1:** Authentication, roles, case membership, references, audit history
- **M2:** Dashboard UI shell, cards, record view
- **M3:** Letter composer, versions, clearance, PDF printing
- **M4:** W4 workflow end-to-end, task tracker, custody
- **M5:** W1, W2, W3, W5, W7 behind feature flags; then W6
- **M6:** Configuration screens, indicators, reports
- **M7:** Backup/restore, full regression, release candidate
