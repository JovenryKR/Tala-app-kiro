# TUGON Database Schema

**Version:** 0.1 · **Generated:** 21 December 2026 · **Target:** PostgreSQL 15

## Principles

1. **Immutable internal IDs** (UUIDs) separate from human-readable references (LS-YYYY-NNNN).
2. **Append-only history** for all operations (cases, tasks, custody, approvals).
3. **Dated events** with actor and role captured at operation time.
4. **Workflow versioning** — cases pinned to route version at creation.
5. **Configuration as data** — no code changes for letter types, routes, templates, signatories.
6. **Permission checks** at module boundaries, not in queries.

---

## Core tables

### `offices`

```sql
CREATE TABLE offices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  region VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### `users`

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  office_id UUID NOT NULL REFERENCES offices(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMP
);

CREATE INDEX idx_users_office_id ON users(office_id);
CREATE INDEX idx_users_email ON users(email);
```

### `roles`

Enum-like table for roles: Manager, AdminHead, LegalCounsel, LegalResearcher, Records, Liaison, TechnicalAdministrator.

```sql
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL
);

INSERT INTO roles (code, name) VALUES
  ('manager', 'Manager'),
  ('admin_head', 'Admin Head'),
  ('legal_counsel', 'Legal Counsel'),
  ('legal_researcher', 'Legal Researcher'),
  ('records', 'Records'),
  ('liaison', 'Liaison'),
  ('tech_admin', 'Technical Administrator');
```

### `role_grants`

User has role in office.

```sql
CREATE TABLE role_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id),
  office_id UUID NOT NULL REFERENCES offices(id),
  granted_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP,
  granted_by_user_id UUID REFERENCES users(id),
  revoked_at TIMESTAMP,
  revoked_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_role_grants_user_role_office ON role_grants(user_id, role_id, office_id);
CREATE UNIQUE INDEX idx_role_grants_active ON role_grants(user_id, role_id, office_id)
  WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW());
```

### `delegations`

Temporarily grant delegated_to_user_id the same permissions as delegated_by_user_id.

```sql
CREATE TABLE delegations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delegated_by_user_id UUID NOT NULL REFERENCES users(id),
  delegated_to_user_id UUID NOT NULL REFERENCES users(id),
  office_id UUID NOT NULL REFERENCES offices(id),
  effective_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  reason VARCHAR(500),
  revoked_at TIMESTAMP
);

CREATE INDEX idx_delegations_delegated_to ON delegations(delegated_to_user_id, office_id)
  WHERE revoked_at IS NULL AND expires_at > NOW();
```

### `case_memberships`

W6 restricted cases: only members can see the case.

```sql
CREATE TABLE case_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL,  -- REFERENCES cases(id), added below
  user_id UUID NOT NULL REFERENCES users(id),
  role_in_case VARCHAR(64),  -- e.g. "investigator", "respondent", "counsel"
  added_at TIMESTAMP NOT NULL DEFAULT NOW(),
  added_by_user_id UUID REFERENCES users(id),
  removed_at TIMESTAMP
);

CREATE INDEX idx_case_memberships_case_user ON case_memberships(case_id, user_id);
```

---

## Cases and workflow

### `cases`

```sql
CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference VARCHAR(32) UNIQUE NOT NULL,
  -- reference format: LS-YYYY-NNNN (letter-service, year, number)
  office_id UUID NOT NULL REFERENCES offices(id),
  letter_type_code VARCHAR(32) NOT NULL,
  -- references configuration.letter_types[].code (09, 10, 11, etc.)
  category_code VARCHAR(2) NOT NULL,
  -- W1–W7
  owner_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  -- open, escalated, closed, archived
  workflow_version_id UUID NOT NULL,
  -- pinned to this workflow version at creation
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMP,
  registered_at TIMESTAMP,
  assigned_at TIMESTAMP,
  due_date_target TIMESTAMP,
  -- computed from deadline policy
  due_date_original TIMESTAMP,
  -- immutable original deadline
  closed_at TIMESTAMP,
  metadata JSONB,
  -- e.g. { "subject": "...", "requestor": "...", "recipient": "..." }
  current_step_id VARCHAR(64),
  -- current step code for fast lookup
  overdue_notified_at TIMESTAMP
  -- when last overdue reminder sent
);

CREATE INDEX idx_cases_office_reference ON cases(office_id, reference);
CREATE INDEX idx_cases_owner ON cases(owner_user_id);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_due_date ON cases(due_date_target);
CREATE INDEX idx_cases_created_at ON cases(created_at DESC);
```

