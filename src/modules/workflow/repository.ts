/**
 * Workflow repository - database queries
 */

import { query } from '@/db/client';

export async function getWorkflowDefinitions(categoryCode?: string): Promise<any[]> {
  let sql = 'SELECT id, code, name, category_code FROM workflow_definitions WHERE 1=1';
  const params: any[] = [];

  if (categoryCode) {
    sql += ' AND category_code = $1';
    params.push(categoryCode);
  }

  sql += ' ORDER BY category_code, name';

  const result = await query(sql, params);
  return result.rows;
}

export async function getWorkflowSteps(workflowId: string): Promise<any[]> {
  const result = await query(
    `SELECT id, code, name, sequence_order, acting_role_codes, target_duration_days, requires_approval, is_terminal
     FROM workflow_steps
     WHERE workflow_definition_id = $1
     ORDER BY sequence_order ASC`,
    [workflowId]
  );
  return result.rows;
}

export async function getTasksByCase(caseId: string, status?: string): Promise<any[]> {
  let sql = `SELECT ta.id, ta.case_id, ta.assigned_to_user_id, ta.status, ta.due_at, ta.completed_at, ws.name as step_name
             FROM task_assignments ta
             JOIN workflow_steps ws ON ta.workflow_step_id = ws.id
             WHERE ta.case_id = $1`;
  const params: any[] = [caseId];

  if (status) {
    sql += ' AND ta.status = $2';
    params.push(status);
  }

  sql += ' ORDER BY ta.due_at ASC';

  const result = await query(sql, params);
  return result.rows;
}

export async function getTasksByUser(userId: string, status?: string): Promise<any[]> {
  let sql = `SELECT ta.id, ta.case_id, ta.status, ta.due_at, c.reference, ws.name as step_name
             FROM task_assignments ta
             JOIN cases c ON ta.case_id = c.id
             JOIN workflow_steps ws ON ta.workflow_step_id = ws.id
             WHERE ta.assigned_to_user_id = $1`;
  const params: any[] = [userId];

  if (status) {
    sql += ' AND ta.status = $2';
    params.push(status);
  }

  sql += ' ORDER BY ta.due_at ASC';

  const result = await query(sql, params);
  return result.rows;
}

export async function getWorkflowHistory(caseId: string, limit: number = 50): Promise<any[]> {
  const result = await query(
    `SELECT wh.id, wh.event_type, wh.from_step_id, wh.to_step_id, wh.actor_user_id, wh.actor_role_code, wh.timestamp,
            ws_from.name as from_step_name, ws_to.name as to_step_name
     FROM workflow_history wh
     LEFT JOIN workflow_steps ws_from ON wh.from_step_id = ws_from.id
     LEFT JOIN workflow_steps ws_to ON wh.to_step_id = ws_to.id
     WHERE wh.case_id = $1
     ORDER BY wh.timestamp DESC
     LIMIT $2`,
    [caseId, limit]
  );
  return result.rows;
}

export async function getPendingNotifications(userId: string, limit: number = 20): Promise<any[]> {
  const result = await query(
    `SELECT id, case_id, notification_type, subject, body, channel, created_at
     FROM notification_queue
     WHERE recipient_user_id = $1 AND status = 'pending'
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}
