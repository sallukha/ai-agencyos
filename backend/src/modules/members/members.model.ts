import { pool } from '../../database/pool.js';

export async function listMembers(agencyId: string) {
  const { rows } = await pool.query(
    `SELECT u.id AS "userId", u.name, u.email, m.role, m."joinedAt"
     FROM "AgencyMember" m JOIN "User" u ON u.id = m."userId"
     WHERE m."agencyId" = $1 AND m.status = 'ACTIVE' ORDER BY m."createdAt"`,
    [agencyId],
  );
  return rows;
}

export async function addMember(agencyId: string, email: string, role: string): Promise<'added' | 'no-user' | 'exists'> {
  const user = await pool.query<{ id: string }>('SELECT id FROM "User" WHERE email = $1', [email]);
  if (!user.rows[0]) return 'no-user';
  const result = await pool.query(
    `INSERT INTO "AgencyMember" ("agencyId", "userId", role) VALUES ($1, $2, $3)
     ON CONFLICT ("agencyId", "userId") DO UPDATE
       SET role = EXCLUDED.role, status = 'ACTIVE', "joinedAt" = NOW(), "updatedAt" = NOW()
       WHERE "AgencyMember".status <> 'ACTIVE'`,
    [agencyId, user.rows[0].id, role],
  );
  return result.rowCount ? 'added' : 'exists';
}

export async function changeRole(agencyId: string, userId: string, role: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "AgencyMember" SET role = $3, "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE' AND role <> 'OWNER'`,
    [agencyId, userId, role],
  );
  return Boolean(result.rowCount);
}

export async function removeMember(agencyId: string, userId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "AgencyMember" SET status = 'LEFT', "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE' AND role <> 'OWNER'`,
    [agencyId, userId],
  );
  return Boolean(result.rowCount);
}