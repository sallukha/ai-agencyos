import { pool } from '../../database/pool.js';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  const { rows } = await pool.query<PublicUser>(
    'SELECT id, name, email FROM "User" WHERE id = $1 LIMIT 1',
    [id],
  );
  return rows[0] ?? null;
}
