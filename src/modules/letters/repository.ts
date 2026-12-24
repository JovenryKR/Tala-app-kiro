/**
 * Letter repository - database queries for letters
 */

import { query } from '@/db/client';
import { ValidationError } from '@/types/index';

export async function getLettersByCase(caseId: string): Promise<any[]> {
  const result = await query(
    `SELECT l.id, l.reference, l.status, l.created_at, l.sent_at, t.name as template_name
     FROM letters l
     JOIN letter_templates t ON l.letter_template_id = t.id
     WHERE l.case_id = $1 AND l.status != 'archived'
     ORDER BY l.created_at DESC`,
    [caseId]
  );
  return result.rows;
}

export async function getLetterRecipients(letterId: string): Promise<any[]> {
  const result = await query(
    `SELECT lr.id, lr.recipient_office_id, o.name as office_name, lr.status, lr.sent_at, lr.received_at
     FROM letter_recipients lr
     JOIN offices o ON lr.recipient_office_id = o.id
     WHERE lr.letter_id = $1`,
    [letterId]
  );
  return result.rows;
}

export async function listLetterTemplates(categoryCode?: string): Promise<any[]> {
  let sql = `SELECT id, code, name, category_code FROM letter_templates WHERE 1=1`;
  const params: any[] = [];

  if (categoryCode) {
    sql += ` AND (category_code = $1 OR category_code = 'TRACKER')`;
    params.push(categoryCode);
  }

  sql += ` ORDER BY category_code, name`;

  const result = await query(sql, params);
  return result.rows;
}

export async function getLetterTemplate(code: string): Promise<any> {
  const result = await query(
    'SELECT id, code, name, body_template, category_code FROM letter_templates WHERE code = $1',
    [code]
  );

  if (result.rows.length === 0) {
    throw new ValidationError('Letter template not found');
  }

  return result.rows[0];
}

export async function getLettersByStatus(status: string): Promise<any[]> {
  const result = await query(
    `SELECT l.id, l.reference, l.case_id, l.status, l.created_at, l.sent_at
     FROM letters l
     WHERE l.status = $1
     ORDER BY l.created_at DESC`,
    [status]
  );
  return result.rows;
}
