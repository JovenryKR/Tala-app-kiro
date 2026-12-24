import { query } from '@/db/client';
import { User, RoleGrant } from '@/types/index';

export async function getUserByUsername(username: string): Promise<User | null> {
  const result = await query('SELECT * FROM users WHERE username = $1', [username]);
  if (result.rows.length === 0) return null;

  return mapUserRow(result.rows[0]);
}

export async function getUserById(userId: string): Promise<User | null> {
  const result = await query('SELECT * FROM users WHERE id = $1', [userId]);
  if (result.rows.length === 0) return null;

  return mapUserRow(result.rows[0]);
}

export async function getRoleGrantsByUserAndOffice(
  userId: string,
  officeId: string
): Promise<RoleGrant[]> {
  const result = await query(
    `SELECT rg.*, r.code as role_code, r.name as role_name
     FROM role_grants rg
     JOIN roles r ON rg.role_id = r.id
     WHERE rg.user_id = $1 AND rg.office_id = $2 AND rg.revoked_at IS NULL`,
    [userId, officeId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    roleId: row.role_id,
    roleCode: row.role_code,
    roleName: row.role_name,
    officeId: row.office_id,
    grantedAt: new Date(row.granted_at),
    expiresAt: row.expires_at ? new Date(row.expires_at) : null,
    revokedAt: row.revoked_at ? new Date(row.revoked_at) : null,
  }));
}

export async function checkRoleExpiry(roleGrant: RoleGrant): Promise<boolean> {
  if (!roleGrant.expiresAt) return false; // No expiry
  return roleGrant.expiresAt < new Date();
}

export async function getActivRoleGrants(
  userId: string,
  officeId: string
): Promise<string[]> {
  const grants = await getRoleGrantsByUserAndOffice(userId, officeId);
  const rolesCodes: string[] = [];

  for (const grant of grants) {
    const isExpired = await checkRoleExpiry(grant);
    if (!isExpired) {
      rolesCodes.push(grant.roleCode);
    }
  }

  return rolesCodes;
}

export async function checkCaseMembership(userId: string, caseId: string): Promise<boolean> {
  const result = await query(
    'SELECT 1 FROM case_memberships WHERE user_id = $1 AND case_id = $2 AND removed_at IS NULL',
    [userId, caseId]
  );
  return result.rows.length > 0;
}

export async function getUserByIdWithRoles(
  userId: string,
  officeId: string
): Promise<(User & { roles: string[] }) | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  const roles = await getActivRoleGrants(userId, officeId);

  return {
    ...user,
    roles,
  };
}

function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    username: row.username as string,
    email: row.email as string,
    fullName: row.full_name as string,
    officeId: row.office_id as string,
    passwordHash: (row.password_hash as string) || undefined,
    deactivatedAt: row.deactivated_at ? new Date(row.deactivated_at as string) : null,
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
  };
}