### `case_history`

Append-only event log.

```sql
CREATE TABLE case_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  -- submitted, registered, assigned, stepped, transitioned, closed, reopened, corrected
  actor_user_id UUID NOT NULL REFERENCES users(id),
  actor_role_id UUID NOT NULL REFERENCES roles(id),
  event_data JSONB NOT NULL,
  -- { "oldStatus": "...", "newStatus": "...", "reason": "...", ... }
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
  request_id VARCHAR(255),
  -- for idempotency
  correlation_id VARCHAR(255)
);

CREATE INDEX idx_case_history_case_id ON case_history(case_id);
CREATE INDEX idx_case_history_timestamp ON case_history(timestamp DESC);
CREATE INDEX idx_case_history_request_id ON case_history(request_id) WHERE request_id IS NOT NULL;
```

### `workflows` and `steps`

Configuration: routes versioned.

```sql
CREATE TABLE workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) UNIQUE NOT NULL,
  -- W1Agreements, W4Correspondence, etc.
  category_code VARCHAR(2) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  version INT NOT NULL DEFAULT 1,
  effective_at TIMESTAMP NOT NULL DEFAULT NOW(),
  superseded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL REFERENCES workflows(id),
  step_id VARCHAR(64) NOT NULL,
  -- evaluate, draft, review, sign, release, etc.
  position INT NOT NULL,
  role_code VARCHAR(64) NOT NULL,
  -- manager, legal_researcher, admin_head, etc.
  target_days_open INT,
  -- working days
  description VARCHAR(500),
  next_step_id VARCHAR(64),
  UNIQUE(workflow_id, step_id)
);
```

### `tasks`

One task per step instance per case. Linked to document versions if applicable.

```sql
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  task_id VARCHAR(64) NOT NULL,
  -- { caseId }-{ stepId }-{ occurrence }
  step_id VARCHAR(64) NOT NULL,
  -- references steps.step_id
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  -- open, in_progress, returned, completed, cancelled
  assigned_to_user_id UUID REFERENCES users(id),
  assigned_at TIMESTAMP,
  assigned_by_user_id UUID REFERENCES users(id),
  due_at TIMESTAMP,
  -- computed from case due_date and step deadlines
  completed_at TIMESTAMP,
  document_version_ids UUID[] DEFAULT '{}',
  -- linked document versions for this task
  instructions TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(case_id, step_id, task_id)
);

CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to_user_id, status);
CREATE INDEX idx_tasks_case_id ON tasks(case_id);
CREATE INDEX idx_tasks_due_at ON tasks(due_at);
```

### `task_history`

Append-only assignment and completion log.

```sql
CREATE TABLE task_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  -- assigned, reassigned, completed, returned, cancelled
  actor_user_id UUID NOT NULL REFERENCES users(id),
  actor_role_id UUID NOT NULL REFERENCES roles(id),
  old_assigned_to_user_id UUID REFERENCES users(id),
  new_assigned_to_user_id UUID REFERENCES users(id),
  reason VARCHAR(500),
  timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_history_task_id ON task_history(task_id);
```

---

## Documents and versions

### `documents`

Logical document (represents one outgoing letter or memo, regardless of versions).

```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  letter_type_code VARCHAR(32) NOT NULL,
  -- e.g. "09" (response letter)
  document_id VARCHAR(32) UNIQUE NOT NULL,
  -- human readable ID, e.g. LSR-2026-00001
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  -- draft, submitted_for_review, cleared, signed, released, cancelled
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  first_body_at TIMESTAMP,
  -- when first non-empty body saved (for letter count)
  cancelled_at TIMESTAMP,
  metadata JSONB
  -- e.g. { "recipient": "...", "subject": "..." }
);

CREATE INDEX idx_documents_case_id ON documents(case_id);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_created_at ON documents(created_at DESC);
```

### `document_versions`

Immutable versions. Version of a letter, each tied to one approval.

