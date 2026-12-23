-- TUGON Initial Schema
-- M0 Foundation: Identity, cases, workflow, documents, logistics, configuration
-- Date: 21 December 2026

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Identity: Offices, users, roles, delegations
-- ============================================================================

CREATE TABLE offices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  region VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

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

CREATE INDEX idx_delegations_delegated_to ON delegations(delegated_to_user_id, office_id);

CREATE TABLE case_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  role_in_case VARCHAR(64),
  added_at TIMESTAMP NOT NULL DEFAULT NOW(),
  added_by_user_id UUID REFERENCES users(id),
  removed_at TIMESTAMP
);

-- ============================================================================
-- Cases and workflow
-- ============================================================================

CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference VARCHAR(32) UNIQUE NOT NULL,
  office_id UUID NOT NULL REFERENCES offices(id),
  letter_type_code VARCHAR(32) NOT NULL,
  category_code VARCHAR(2) NOT NULL,
  owner_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  workflow_version_id UUID,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMP,
  registered_at TIMESTAMP,
  assigned_at TIMESTAMP,
  due_date_target TIMESTAMP,
  due_date_original TIMESTAMP,
  closed_at TIMESTAMP,
  metadata JSONB DEFAULT '{}',
  current_step_id VARCHAR(64),
  overdue_notified_at TIMESTAMP
);

CREATE INDEX idx_cases_office_reference ON cases(office_id, reference);
CREATE INDEX idx_cases_owner ON cases(owner_user_id);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_due_date ON cases(due_date_target);
CREATE INDEX idx_cases_created_at ON cases(created_at DESC);
CREATE INDEX idx_case_memberships_case_user ON case_memberships(case_id, user_id);

CREATE TABLE case_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES users(id),
  actor_role_id UUID NOT NULL REFERENCES roles(id),
  event_data JSONB NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
  request_id VARCHAR(255),
  correlation_id VARCHAR(255)
);

CREATE INDEX idx_case_history_case_id ON case_history(case_id);
CREATE INDEX idx_case_history_timestamp ON case_history(timestamp DESC);
CREATE INDEX idx_case_history_request_id ON case_history(request_id) WHERE request_id IS NOT NULL;

CREATE TABLE workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) UNIQUE NOT NULL,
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
  position INT NOT NULL,
  role_code VARCHAR(64) NOT NULL,
  target_days_open INT,
  description VARCHAR(500),
  next_step_id VARCHAR(64),
  UNIQUE(workflow_id, step_id)
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  task_id VARCHAR(64) NOT NULL,
  step_id VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  assigned_to_user_id UUID REFERENCES users(id),
  assigned_at TIMESTAMP,
  assigned_by_user_id UUID REFERENCES users(id),
  due_at TIMESTAMP,
  completed_at TIMESTAMP,
  document_version_ids UUID[] DEFAULT '{}',
  instructions TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(case_id, step_id, task_id)
);

CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to_user_id, status);
CREATE INDEX idx_tasks_case_id ON tasks(case_id);
CREATE INDEX idx_tasks_due_at ON tasks(due_at);

CREATE TABLE task_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES users(id),
  actor_role_id UUID NOT NULL REFERENCES roles(id),
  old_assigned_to_user_id UUID REFERENCES users(id),
  new_assigned_to_user_id UUID REFERENCES users(id),
  reason VARCHAR(500),
  timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_history_task_id ON task_history(task_id);

-- ============================================================================
-- Documents and versions
-- ============================================================================

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  letter_type_code VARCHAR(32) NOT NULL,
  document_id VARCHAR(32) UNIQUE NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  first_body_at TIMESTAMP,
  cancelled_at TIMESTAMP,
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_documents_case_id ON documents(case_id);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_created_at ON documents(created_at DESC);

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
  file_path VARCHAR(500),
  UNIQUE(document_id, version_number)
);

CREATE INDEX idx_document_versions_document_id ON document_versions(document_id);

CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_version_id UUID NOT NULL UNIQUE REFERENCES document_versions(id),
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  approved_by_user_id UUID REFERENCES users(id),
  approved_at TIMESTAMP,
  rejected_reason TEXT,
  superseded_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_document_version ON approvals(document_version_id);

