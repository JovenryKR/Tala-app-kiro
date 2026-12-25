/**
 * Transmittal repository - database queries
 */

import { query } from '@/db/client';
import { ValidationError } from '@/types/index';

export async function getTransmittalsByCase(caseId: string, status?: string): Promise<any[]> {
  let sql = `SELECT t.id, t.reference, t.status, t.created_at, t.sent_at, t.received_at
             FROM transmittals t
             WHERE t.case_id = $1`;
  const params: any[] = [caseId];

  if (status) {
    sql += ' AND t.status = $2';
    params.push(status);
  }

  sql += ' ORDER BY t.created_at DESC';

  const result = await query(sql, params);
  return result.rows;
}

export async function getTransmittalsByStatus(status: string, limit: number = 50): Promise<any[]> {
  const result = await query(
    `SELECT t.id, t.reference, t.case_id, t.status, t.created_at, c.reference as case_reference
     FROM transmittals t
     JOIN cases c ON t.case_id = c.id
     WHERE t.status = $1
     ORDER BY t.created_at DESC
     LIMIT $2`,
    [status, limit]
  );
  return result.rows;
}

export async function getTransmittalRecipients(transmittalId: string): Promise<any[]> {
  const result = await query(
    `SELECT tr.id, tr.recipient_office_id, o.name as office_name, tr.status, 
            tr.sent_at, tr.received_at, tr.receipt_signature
     FROM transmittal_recipients tr
     JOIN offices o ON tr.recipient_office_id = o.id
     WHERE tr.transmittal_id = $1`,
    [transmittalId]
  );
  return result.rows;
}

export async function getTransmittalsForOffice(officeId: string, status?: string): Promise<any[]> {
  let sql = `SELECT DISTINCT t.id, t.reference, t.case_id, t.status, t.sent_at, t.received_at,
                    c.reference as case_reference, tr.status as recipient_status
             FROM transmittals t
             JOIN cases c ON t.case_id = c.id
             JOIN transmittal_recipients tr ON t.id = tr.transmittal_id
             WHERE tr.recipient_office_id = $1`;
  const params: any[] = [officeId];

  if (status) {
    sql += ' AND tr.status = $2';
    params.push(status);
  }

  sql += ' ORDER BY t.sent_at DESC';

  const result = await query(sql, params);
  return result.rows;
}

export async function getDashboardTransmittals(): Promise<any> {
  const result = await query(`
    SELECT 
      COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_count,
      COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent_count,
      COUNT(CASE WHEN status = 'received' THEN 1 END) as received_count,
      COUNT(CASE WHEN status = 'archived' THEN 1 END) as archived_count
    FROM transmittals
  `);

  return result.rows[0];
}

export async function searchTransmittals(
  searchQuery: string,
  status?: string,
  limit: number = 20,
  auth?: { userId: string; roles: string[] }
): Promise<any[]> {
  const isLiaisonOnly =
    auth && auth.roles.length > 0 && auth.roles.every((r) => r === 'liaison');
  const isTechAdminOnly =
    auth && auth.roles.length > 0 && auth.roles.every((r) => r === 'tech_admin');

  if (isTechAdminOnly) return [];

  const params: unknown[] = [`%${searchQuery}%`];
  let idx = 2;

  let sql = `SELECT t.id, t.reference,
                    CASE WHEN c.category_code = 'W6' AND $${idx}::boolean THEN NULL ELSE t.case_id END as case_id,
                    CASE WHEN c.category_code = 'W6' AND $${idx}::boolean THEN NULL ELSE c.reference END as case_reference,
                    t.status, t.created_at
             FROM transmittals t
             JOIN cases c ON t.case_id = c.id
             WHERE (t.reference ILIKE $1 OR (c.category_code <> 'W6' AND c.reference ILIKE $1))`;
  params.push(Boolean(isLiaisonOnly));
  idx += 1;

  if (!isLiaisonOnly && auth) {
    sql += ` AND (c.category_code <> 'W6' OR EXISTS (
      SELECT 1 FROM case_memberships cm
      WHERE cm.case_id = c.id AND cm.user_id = $${idx} AND cm.removed_at IS NULL
    ))`;
    params.push(auth.userId);
    idx += 1;
  }

  if (status) {
    sql += ` AND t.status = $${idx}`;
    params.push(status);
    idx += 1;
  }

  sql += ` ORDER BY t.created_at DESC LIMIT $${idx}`;
  params.push(limit);

  const result = await query(sql, params);
  return result.rows;
}

export async function getTransmittalDocuments(transmittalId: string): Promise<any[]> {
  const result = await query(
    `SELECT id, document_name, document_path, file_size_bytes, checksum, added_at
     FROM transmittal_documents
     WHERE transmittal_id = $1
     ORDER BY added_at ASC`,
    [transmittalId]
  );
  return result.rows;
}