```sql
CREATE TABLE document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_number INT NOT NULL DEFAULT 1,
  body TEXT NOT NULL,
  header_template_id UUID,
  signatory_role_code VARCHAR(64),
  print_profile_id UUID,
  saved_by_user_id UUID NOT NULL REFERENCES users(id),
  saved_at TIMESTAMP NOT NULL DEFAULT NOW(),
  checksum VARCHAR(64),
  -- for integrity checks after restore
  file_path VARCHAR(500),
  -- reference to saved file
  UNIQUE(document_id, version_number)
);

CREATE INDEX idx_document_versions_document_id ON document_versions(document_id);
```

### `approvals`

Clearance record tied to exactly one version.

```sql
CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_version_id UUID NOT NULL UNIQUE REFERENCES document_versions(id),
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  -- pending, approved, rejected, superseded
  approved_by_user_id UUID REFERENCES users(id),
  approved_at TIMESTAMP,
  rejected_reason TEXT,
  superseded_at TIMESTAMP,
  -- when a newer version was saved, voiding this approval
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_document_version ON approvals(document_version_id);
```

---

## Logistics (dispatch and receipt)

### `dispatches`

One dispatch per destination with multiple items.

```sql
CREATE TABLE dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transmittal_id VARCHAR(32) UNIQUE NOT NULL,
  -- TR-YYYY-NNNNN
  office_id UUID NOT NULL REFERENCES offices(id),
  case_id UUID NOT NULL REFERENCES cases(id),
  document_version_ids UUID[] NOT NULL,
  destination_office_code VARCHAR(32) NOT NULL,
  carrier_user_id UUID NOT NULL REFERENCES users(id),
  carrier_name_at_dispatch VARCHAR(255) NOT NULL,
  -- immutable snapshot
  dispatched_by_user_id UUID NOT NULL REFERENCES users(id),
  dispatched_at TIMESTAMP NOT NULL DEFAULT NOW(),
  received_by_user_id UUID REFERENCES users(id),
  received_at TIMESTAMP,
  status VARCHAR(32) NOT NULL DEFAULT 'in_transit',
  -- in_transit, received, partial, lost
  qr_code VARCHAR(255),
  metadata JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dispatches_case_id ON dispatches(case_id);
CREATE INDEX idx_dispatches_transmittal_id ON dispatches(transmittal_id);
CREATE INDEX idx_dispatches_carrier ON dispatches(carrier_user_id);
CREATE INDEX idx_dispatches_status ON dispatches(status);
```

### `receipt_items`

What was sent in a dispatch.

```sql
CREATE TABLE transmittal_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id UUID NOT NULL REFERENCES dispatches(id) ON DELETE CASCADE,
  document_version_id UUID NOT NULL REFERENCES document_versions(id),
  item_name VARCHAR(255) NOT NULL,
  page_count INT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  -- pending, received, rejected
  rejection_reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transmittal_items_dispatch_id ON transmittal_items(dispatch_id);
```

### `receipts`

Receiver confirms items and pages.

```sql
CREATE TABLE receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id UUID NOT NULL REFERENCES dispatches(id),
  received_by_user_id UUID NOT NULL REFERENCES users(id),
  received_at TIMESTAMP NOT NULL DEFAULT NOW(),
  received_office_code VARCHAR(32) NOT NULL,
  pages_counted INT,
  pages_expected INT,
  condition VARCHAR(255),
  received_all BOOLEAN NOT NULL DEFAULT FALSE,
  qr_scan_result VARCHAR(255),
  request_id VARCHAR(255) UNIQUE,
  -- for idempotent QR rescans
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_receipts_dispatch_id ON receipts(dispatch_id);
CREATE INDEX idx_receipts_received_at ON receipts(received_at DESC);
```

### `receipt_items`

Items confirmed in receipt.

```sql
CREATE TABLE receipt_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id UUID NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
  transmittal_item_id UUID NOT NULL REFERENCES transmittal_items(id),
  status VARCHAR(32) NOT NULL DEFAULT 'received',
  -- received, deficient
  pages_received INT,
  remarks TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_receipt_items_receipt_id ON receipt_items(receipt_id);
```

### `custody_trail`

Historical record of who last held each item.

```sql
CREATE TABLE custody_trail (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  item_type VARCHAR(64) NOT NULL,
  -- document, transmittal, file
  item_id VARCHAR(255) NOT NULL,
  held_by_user_id UUID REFERENCES users(id),
  held_at_office_code VARCHAR(32),
  status VARCHAR(32) NOT NULL,
  -- held, in_transit, received, escalated
  as_of TIMESTAMP NOT NULL DEFAULT NOW(),
  event_id UUID REFERENCES case_history(id)
);

CREATE INDEX idx_custody_trail_case_id ON custody_trail(case_id);
CREATE INDEX idx_custody_trail_held_by ON custody_trail(held_by_user_id);
```