-- ============================================================================
-- Logistics: Dispatch and receipt
-- ============================================================================

CREATE TABLE dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transmittal_id VARCHAR(32) UNIQUE NOT NULL,
  office_id UUID NOT NULL REFERENCES offices(id),
  case_id UUID NOT NULL REFERENCES cases(id),
  document_version_ids UUID[] NOT NULL,
  destination_office_code VARCHAR(32) NOT NULL,
  carrier_user_id UUID NOT NULL REFERENCES users(id),
  carrier_name_at_dispatch VARCHAR(255) NOT NULL,
  dispatched_by_user_id UUID NOT NULL REFERENCES users(id),
  dispatched_at TIMESTAMP NOT NULL DEFAULT NOW(),
  received_by_user_id UUID REFERENCES users(id),
  received_at TIMESTAMP,
  status VARCHAR(32) NOT NULL DEFAULT 'in_transit',
  qr_code VARCHAR(255),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dispatches_case_id ON dispatches(case_id);
CREATE INDEX idx_dispatches_transmittal_id ON dispatches(transmittal_id);
CREATE INDEX idx_dispatches_status ON dispatches(status);

CREATE TABLE transmittal_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_id UUID NOT NULL REFERENCES dispatches(id) ON DELETE CASCADE,
  document_version_id UUID NOT NULL REFERENCES document_versions(id),
  item_name VARCHAR(255) NOT NULL,
  page_count INT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transmittal_items_dispatch_id ON transmittal_items(dispatch_id);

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
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_receipts_dispatch_id ON receipts(dispatch_id);
CREATE INDEX idx_receipts_received_at ON receipts(received_at DESC);

CREATE TABLE receipt_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id UUID NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
  transmittal_item_id UUID NOT NULL REFERENCES transmittal_items(id),
  status VARCHAR(32) NOT NULL DEFAULT 'received',
  pages_received INT,
  remarks TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_receipt_items_receipt_id ON receipt_items(receipt_id);

CREATE TABLE custody_trail (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  item_type VARCHAR(64) NOT NULL,
  item_id VARCHAR(255) NOT NULL,
  held_by_user_id UUID REFERENCES users(id),
  held_at_office_code VARCHAR(32),
  status VARCHAR(32) NOT NULL,
  as_of TIMESTAMP NOT NULL DEFAULT NOW(),
  event_id UUID REFERENCES case_history(id)
);

CREATE INDEX idx_custody_trail_case_id ON custody_trail(case_id);
CREATE INDEX idx_custody_trail_held_by ON custody_trail(held_by_user_id);

-- ============================================================================
-- Configuration
-- ============================================================================

CREATE TABLE letter_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  configuration_revision_id UUID NOT NULL,
  code VARCHAR(32) NOT NULL,
  category_code VARCHAR(2) NOT NULL,
  name VARCHAR(255) NOT NULL,
  route_code VARCHAR(64) NOT NULL,
  closure_evidence_required JSONB DEFAULT '{}',
  UNIQUE(configuration_revision_id, code)
);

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

CREATE TABLE calendars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  year INT NOT NULL,
  holidays JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(office_id, year)
);

CREATE TABLE configuration_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  revision_number INT NOT NULL,
  effective_at TIMESTAMP NOT NULL,
  superseded_at TIMESTAMP,
  letter_types JSONB NOT NULL,
  routes JSONB NOT NULL,
  templates JSONB NOT NULL,
  print_profiles JSONB NOT NULL,
  published_by_user_id UUID NOT NULL REFERENCES users(id),
  reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(office_id, effective_at)
);

CREATE INDEX idx_configuration_revisions_office_effective ON configuration_revisions(office_id, effective_at DESC);

-- ============================================================================
-- Production counts
-- ============================================================================

CREATE TABLE letter_counts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  office_id UUID NOT NULL REFERENCES offices(id),
  letter_type_code VARCHAR(32) NOT NULL,
  category_code VARCHAR(2) NOT NULL,
  period VARCHAR(10) NOT NULL,
  status VARCHAR(32) NOT NULL,
  count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(office_id, letter_type_code, period, status)
);
