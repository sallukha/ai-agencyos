import { pool } from '../../database/pool.js';
import { randomUUID } from 'node:crypto';

export interface AuthUser { id: string; name: string; email: string; passwordHash: string }
export interface PublicUser { id: string; name: string; email: string }
export interface RefreshSession { id: string; userId: string; expiresAt: Date }

export async function findUserByEmail(email: string): Promise<AuthUser | null> {
  const { rows } = await pool.query<AuthUser>('SELECT id, name, email, "passwordHash" FROM "User" WHERE email = $1 LIMIT 1', [email]);
  return rows[0] ?? null;
}

export async function createUser(name: string, email: string, passwordHash: string): Promise<PublicUser> {
  const { rows } = await pool.query<PublicUser>(
    'INSERT INTO "User" (id, name, email, "passwordHash", "updatedAt") VALUES ($1, $2, $3, $4, NOW()) RETURNING id, name, email',
    [randomUUID(), name, email, passwordHash],
  );
  return rows[0];
}

export async function createRefreshSession(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
  await pool.query('INSERT INTO "RefreshSession" (id, "tokenHash", "userId", "expiresAt") VALUES ($1, $2, $3, $4)', [randomUUID(), tokenHash, userId, expiresAt]);
}

export async function findRefreshSession(tokenHash: string): Promise<RefreshSession | null> {
  const { rows } = await pool.query<RefreshSession>('SELECT id, "userId", "expiresAt" FROM "RefreshSession" WHERE "tokenHash" = $1 LIMIT 1', [tokenHash]);
  return rows[0] ?? null;
}

export async function rotateRefreshSession(oldHash: string, newHash: string, expectedUserId: string, expiresAt: Date): Promise<boolean> {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    const current = await connection.query<{ id: string; userId: string; expiresAt: Date }>(
      'SELECT id, "userId", "expiresAt" FROM "RefreshSession" WHERE "tokenHash" = $1 FOR UPDATE', [oldHash],
    );
    const session = current.rows[0];
    if (!session || session.userId !== expectedUserId || new Date(session.expiresAt) <= new Date()) {
      await connection.query('ROLLBACK');
      return false;
    }
    await connection.query('DELETE FROM "RefreshSession" WHERE id = $1', [session.id]);
    await connection.query('INSERT INTO "RefreshSession" (id, "tokenHash", "userId", "expiresAt") VALUES ($1, $2, $3, $4)', [randomUUID(), newHash, session.userId, expiresAt]);
    await connection.query('COMMIT');
    return true;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally { connection.release(); }
}

export async function deleteRefreshSession(tokenHash: string): Promise<void> {
  await pool.query('DELETE FROM "RefreshSession" WHERE "tokenHash" = $1', [tokenHash]);
}

export async function seedUser(name: string, email: string, passwordHash: string): Promise<void> {
  await pool.query(
    `INSERT INTO "User" (id, name, email, "passwordHash", "updatedAt") VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, "passwordHash" = EXCLUDED."passwordHash", "updatedAt" = NOW()`,
    [randomUUID(), name, email, passwordHash],
  );
}