---

## Configuration

### `letter_types`

Configured catalogue of letter types.

```sql
CREATE TABLE letter_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  configuration_revision_id UUID NOT NULL,
  -- references configuration_revisions
  code VARCHAR(32) NOT NULL,
  -- 01, 02, ..., 19
  category_code VARCHAR(2) NOT NULL,
  -- W1–W7
  name VARCHAR(255) NOT NULL,
  route_code VARCHAR(64) NOT NULL,
  -- references workflows.code
  closure_evidence_required JSONB,
  -- { "signatureId": true, "deliveryReceiptId": true, ... }
  UNIQUE(configuration_revision_id, code)
);
```

### `role_appointments`

Dated appointment of people to roles (e.g., who is the Manager on a given date).

```sql
CREATE TABLE role_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  role_code VARCHAR(64) NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  effective_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_role_appointments_office_role_date ON role_appointments(office_id, role_code, effective_at DESC);
```

### `calendars`

Holiday calendar for deadline calculations.

```sql
CREATE TABLE calendars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  year INT NOT NULL,
  holidays JSONB,
  -- { "2026-12-25": "Christmas", "2026-01-01": "New Year", ... }
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(office_id, year)
);
```

### `configuration_revisions`

Versioned snapshots of active configuration.

```sql
CREATE TABLE configuration_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  revision_number INT NOT NULL,
  effective_at TIMESTAMP NOT NULL,
  superseded_at TIMESTAMP,
  letter_types JSONB NOT NULL,
  -- array of letter type definitions
  routes JSONB NOT NULL,
  -- workflows and steps
  templates JSONB NOT NULL,
  print_profiles JSONB NOT NULL,
  published_by_user_id UUID NOT NULL REFERENCES users(id),
  reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(office_id, effective_at)
);

CREATE INDEX idx_configuration_revisions_office_effective ON configuration_revisions(office_id, effective_at DESC);
```

---

## Production counts

### `letter_counts`

Materialized count of letters by period, type, status.

```sql
CREATE TABLE letter_counts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  letter_type_code VARCHAR(32) NOT NULL,
  category_code VARCHAR(2) NOT NULL,
  period VARCHAR(10) NOT NULL,
  -- YYYY-MM (month), YYYY (year), all_years
  status VARCHAR(32) NOT NULL,
  -- created, signed, released
  count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(office_id, letter_type_code, period, status)
);
```

---

## Indices summary

Performance indices for common queries:

```sql
-- Dashboards
CREATE INDEX idx_cases_office_status_created ON cases(office_id, status, created_at DESC);
CREATE INDEX idx_tasks_office_status_assigned ON tasks(assigned_to_user_id, status);
CREATE INDEX idx_documents_office_status_created ON documents(case_id, status, created_at DESC);

-- Deadlines and overdue
CREATE INDEX idx_cases_due_date_status ON cases(due_date_target, status) WHERE status = 'open';
CREATE INDEX idx_tasks_due_at_status ON tasks(due_at, status) WHERE status IN ('open', 'in_progress');

-- Custody and dispatch
CREATE INDEX idx_custody_trail_case_as_of ON custody_trail(case_id, as_of DESC);
CREATE INDEX idx_dispatches_case_status ON dispatches(case_id, status);

-- Restricted cases (W6)
CREATE INDEX idx_case_memberships_user_active ON case_memberships(user_id) WHERE removed_at IS NULL;
```

---

## Migrations

Migrations will be numbered and timestamped:

```
db/migrations/
  001_initial_schema.sql
  002_add_case_memberships.sql
  003_add_indices.sql
  ...
```

Each migration is idempotent and reversible.

---

## Seed data

Development seed (`db/seed.sql`) includes:

- 2 offices (HDMP Legal, HDMP Admin)
- 7 fictional staff members (one per role)
- 3 workflow configurations (W4Correspondence, W1Agreements, W2HospitalRequests)
- 1 calendar year (2026, with PH holidays)
- 5 sample cases in various states
- 10 sample tasks
- 3 sample dispatches with receipts
- 1 sample letter with 3 versions, only v2 cleared

Loaded on `npm run db:seed`.
