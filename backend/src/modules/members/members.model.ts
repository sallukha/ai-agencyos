import { pool } from '../../database/pool.js';
import type { PoolClient } from 'pg';

async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let transactionStarted = false;
  let releaseError: Error | undefined;

  try {
    await client.query('BEGIN');
    transactionStarted = true;
    const result = await work(client);
    await client.query('COMMIT');
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
        transactionStarted = false;
      } catch (rollbackError) {
        const failure = new AggregateError(
          [error, rollbackError],
          'Member role transaction failed and could not be rolled back.',
        );
        releaseError = failure;
        throw failure;
      }
    }
    throw error;
  } finally {
    client.release(releaseError);
  }
}

export async function listMembers(agencyId: string) {
  const { rows } = await pool.query(
    `SELECT u.id AS "userId", u.name, u.email, m.role, m."joinedAt",
            CASE WHEN m."tempRole" IS NOT NULL AND m."tempRoleExpiresAt" > NOW()
                 THEN m."tempRole" END AS "tempRole",
            CASE WHEN m."tempRole" IS NOT NULL AND m."tempRoleExpiresAt" > NOW()
                 THEN m."tempRoleExpiresAt" END AS "tempRoleExpiresAt"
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
       SET role = EXCLUDED.role, status = 'ACTIVE', "joinedAt" = NOW(), "updatedAt" = NOW(),
           "tempRole" = NULL, "tempRoleExpiresAt" = NULL,
           "tempRoleGrantedByUserId" = NULL, "tempRoleGrantedAt" = NULL
       WHERE "AgencyMember".status <> 'ACTIVE'`,
    [agencyId, user.rows[0].id, role],
  );
  return result.rowCount ? 'added' : 'exists';
}

export async function changeRole(agencyId: string, userId: string, role: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "AgencyMember"
        SET role = $3, "tempRole" = NULL, "tempRoleExpiresAt" = NULL,
            "tempRoleGrantedByUserId" = NULL, "tempRoleGrantedAt" = NULL, "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE' AND role <> 'OWNER'`,
    [agencyId, userId, role],
  );
  return Boolean(result.rowCount);
}

export async function removeMember(agencyId: string, userId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "AgencyMember"
        SET status = 'LEFT', "tempRole" = NULL, "tempRoleExpiresAt" = NULL,
            "tempRoleGrantedByUserId" = NULL, "tempRoleGrantedAt" = NULL, "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE' AND role <> 'OWNER'`,
    [agencyId, userId],
  );
  return Boolean(result.rowCount);
}

export async function grantTempRole(
  agencyId: string,
  userId: string,
  grantedByUserId: string,
  role: string,
  hours: number,
): Promise<{ expiresAt: string } | null> {
  return withTransaction(async (client) => {
    const updated = await client.query<{ expiresAt: Date | string }>(
      `UPDATE "AgencyMember"
          SET "tempRole" = $3,
              "tempRoleExpiresAt" = NOW() + make_interval(hours => $4::int),
              "tempRoleGrantedByUserId" = $5,
              "tempRoleGrantedAt" = NOW(),
              "updatedAt" = NOW()
        WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE'
          AND role <> 'OWNER' AND role <> $3
        RETURNING "tempRoleExpiresAt" AS "expiresAt"`,
      [agencyId, userId, role, hours, grantedByUserId],
    );
    const row = updated.rows[0];
    if (!row) return null;
    await client.query(
      `INSERT INTO "MemberRoleGrant" ("agencyId", "userId", "grantedByUserId", role, action, "expiresAt")
       VALUES ($1, $2, $3, $4, 'GRANTED', $5)`,
      [agencyId, userId, grantedByUserId, role, row.expiresAt],
    );
    return {
      expiresAt: row.expiresAt instanceof Date ? row.expiresAt.toISOString() : row.expiresAt,
    };
  });
}

export async function revokeTempRole(
  agencyId: string,
  userId: string,
  revokedByUserId: string,
): Promise<boolean> {
  return withTransaction(async (client) => {
    const found = await client.query<{ previousRole: string }>(
      `SELECT "tempRole" AS "previousRole" FROM "AgencyMember"
        WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE'
          AND "tempRole" IS NOT NULL
        FOR UPDATE`,
      [agencyId, userId],
    );
    const row = found.rows[0];
    if (!row) return false;
    const updated = await client.query(
      `UPDATE "AgencyMember"
          SET "tempRole" = NULL, "tempRoleExpiresAt" = NULL,
              "tempRoleGrantedByUserId" = NULL, "tempRoleGrantedAt" = NULL, "updatedAt" = NOW()
        WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE'`,
      [agencyId, userId],
    );
    if (updated.rowCount !== 1) throw new Error('Temporary role could not be revoked.');
    await client.query(
      `INSERT INTO "MemberRoleGrant" ("agencyId", "userId", "grantedByUserId", role, action)
       VALUES ($1, $2, $3, $4, 'REVOKED')`,
      [agencyId, userId, revokedByUserId, row.previousRole],
    );
    return true;
  });
}