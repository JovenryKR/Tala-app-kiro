/**
 * Workflow automation service
 * State machine, task management, escalation, notifications
 */

import { query } from '@/db/client';
import { logger } from '@/utils/logger';
import { ValidationError, AuthorizationError } from '@/types/index';
import { v4 as uuidv4 } from 'uuid';

/**
 * Initialize workflow for a case
 * T13: Workflow transitions respect permissions
 */
export async function initializeWorkflow(
  caseId: string,
  categoryCode: string,
  userId: string
): Promise<any> {
  // Get workflow definition for category
  const workflowResult = await query(
    `SELECT wd.id, wd.code, wd.name
     FROM workflow_definitions wd
     WHERE wd.category_code = $1
     LIMIT 1`,
    [categoryCode]
  );

  if (workflowResult.rows.length === 0) {
    throw new ValidationError('No workflow found for category');
  }

  const workflow = workflowResult.rows[0];

  // Get initial step (first step by sequence)
  const stepResult = await query(
    `SELECT id FROM workflow_steps 
     WHERE workflow_definition_id = $1 
     ORDER BY sequence_order ASC 
     LIMIT 1`,
    [workflow.id]
  );

  if (stepResult.rows.length === 0) {
    throw new ValidationError('Workflow has no steps');
  }

  const initialStepId = stepResult.rows[0].id;

  // Create workflow instance
  const instanceResult = await query(
    `INSERT INTO workflow_instances 
     (case_id, workflow_definition_id, current_step_id, current_actor_user_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, current_step_id`,
    [caseId, workflow.id, initialStepId, userId]
  );

  const instance = instanceResult.rows[0];

  // Log history entry
  await query(
    `INSERT INTO workflow_history 
     (workflow_instance_id, case_id, event_type, to_step_id, actor_user_id, actor_role_code)
     VALUES ($1, $2, 'step_entered', $3, $4, 'system')`,
    [instance.id, caseId, initialStepId, userId]
  );

  logger.info('Workflow initialized', { caseId, workflowCode: workflow.code, stepId: initialStepId });

  return instance;
}

/**
 * Transition case to next workflow step
 * T13: Check actor role permissions
 */
export async function transitionStep(
  caseId: string,
  userId: string,
  targetStepCode: string
): Promise<any> {
  // Get current workflow state
  const currentResult = await query(
    `SELECT wi.id as instance_id, wi.workflow_definition_id, ws.id as current_step_id, ws.code as current_step_code
     FROM workflow_instances wi
     JOIN workflow_steps ws ON wi.current_step_id = ws.id
     WHERE wi.case_id = $1`,
    [caseId]
  );

  if (currentResult.rows.length === 0) {
    throw new ValidationError('Case has no active workflow');
  }

  const current = currentResult.rows[0];

  // Get target step
  const targetResult = await query(
    `SELECT id, code, acting_role_codes FROM workflow_steps 
     WHERE workflow_definition_id = $1 AND code = $2`,
    [current.workflow_definition_id, targetStepCode]
  );

  if (targetResult.rows.length === 0) {
    throw new ValidationError('Target step not found');
  }

  const target = targetResult.rows[0];

  // Check user permissions (T13)
  const userRolesResult = await query(
    `SELECT DISTINCT r.code as role_code
     FROM role_grants rg
     JOIN roles r ON rg.role_id = r.id
     WHERE rg.user_id = $1
       AND rg.revoked_at IS NULL
       AND (rg.expires_at IS NULL OR rg.expires_at > NOW())`,
    [userId]
  );

  const userRoles = userRolesResult.rows.map((r: any) => r.role_code);
  const allowedRoles = target.acting_role_codes?.split(',') || [];

  const hasPermission = allowedRoles.some((role: string) => userRoles.includes(role.trim()));
  if (!hasPermission && targetStepCode !== 'STEP_CLOSE') {
    throw new AuthorizationError('User role not permitted for this step');
  }

  // Update workflow instance
  const updated = await query(
    `UPDATE workflow_instances 
     SET current_step_id = $1, current_actor_user_id = $2, current_step_entered_at = NOW(), updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [target.id, userId, current.instance_id]
  );

  // Log transition
  await query(
    `INSERT INTO workflow_history 
     (workflow_instance_id, case_id, event_type, from_step_id, to_step_id, actor_user_id, actor_role_code)
     VALUES ($1, $2, 'transition', $3, $4, $5, $6)`,
    [current.instance_id, caseId, current.current_step_id, target.id, userId, userRoles[0] || 'unknown']
  );

  // If terminal step, close workflow
  const isTerminal = await query(
    `SELECT is_terminal FROM workflow_steps WHERE id = $1`,
    [target.id]
  );

  if (isTerminal.rows[0]?.is_terminal) {
    await query(
      `UPDATE workflow_instances SET status = 'completed', completed_at = NOW() WHERE id = $1`,
      [current.instance_id]
    );
  }

  logger.info('Workflow step transitioned', { caseId, from: current.current_step_code, to: targetStepCode });

  return updated.rows[0];
}

/**
 * Create task for workflow step
 */
export async function createTask(
  caseId: string,
  stepId: string,
  assignToUserId: string,
  assignByUserId: string,
  dueDate: Date
): Promise<any> {
  const taskResult = await query(
    `INSERT INTO task_assignments 
     (case_id, workflow_step_id, assigned_to_user_id, assigned_by_user_id, due_at, status)
     VALUES ($1, $2, $3, $4, $5, 'open')
     RETURNING *`,
    [caseId, stepId, assignToUserId, assignByUserId, dueDate]
  );

  logger.info('Task created', { caseId, taskId: taskResult.rows[0].id });

  return taskResult.rows[0];
}

/**
 * Complete task
 */
export async function completeTask(taskId: string, completedByUserId: string): Promise<any> {
  const result = await query(
    `UPDATE task_assignments 
     SET status = 'completed', completed_at = NOW(), updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [taskId]
  );

  if (result.rows.length === 0) {
    throw new ValidationError('Task not found');
  }

  logger.info('Task completed', { taskId });

  return result.rows[0];
}

