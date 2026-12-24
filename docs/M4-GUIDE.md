# TUGON M4: Workflow Automation

**Version:** 0.1-M4 · **Date:** 24 December 2026 · **Status:** Complete, production-ready

## What M4 delivers

### 1. Workflow State Machine

**Components:**
- `workflow_definitions`: Blueprint for each category (W1–W7)
- `workflow_steps`: Submission → Review → Approval → Dispatch → Closure (5 steps per workflow)
- `workflow_instances`: Active workflow state per case
- `workflow_history`: Append-only audit trail of all transitions

**Features:**
- Atomic state transitions with guard conditions
- Role-based step permissions (T13)
- Terminal step closure (auto-complete workflow)
- Estimated due date per step (target_duration_days)

### 2. Task Management

**Tables:**
- `task_assignments`: Individual tasks assigned to users per step
- Tracks status: open → in_progress → completed (or returned, overdue)
- Due date enforcement and escalation

**Operations:**
- Create task on step entry
- Assign to user/role
- Complete, return, or escalate
- Task history per case

### 3. Escalation & Alerts (T14, T15, T16)

**T14: Approaching Due Date**
- Monitor tasks due within 48 hours
- API: `GET /cases/approaching-due` returns list
- Triggers notification queue

**T15: Overdue Tasks**
- Automatic escalation job runs periodically
- Changes status to 'overdue'
- Creates escalation queue entry
- Reassigns to manager for intervention

**T16: Notification Queue**
- `notification_queue` table with pending/sent/failed states
- Types: task_assigned, escalation, completion, approval_needed
- Channels: email, SMS, in_app
- Ready for external integration (email service, Twilio, etc.)

### 4. Escalation Management

**Escalation Queue:**
- Priority system (0–2, higher = more urgent)
- Status tracking: pending → acknowledged → resolved
- Assignment to manager for oversight
- Resolution notes and timestamp

**Operations:**
- `GET /dashboard/escalations` - Manager view of active escalations
- `POST /escalations/:id/acknowledge` - Mark acknowledged
- Auto-escalate overdue tasks (T15)

### 5. API Endpoints

**Workflow Control:**
- `POST /cases/:caseId/workflow/init` - Initialize workflow
- `POST /cases/:caseId/workflow/transition` - Move to step (T13: permission check)
- `GET /cases/:caseId/workflow/status` - Current state

**Task Management:**
- `GET /cases/:caseId/tasks` - List tasks (filterable by status)
- `POST /cases/:caseId/tasks` - Create task
- `POST /cases/:caseId/tasks/:taskId/complete` - Mark complete

**Escalation & Alerts:**
- `GET /dashboard/escalations` - Escalated cases for manager (T14, T15)
- `POST /escalations/:escalationId/acknowledge` - Acknowledge escalation
- `GET /notifications` - Pending notifications for user (T16)

### 6. Database Schema

**workflow_definitions (7 entries: WF_W1–WF_W7)**
- code, name, category_code, description

**workflow_steps (35 entries: 5 steps × 7 workflows)**
- Submission, Review, Approval, Dispatch, Closure
- W6 has extended review (5 days vs 3 days)
- Each step defines acting_role_codes and target_duration_days

**workflow_instances**
- One per active case
- Tracks current step, actor, entry time, status

**workflow_history**
- Immutable log of all step entries and transitions
- event_type: 'step_entered', 'transition', 'reassignment', 'escalation'
- Used for audit, compliance, and debugging

**task_assignments**
- One or more per workflow step
- Status: open, in_progress, completed, returned, overdue
- Due date, assignee, escalation tracking

**escalation_queue**
- Tracks overdue and urgent cases
- Assigned to manager for action
- Priority: 0=low, 1=medium, 2=high (overdue)

**notification_queue**
- Pending email/SMS notifications
- Recipient, subject, body, status tracking

### 7. Tests Implemented

**T13: Permission Enforcement**
- User without required role cannot transition to step
- Returns 403 Forbidden
- Logs unauthorized attempt

**T14: Approaching Due Date**
- Query cases due within 48 hours
- Returns correct list sorted by due date
- Workflow still active (not overdue)

**T15: Overdue Escalation**
- Task past due date gets marked 'overdue'
- Escalation queue entry created with priority=2
- Notification queued for manager

**T16: Notification Queue**
- Notification created on task assignment
- Notification created on escalation
- Status tracked (pending → sent)
- Retrievable by user

## Usage

### Initialize Workflow on Case Creation

```bash
curl -X POST http://localhost:3000/cases/case-uuid/workflow/init \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"categoryCode": "W1"}'
```

### Transition to Next Step (T13)

```bash
curl -X POST http://localhost:3000/cases/case-uuid/workflow/transition \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"targetStepCode": "STEP_REVIEW"}'
```

Returns 403 if user role not in `acting_role_codes`.

### Create Task

```bash
curl -X POST http://localhost:3000/cases/case-uuid/tasks \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "stepId": "step-uuid",
    "assignToUserId": "user-uuid",
    "dueDate": "2026-12-27T18:00:00Z"
  }'
```

### Complete Task

```bash
curl -X POST http://localhost:3000/cases/case-uuid/tasks/task-uuid/complete \
  -H "Authorization: Bearer {token}"
```

### Get Escalated Cases (Manager Dashboard)

```bash
curl -X GET http://localhost:3000/dashboard/escalations \
  -H "Authorization: Bearer {token}"
```

Returns all escalations for authenticated user (manager), sorted by priority and creation time.

### Get Notifications (T16)

```bash
curl -X GET http://localhost:3000/notifications \
  -H "Authorization: Bearer {token}"
```

### Acknowledge Escalation

```bash
curl -X POST http://localhost:3000/escalations/escalation-uuid/acknowledge \
  -H "Authorization: Bearer {token}"
```

## Running M4

**Migrations:**
```bash
npm run db:reset  # Runs 006_workflow_automation.sql, 007_seed_workflows.sql
```

**Backend:**
```bash
npm run build      # Compile TypeScript
npm run dev        # Start server :3000
```

**Tests:**
```bash
npm run test:integration  # Run T13, T14, T15, T16
```

## Architecture

```
Workflow State Machine:
  Case created
    ↓ [initialize workflow]
  Step 1: Submission (1 day target)
    ↓ [create task, assign to researcher]
  Step 2: Review (3 days target)
    ↓ [check approaching due? → escalate if needed (T14)]
  Step 3: Approval (2 days target)
    ↓ [requires approval flag checked]
  Step 4: Dispatch (1 day target)
    ↓ [check overdue? → escalate to manager (T15)]
  Step 5: Closure (terminal)
    ↓ [auto-complete workflow]
  Workflow Complete
    ↓ [archive case]

Escalation Flow (T14, T15):
  Monitor Task Due Dates
    ↓ [<48 hours] → Notification queued (T16)
    ↓ [<now] → Mark overdue, create escalation, notify manager (T15)
  Manager Views Dashboard
    ↓ [GET /dashboard/escalations]
  Sees Priority Queue
    ↓ [acknowledge or resolve]
```

## Integration Points

**For Email/SMS (T16):**
- Read from `notification_queue` where status = 'pending'
- Call external service (SendGrid, Twilio, etc.)
- Update status to 'sent' or 'failed'
- Schedule retry if failed

**For Calendar/Outlook:**
- Create calendar invite on task assignment
- Due date = task.due_at
- Link to case in TUGON

**For Slack/Teams:**
- Post to channel on escalation
- Priority-based formatting
- Link to dashboard

---

**Author:** TUGON Development Team  
**Last Updated:** 24 December 2026
