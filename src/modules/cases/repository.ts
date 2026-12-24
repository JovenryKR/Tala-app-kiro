import { query, getClient } from '@/db/client';
import { CaseRecord, CaseHistoryEvent, CaseMembership } from '@/types/index';
import { logger } from '@/utils/logger';

/**
 * Create a new case with initial history event
 */
export async function createCase(
  reference: string,
  officeId: string,
  letterTypeCode: string,
  categoryCode: string,
  ownerUserId: string,
  workflowVersionId: string | null,
  actorUserId: string,
  actorRoleId: string
): Promise<CaseRecord> {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // Create case
    const caseResult = await client.query(
      `INSERT INTO cases
       (reference, office_id, letter_type_code, category_code, owner_user_id, workflow_version_id, submitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [reference, officeId, letterTypeCode, categoryCode, ownerUserId, workflowVersionId]
    );

    const caseRecord = mapCaseRow(caseResult.rows[0]);

    // Create initial history event
    await client.query(
      `INSERT INTO case_history
       (case_id, event_type, actor_user_id, actor_role_id, event_data, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [caseRecord.id, 'submitted', actorUserId, actorRoleId, JSON.stringify({ reference })]
    );

    await client.query('COMMIT');
    logger.info('Case created', { reference, categoryCode, ownerUserId });

    return caseRecord;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Failed to create case', { error });
    throw error;
  } finally {
    client.release();
  }
}

/**
 * List cases filtered strictly by office scope and W6 membership
 * Ruling 3.1: Liaison never sees W6 cases or counts
 * Tech Admin never sees confidential case content
 */
export async function listVisibleCases(
  officeId: string,
  userId: string,
  roles: string[],
  filters?: { categoryCode?: string; status?: string; search?: string }
): Promise<CaseRecord[]> {
  const isLiaisonOnly =
    roles.length > 0 && roles.every((role) => role === 'liaison');
  const isTechAdminOnly =
    roles.length > 0 && roles.every((role) => role === 'tech_admin');

  if (isTechAdminOnly) {
    return [];
  }

  const conditions: string[] = ['c.office_id = $1'];
  const params: unknown[] = [officeId];
  let paramIdx = 2;

  if (isLiaisonOnly) {
    conditions.push(`c.category_code <> 'W6'`);
  } else {
    conditions.push(
      `(c.category_code <> 'W6' OR EXISTS (
        SELECT 1 FROM case_memberships cm
        WHERE cm.case_id = c.id AND cm.user_id = $${paramIdx} AND cm.removed_at IS NULL
      ))`
    );
    params.push(userId);
    paramIdx += 1;
  }

  if (filters?.categoryCode) {
    conditions.push(`c.category_code = $${paramIdx}`);
    params.push(filters.categoryCode);
    paramIdx += 1;
  }

  if (filters?.status) {
    conditions.push(`c.status = $${paramIdx}`);
    params.push(filters.status);
    paramIdx += 1;
  }

  if (filters?.search) {
    conditions.push(
      `(c.reference ILIKE $${paramIdx} OR COALESCE(c.metadata->>'subject', '') ILIKE $${paramIdx})`
    );
    params.push(`%${filters.search}%`);
    paramIdx += 1;
  }

  const result = await query(
    `SELECT c.* FROM cases c
     WHERE ${conditions.join(' AND ')}
     ORDER BY c.created_at DESC`,
    params
  );

  return result.rows.map((row) => mapCaseRow(row));
}

/**
 * Permission-filtered dashboard category summary
 */
export async function getVisibleDashboardSummary(
  officeId: string,
  userId: string,
  roles: string[]
): Promise<Array<{ categoryCode: string; openCount: number; overdueCount: number; totalCount: number }>> {
  const cases = await listVisibleCases(officeId, userId, roles);
  const now = new Date();
  const buckets = new Map<string, { openCount: number; overdueCount: number; totalCount: number }>();

  for (const item of cases) {
    const current = buckets.get(item.categoryCode) || {
      openCount: 0,
      overdueCount: 0,
      totalCount: 0,
    };
    current.totalCount += 1;
    if (item.status === 'open' || item.status === 'escalated') {
      current.openCount += 1;
      if (item.dueDateTarget && item.dueDateTarget < now) {
        current.overdueCount += 1;
      }
    }
    buckets.set(item.categoryCode, current);
  }

  return Array.from(buckets.entries()).map(([categoryCode, counts]) => ({
    categoryCode,
    ...counts,
  }));
}

/**
 * Get case by ID
 */
export async function getCaseById(caseId: string): Promise<CaseRecord | null> {
  const result = await query('SELECT * FROM cases WHERE id = $1', [caseId]);
  if (result.rows.length === 0) return null;
  return mapCaseRow(result.rows[0]);
}

/**
 * Get case by reference
 */
