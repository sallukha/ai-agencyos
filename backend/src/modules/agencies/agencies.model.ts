import { pool } from '../../database/pool.js';

export interface Agency { id: string; name: string; website: string | null; timezone: string }
const COLUMNS = 'id, name, website, timezone';

export async function createAgencyWithOwner(name: string, userId: string): Promise<Agency> {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    const { rows } = await connection.query<Agency>(`INSERT INTO "Agency" (name) VALUES ($1) RETURNING ${COLUMNS}`, [name]);
    await connection.query(`INSERT INTO "AgencyMember" ("agencyId", "userId", role) VALUES ($1, $2, 'OWNER')`, [rows[0].id, userId]);
    await connection.query('COMMIT');
    return rows[0];
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally { connection.release(); }
}

export async function findAgency(agencyId: string): Promise<Agency | null> {
  const { rows } = await pool.query<Agency>(`SELECT ${COLUMNS} FROM "Agency" WHERE id = $1`, [agencyId]);
  return rows[0] ?? null;
}

export async function updateAgency(agencyId: string, data: { name?: string; website?: string; timezone?: string }): Promise<Agency> {
  const { rows } = await pool.query<Agency>(
    `UPDATE "Agency" SET name = COALESCE($2, name), website = COALESCE($3, website),
       timezone = COALESCE($4, timezone), "updatedAt" = NOW()
     WHERE id = $1 RETURNING ${COLUMNS}`,
    [agencyId, data.name ?? null, data.website ?? null, data.timezone ?? null],
  );
  return rows[0];
}

export async function findAgenciesForUser(userId: string) {
  const { rows } = await pool.query(
    `SELECT a.id, a.name, m.role,
            CASE WHEN m."tempRole" IS NOT NULL AND m."tempRoleExpiresAt" > NOW()
                 THEN m."tempRole" END AS "tempRole",
            CASE WHEN m."tempRole" IS NOT NULL AND m."tempRoleExpiresAt" > NOW()
                 THEN m."tempRoleExpiresAt" END AS "tempRoleExpiresAt"
     FROM "AgencyMember" m JOIN "Agency" a ON a.id = m."agencyId"
     WHERE m."userId" = $1 AND m.status = 'ACTIVE' AND a."archivedAt" IS NULL
     ORDER BY m."createdAt"`,
    [userId],
  );
  return rows;
}