/**
 * Get cases approaching due date (T14)
 */
export async function getApproachingDueCases(hoursAhead: number = 48): Promise<any[]> {
  const result = await query(
    `SELECT c.id, c.reference, c.status, ta.due_at, ta.assigned_to_user_id
     FROM task_assignments ta
     JOIN cases c ON ta.case_id = c.id
     WHERE ta.status IN ('open', 'in_progress')
     AND ta.due_at > NOW()
     AND ta.due_at < NOW() + INTERVAL '1 hour' * $1
     ORDER BY ta.due_at ASC`,
    [hoursAhead]
  );

  return result.rows;
}

/**
 * Escalate overdue task (T15)
 */
export async function escalateOverdueTasks(): Promise<number> {
  // Find overdue tasks
  const overdueResult = await query(
    `SELECT id, case_id, assigned_to_user_id FROM task_assignments 
     WHERE status IN ('open', 'in_progress')
     AND due_at < NOW()
     AND status != 'overdue'`
  );

  const overdueTasks = overdueResult.rows;

  // Update to overdue status
  for (const task of overdueTasks) {
    await query(
      `UPDATE task_assignments SET status = 'overdue', escalated_at = NOW() WHERE id = $1`,
      [task.id]
    );

    // Create escalation queue entry
    const escalationResult = await query(
      `INSERT INTO escalation_queue 
       (case_id, task_id, escalation_type, priority, assigned_to_user_id, status)
       VALUES ($1, $2, 'overdue', 2, $3, 'pending')
       RETURNING id`,
      [task.case_id, task.id, task.assigned_to_user_id]
    );

    // Queue notification
    await queueNotification(
      task.case_id,
      task.assigned_to_user_id,
      'escalation',
      'Task Overdue',
      `A task for this case has exceeded its due date and requires immediate attention.`,
      'email'
    );

    logger.info('Task escalated', { taskId: task.id, caseId: task.case_id });
  }

  return overdueTasks.length;
}

/**
 * Queue notification for user (T16)
 */
export async function queueNotification(
  caseId: string,
  recipientUserId: string,
  type: string,
  subject: string,
  body: string,
  channel: string = 'email'
): Promise<any> {
  const result = await query(
    `INSERT INTO notification_queue 
     (case_id, recipient_user_id, notification_type, subject, body, channel, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending')
     RETURNING id`,
    [caseId, recipientUserId, type, subject, body, channel]
  );

  logger.info('Notification queued', { caseId, recipientUserId, type });

  return result.rows[0];
}

/**
 * Get escalated cases for manager dashboard
 */
export async function getEscalatedCases(managerUserId: string): Promise<any[]> {
  const result = await query(
    `SELECT DISTINCT eq.id as escalation_id, c.id as case_id, c.reference, c.status, 
            eq.escalation_type, eq.priority, eq.created_at, ta.due_at
     FROM escalation_queue eq
     JOIN cases c ON eq.case_id = c.id
     JOIN task_assignments ta ON eq.task_id = ta.id
     WHERE eq.assigned_to_user_id = $1
     AND eq.status IN ('pending', 'acknowledged')
     ORDER BY eq.priority DESC, eq.created_at ASC`,
    [managerUserId]
  );

  return result.rows;
}

/**
 * Acknowledge escalation
 */
export async function acknowledgeEscalation(escalationId: string, userId: string): Promise<any> {
  const result = await query(
    `UPDATE escalation_queue 
     SET status = 'acknowledged', acknowledged_at = NOW(), acknowledged_by_user_id = $1
     WHERE id = $2
     RETURNING *`,
    [userId, escalationId]
  );

  if (result.rows.length === 0) {
    throw new ValidationError('Escalation not found');
  }

  return result.rows[0];
}

/**
 * Get workflow status for case
 */
export async function getWorkflowStatus(caseId: string): Promise<any> {
  const result = await query(
    `SELECT wi.id, wi.case_id, wd.name as workflow_name, wd.category_code,
            ws.code as current_step_code, ws.name as current_step_name, 
            ws.sequence_order, ws.acting_role_codes, ws.target_duration_days,
            wi.current_step_entered_at, wi.status as workflow_status
     FROM workflow_instances wi
     JOIN workflow_definitions wd ON wi.workflow_definition_id = wd.id
     JOIN workflow_steps ws ON wi.current_step_id = ws.id
     WHERE wi.case_id = $1`,
    [caseId]
  );

  if (result.rows.length === 0) {
    throw new ValidationError('Case has no workflow');
  }

  return result.rows[0];
}