export async function getCaseByReference(reference: string): Promise<CaseRecord | null> {
  const result = await query('SELECT * FROM cases WHERE reference = $1', [reference]);
  if (result.rows.length === 0) return null;
  return mapCaseRow(result.rows[0]);
}

/**
 * Record a case history event
 */
export async function recordCaseEvent(
  caseId: string,
  eventType: string,
  actorUserId: string,
  actorRoleId: string,
  eventData: Record<string, unknown>,
  requestId?: string
): Promise<CaseHistoryEvent> {
  const result = await query(
    `INSERT INTO case_history
     (case_id, event_type, actor_user_id, actor_role_id, event_data, timestamp, request_id)
     VALUES ($1, $2, $3, $4, $5, NOW(), $6)
     RETURNING *`,
    [caseId, eventType, actorUserId, actorRoleId, JSON.stringify(eventData), requestId || null]
  );

  logger.info('Case event recorded', { caseId, eventType, actorUserId });
  return mapHistoryRow(result.rows[0]);
}

/**
 * Get case history
 */
export async function getCaseHistory(caseId: string): Promise<CaseHistoryEvent[]> {
  const result = await query(
    'SELECT * FROM case_history WHERE case_id = $1 ORDER BY timestamp ASC',
    [caseId]
  );
  return result.rows.map((row) => mapHistoryRow(row));
}

/**
 * Add user to W6 restricted case
 */
export async function addCaseMembership(
  caseId: string,
  userId: string,
  roleInCase: string | null,
  addedByUserId: string
): Promise<CaseMembership> {
  const result = await query(
    `INSERT INTO case_memberships
     (case_id, user_id, role_in_case, added_by_user_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [caseId, userId, roleInCase, addedByUserId]
  );

  logger.info('Case membership added', { caseId, userId, roleInCase });
  return mapMembershipRow(result.rows[0]);
}

/**
 * Check if user is member of W6 case
 */
export async function isCaseMember(caseId: string, userId: string): Promise<boolean> {
  const result = await query(
    'SELECT 1 FROM case_memberships WHERE case_id = $1 AND user_id = $2 AND removed_at IS NULL',
    [caseId, userId]
  );
  return result.rows.length > 0;
}

/**
 * Get case memberships
 */
export async function getCaseMemberships(caseId: string): Promise<CaseMembership[]> {
  const result = await query(
    'SELECT * FROM case_memberships WHERE case_id = $1 AND removed_at IS NULL ORDER BY added_at ASC',
    [caseId]
  );
  return result.rows.map((row) => mapMembershipRow(row));
}

function mapCaseRow(row: Record<string, unknown>): CaseRecord {
  return {
    id: row.id as string,
    reference: row.reference as string,
    officeId: row.office_id as string,
    letterTypeCode: row.letter_type_code as string,
    categoryCode: row.category_code as string,
    ownerUserId: row.owner_user_id as string,
    status: row.status as 'open' | 'escalated' | 'closed' | 'archived',
    workflowVersionId: (row.workflow_version_id as string) || null,
    createdAt: new Date(row.created_at as string),
    submittedAt: row.submitted_at ? new Date(row.submitted_at as string) : null,
    registeredAt: row.registered_at ? new Date(row.registered_at as string) : null,
    assignedAt: row.assigned_at ? new Date(row.assigned_at as string) : null,
    dueDateTarget: row.due_date_target ? new Date(row.due_date_target as string) : null,
    dueDateOriginal: row.due_date_original ? new Date(row.due_date_original as string) : null,
    closedAt: row.closed_at ? new Date(row.closed_at as string) : null,
    metadata: (row.metadata as Record<string, unknown>) || {},
    currentStepId: (row.current_step_id as string) || null,
    overdueNotifiedAt: row.overdue_notified_at
      ? new Date(row.overdue_notified_at as string)
      : null,
  };
}

function mapHistoryRow(row: Record<string, unknown>): CaseHistoryEvent {
  return {
    id: row.id as string,
    caseId: row.case_id as string,
    eventType: row.event_type as string,
    actorUserId: row.actor_user_id as string,
    actorRoleId: row.actor_role_id as string,
    eventData: JSON.parse(row.event_data as string) as Record<string, unknown>,
    timestamp: new Date(row.timestamp as string),
    requestId: (row.request_id as string) || null,
    correlationId: (row.correlation_id as string) || null,
  };
}

function mapMembershipRow(row: Record<string, unknown>): CaseMembership {
  return {
    id: row.id as string,
    caseId: row.case_id as string,
    userId: row.user_id as string,
    roleInCase: (row.role_in_case as string) || null,
    addedAt: new Date(row.added_at as string),
    addedByUserId: (row.added_by_user_id as string) || null,
    removedAt: row.removed_at ? new Date(row.removed_at as string) : null,
  };
}
