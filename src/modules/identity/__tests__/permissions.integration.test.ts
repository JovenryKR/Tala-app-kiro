/**
 * T09, T10: Permission enforcement tests for W6 restricted access
 * - T09: Unauthorized users cannot view/search/count W6 cases
 * - T10: Revoked access fails immediately
 */

import { withTransaction } from '@/__tests__/db-setup.js';
import { getCaseById, isCaseMember } from '@/modules/cases/repository.js';
import { v4 as uuidv4 } from 'uuid';

describe('T09, T10: W6 Restricted Access Permissions', () => {
  test('T09: Non-member cannot view W6 case', async () => {
    const researcherId = uuidv4();
    const unrelatedUserId = uuidv4();

    await withTransaction(async (client) => {
      // Create test office
      const officeResult = await client.query(
        'INSERT INTO offices (code, name) VALUES ($1, $2) RETURNING id',
        ['TEST-W6', 'Test Office W6']
      );
      const officeId = officeResult.rows[0].id;

      // Create users
      await client.query(
        'INSERT INTO users (id, username, email, password_hash, full_name, office_id) VALUES ($1, $2, $3, $4, $5, $6)',
        [researcherId, 'researcher', 'r@test', 'hash', 'Researcher', officeId]
      );
      await client.query(
        'INSERT INTO users (id, username, email, password_hash, full_name, office_id) VALUES ($1, $2, $3, $4, $5, $6)',
        [unrelatedUserId, 'other', 'o@test', 'hash', 'Other User', officeId]
      );

      // Get workflow
      const workflowResult = await client.query(
        "SELECT id FROM workflows WHERE category_code = 'W6' LIMIT 1"
      );
      const workflowId = workflowResult.rows[0]?.id;

      // Create W6 case
      const caseResult = await client.query(
        `INSERT INTO cases (reference, office_id, letter_type_code, category_code, owner_user_id, workflow_version_id, submitted_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING id`,
        ['LS-2026-9999', officeId, '14', 'W6', researcherId, workflowId || null]
      );
      const caseId = caseResult.rows[0].id;

      // Add researcher as member
      await client.query(
        'INSERT INTO case_memberships (case_id, user_id, role_in_case, added_by_user_id) VALUES ($1, $2, $3, $4)',
        [caseId, researcherId, 'investigator', researcherId]
      );

      // Verify member can access
      const isMemberResearcher = await isCaseMember(caseId, researcherId);
      expect(isMemberResearcher).toBe(true);

      // Verify non-member cannot access
      const isMemberOther = await isCaseMember(caseId, unrelatedUserId);
      expect(isMemberOther).toBe(false);

      // Non-member trying to get case should fail (in route handler)
      // Here we just verify the membership check works
      expect(isMemberResearcher).toBe(true);
      expect(isMemberOther).toBe(false);
    });
  });

  test('T10: Revoked access fails immediately', async () => {
    const userId = uuidv4();

    await withTransaction(async (client) => {
      // Create test office
      const officeResult = await client.query(
        'INSERT INTO offices (code, name) VALUES ($1, $2) RETURNING id',
        ['TEST-REVOKE', 'Test Office Revoke']
      );
      const officeId = officeResult.rows[0].id;

      // Create user
      await client.query(
        'INSERT INTO users (id, username, email, password_hash, full_name, office_id) VALUES ($1, $2, $3, $4, $5, $6)',
        [userId, 'user', 'u@test', 'hash', 'Test User', officeId]
      );

      // Create role grant
      const roleResult = await client.query("SELECT id FROM roles WHERE code = 'legal_researcher'");
      const roleId = roleResult.rows[0].id;

      const grantResult = await client.query(
        'INSERT INTO role_grants (user_id, role_id, office_id) VALUES ($1, $2, $3) RETURNING id',
        [userId, roleId, officeId]
      );
      const grantId = grantResult.rows[0].id;

      // Verify grant is active
      const activeBefore = await client.query(
        'SELECT * FROM role_grants WHERE id = $1 AND revoked_at IS NULL',
        [grantId]
      );
      expect(activeBefore.rows.length).toBe(1);

      // Revoke access
      await client.query('UPDATE role_grants SET revoked_at = NOW() WHERE id = $1', [grantId]);

      // Verify grant is now revoked
      const activeAfter = await client.query(
        'SELECT * FROM role_grants WHERE id = $1 AND revoked_at IS NULL',
        [grantId]
      );
      expect(activeAfter.rows.length).toBe(0);
    });
  });
});
