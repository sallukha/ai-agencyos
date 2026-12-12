import crypto from 'node:crypto';
import { pool } from '../../database/pool.js';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('hex');
const expiry = () => new Date(Date.now() + INVITE_TTL_MS);

// Same email ko dobara invite karne par purana khula invite naye link ke saath badal jaata hai
export async function createInvite(
  agencyId: string,
  email: string,
  role: string,
  invitedByUserId: string,
): Promise<string> {
  const token = newToken();
  await pool.query(
    `INSERT INTO "AgencyInvite" ("agencyId", email, role, "tokenHash", "invitedByUserId", "expiresAt")
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT ("agencyId", email) WHERE "acceptedAt" IS NULL AND "revokedAt" IS NULL
     DO UPDATE SET role = EXCLUDED.role, "tokenHash" = EXCLUDED."tokenHash",
                   "invitedByUserId" = EXCLUDED."invitedByUserId",
                   "expiresAt" = EXCLUDED."expiresAt", "createdAt" = NOW()`,
    [agencyId, email, role, hashToken(token), invitedByUserId, expiry()],
  );
  return token;
}

export async function listInvites(agencyId: string) {
  const { rows } = await pool.query(
    `SELECT i.id, i.email, i.role, i."expiresAt", i."createdAt", u.name AS "invitedByName",
            (i."expiresAt" <= NOW()) AS expired
       FROM "AgencyInvite" i JOIN "User" u ON u.id = i."invitedByUserId"
      WHERE i."agencyId" = $1 AND i."acceptedAt" IS NULL AND i."revokedAt" IS NULL
      ORDER BY i."createdAt" DESC`,
    [agencyId],
  );
  return rows;
}

export async function revokeInvite(agencyId: string, inviteId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "AgencyInvite" SET "revokedAt" = NOW()
      WHERE id = $2 AND "agencyId" = $1 AND "acceptedAt" IS NULL AND "revokedAt" IS NULL`,
    [agencyId, inviteId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function renewInvite(
  agencyId: string,
  inviteId: string,
): Promise<{ token: string; email: string; role: string } | null> {
  const token = newToken();
  const { rows } = await pool.query<{ email: string; role: string }>(
    `UPDATE "AgencyInvite" SET "tokenHash" = $3, "expiresAt" = $4, "createdAt" = NOW()
      WHERE id = $2 AND "agencyId" = $1 AND "acceptedAt" IS NULL AND "revokedAt" IS NULL
      RETURNING email, role`,
    [agencyId, inviteId, hashToken(token), expiry()],
  );
  return rows[0] ? { token, email: rows[0].email, role: rows[0].role } : null;
}

export async function getInviteByToken(token: string) {
  const { rows } = await pool.query<{
    agencyName: string;
    email: string;
    role: string;
    expiresAt: Date;
  }>(
    `SELECT a.name AS "agencyName", i.email, i.role, i."expiresAt"
       FROM "AgencyInvite" i JOIN "Agency" a ON a.id = i."agencyId"
      WHERE i."tokenHash" = $1 AND i."acceptedAt" IS NULL AND i."revokedAt" IS NULL AND i."expiresAt" > NOW()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function inviteContext(agencyId: string, userId: string) {
  const { rows } = await pool.query<{ agencyName: string; inviterName: string }>(
    `SELECT a.name AS "agencyName", u.name AS "inviterName" FROM "Agency" a, "User" u WHERE a.id = $1 AND u.id = $2`,
    [agencyId, userId],
  );
  return rows[0] ?? null;
}

// Sirf usi email wala logged-in user accept kar sakta hai jis par invite gaya
export async function acceptInvite(
  token: string,
  userId: string,
): Promise<
  | { status: 'ok'; agencyId: string; agencyName: string }
  | { status: 'invalid' }
  | { status: 'wrong-email' }
> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const found = await client.query<{ id: string; agencyId: string; agencyName: string; email: string; role: string }>(
      `SELECT i.id, i."agencyId", a.name AS "agencyName", i.email, i.role
         FROM "AgencyInvite" i JOIN "Agency" a ON a.id = i."agencyId"
        WHERE i."tokenHash" = $1 AND i."acceptedAt" IS NULL AND i."revokedAt" IS NULL AND i."expiresAt" > NOW()
        FOR UPDATE OF i`,
      [hashToken(token)],
    );
    const invite = found.rows[0];
    if (!invite) {
      await client.query('ROLLBACK');
      return { status: 'invalid' };
    }
    const user = await client.query<{ email: string }>('SELECT email FROM "User" WHERE id = $1', [userId]);
    if (!user.rows[0] || user.rows[0].email.toLowerCase() !== invite.email.toLowerCase()) {
      await client.query('ROLLBACK');
      return { status: 'wrong-email' };
    }
    await client.query(
      `INSERT INTO "AgencyMember" ("agencyId", "userId", role) VALUES ($1, $2, $3)
       ON CONFLICT ("agencyId", "userId") DO UPDATE
         SET role = EXCLUDED.role, status = 'ACTIVE', "joinedAt" = NOW(), "updatedAt" = NOW(),
             "tempRole" = NULL, "tempRoleExpiresAt" = NULL,
             "tempRoleGrantedByUserId" = NULL, "tempRoleGrantedAt" = NULL
         WHERE "AgencyMember".status <> 'ACTIVE'`,
      [invite.agencyId, userId, invite.role],
    );
    await client.query('UPDATE "AgencyInvite" SET "acceptedAt" = NOW() WHERE id = $1', [invite.id]);
    await client.query('COMMIT');
    return { status: 'ok', agencyId: invite.agencyId, agencyName: invite.agencyName };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
