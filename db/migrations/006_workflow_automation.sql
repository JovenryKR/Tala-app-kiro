-- M4: Workflow Automation
-- State machine, task management, escalation, and notifications

CREATE TABLE workflow_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  category_code VARCHAR(16) NOT NULL,
  description TEXT,
  initial_step_id UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE workflow_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_definition_id UUID NOT NULL REFERENCES workflow_definitions(id) ON DELETE CASCADE,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(255) NOT NULL,
  sequence_order INT NOT NULL,
  acting_role_codes VARCHAR(255), -- comma-separated: manager,legal_researcher,approver
  target_duration_days INT DEFAULT 5,
  requires_approval BOOLEAN DEFAULT FALSE,
  is_terminal BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(workflow_definition_id, sequence_order)
);

CREATE TABLE workflow_transitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_definition_id UUID NOT NULL REFERENCES workflow_definitions(id) ON DELETE CASCADE,
  from_step_id UUID NOT NULL REFERENCES workflow_steps(id) ON DELETE CASCADE,
  to_step_id UUID NOT NULL REFERENCES workflow_steps(id) ON DELETE CASCADE,
  trigger_event VARCHAR(64), -- 'submit', 'approve', 'reject', 'reassign', 'escalate', 'close'
  guard_condition TEXT, -- Optional: role check, date check, etc.
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE workflow_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL UNIQUE REFERENCES cases(id) ON DELETE CASCADE,
  workflow_definition_id UUID NOT NULL REFERENCES workflow_definitions(id),
  current_step_id UUID NOT NULL REFERENCES workflow_steps(id),
  current_actor_role_code VARCHAR(32),
  current_actor_user_id UUID REFERENCES users(id),
  status VARCHAR(32) DEFAULT 'active', -- active, paused, completed, archived
  started_at TIMESTAMP DEFAULT NOW(),
  current_step_entered_at TIMESTAMP DEFAULT NOW(),
  estimated_completion_at TIMESTAMP,
  completed_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE workflow_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_instance_id UUID NOT NULL REFERENCES workflow_instances(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  event_type VARCHAR(64), -- 'step_entered', 'transition', 'reassignment', 'escalation'
  from_step_id UUID REFERENCES workflow_steps(id),
  to_step_id UUID REFERENCES workflow_steps(id),
  actor_user_id UUID NOT NULL REFERENCES users(id),
  actor_role_code VARCHAR(32),
  notes TEXT,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE TABLE task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  workflow_step_id UUID NOT NULL REFERENCES workflow_steps(id),
  assigned_to_user_id UUID NOT NULL REFERENCES users(id),
  assigned_by_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) DEFAULT 'open', -- open, in_progress, completed, returned, overdue
  due_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  returned_at TIMESTAMP,
  escalated_at TIMESTAMP,
  escalated_to_user_id UUID REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE escalation_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES task_assignments(id) ON DELETE CASCADE,
  escalation_type VARCHAR(32), -- 'approaching_due', 'overdue', 'blocked', 'manual'
  priority INT DEFAULT 0, -- Higher = more urgent
  assigned_to_user_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(32) DEFAULT 'pending', -- pending, acknowledged, resolved, archived
  acknowledged_at TIMESTAMP,
  acknowledged_by_user_id UUID REFERENCES users(id),
  resolved_at TIMESTAMP,
  resolution_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  recipient_user_id UUID NOT NULL REFERENCES users(id),
  notification_type VARCHAR(32), -- 'task_assigned', 'escalation', 'completion', 'approval_needed'
  subject VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  channel VARCHAR(32) DEFAULT 'email', -- email, sms, in_app
  status VARCHAR(32) DEFAULT 'pending', -- pending, sent, failed, archived
  sent_at TIMESTAMP,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indices
CREATE INDEX idx_workflow_instances_case_id ON workflow_instances(case_id);
CREATE INDEX idx_workflow_instances_status ON workflow_instances(status);
CREATE INDEX idx_workflow_instances_current_step ON workflow_instances(current_step_id);
CREATE INDEX idx_workflow_history_case_id ON workflow_history(case_id);
CREATE INDEX idx_workflow_history_timestamp ON workflow_history(timestamp);
CREATE INDEX idx_task_assignments_case_id ON task_assignments(case_id);
CREATE INDEX idx_task_assignments_assigned_to ON task_assignments(assigned_to_user_id);
CREATE INDEX idx_task_assignments_status ON task_assignments(status);
CREATE INDEX idx_task_assignments_due_at ON task_assignments(due_at);
CREATE INDEX idx_escalation_queue_case_id ON escalation_queue(case_id);
CREATE INDEX idx_escalation_queue_status ON escalation_queue(status);
CREATE INDEX idx_escalation_queue_assigned_to ON escalation_queue(assigned_to_user_id);
CREATE INDEX idx_notification_queue_recipient ON notification_queue(recipient_user_id);
CREATE INDEX idx_notification_queue_status ON notification_queue(status);

-- Constraints
ALTER TABLE workflow_instances ADD CONSTRAINT check_workflow_status 
  CHECK (status IN ('active', 'paused', 'completed', 'archived'));
ALTER TABLE task_assignments ADD CONSTRAINT check_task_status 
  CHECK (status IN ('open', 'in_progress', 'completed', 'returned', 'overdue'));
ALTER TABLE escalation_queue ADD CONSTRAINT check_escalation_type 
  CHECK (escalation_type IN ('approaching_due', 'overdue', 'blocked', 'manual'));
ALTER TABLE escalation_queue ADD CONSTRAINT check_escalation_status 
  CHECK (status IN ('pending', 'acknowledged', 'resolved', 'archived'));
ALTER TABLE notification_queue ADD CONSTRAINT check_notification_status 
  CHECK (status IN ('pending', 'sent', 'failed', 'archived'));
