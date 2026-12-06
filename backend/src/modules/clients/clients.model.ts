import { pool } from '../../database/pool.js';

export type ClientStatus = 'ACTIVE' | 'ONBOARDING' | 'PAUSED' | 'ARCHIVED';

export interface Client {
  id: string; name: string; industry: string | null; website: string | null;
  description: string | null; brandVoice: string | null; services: string[];
  targetAudience: string | null; location: string | null; status: ClientStatus; createdAt: Date;
}
export interface ClientInput {
  name: string; industry?: string; website?: string; description?: string;
  brandVoice?: string; services?: string[]; targetAudience?: string;
  location?: string; status?: 'ACTIVE' | 'ONBOARDING' | 'PAUSED';
}

const COLUMNS = `id, name, industry, website, description, "brandVoice", services, "targetAudience", location, status, "createdAt"`;

export async function listClients(agencyId: string, includeArchived: boolean): Promise<Client[]> {
  const { rows } = await pool.query<Client>(
    `SELECT ${COLUMNS} FROM "Client"
     WHERE "agencyId" = $1 AND ($2 OR status <> 'ARCHIVED') ORDER BY "createdAt" DESC`,
    [agencyId, includeArchived],
  );
  return rows;
}

export async function findClient(agencyId: string, clientId: string): Promise<Client | null> {
  const { rows } = await pool.query<Client>(
    `SELECT ${COLUMNS} FROM "Client" WHERE "agencyId" = $1 AND id = $2`,
    [agencyId, clientId],
  );
  return rows[0] ?? null;
}

export async function createClient(agencyId: string, userId: string, data: ClientInput): Promise<Client> {
  const { rows } = await pool.query<Client>(
    `INSERT INTO "Client" ("agencyId", "createdByUserId", name, industry, website, description, "brandVoice", services, "targetAudience", location, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11, 'ACTIVE')) RETURNING ${COLUMNS}`,
    [agencyId, userId, data.name, data.industry ?? null, data.website ?? null, data.description ?? null,
     data.brandVoice ?? null, JSON.stringify(data.services ?? []), data.targetAudience ?? null,
     data.location ?? null, data.status ?? null],
  );
  return rows[0];
}

export async function updateClient(agencyId: string, clientId: string, data: Partial<ClientInput>): Promise<Client | null> {
  const { rows } = await pool.query<Client>(
    `UPDATE "Client" SET
       name = COALESCE($3, name), industry = COALESCE($4, industry), website = COALESCE($5, website),
       description = COALESCE($6, description), "brandVoice" = COALESCE($7, "brandVoice"),
       services = COALESCE($8::jsonb, services), "targetAudience" = COALESCE($9, "targetAudience"),
       location = COALESCE($10, location), status = COALESCE($11, status),
       "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND id = $2 AND status <> 'ARCHIVED' RETURNING ${COLUMNS}`,
    [agencyId, clientId, data.name ?? null, data.industry ?? null, data.website ?? null, data.description ?? null,
     data.brandVoice ?? null, data.services ? JSON.stringify(data.services) : null, data.targetAudience ?? null,
     data.location ?? null, data.status ?? null],
  );
  return rows[0] ?? null;
}

export async function archiveClient(agencyId: string, clientId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "Client" SET status = 'ARCHIVED', "archivedAt" = NOW(), "updatedAt" = NOW()
     WHERE "agencyId" = $1 AND id = $2 AND status <> 'ARCHIVED'`,
    [agencyId, clientId],
  );
  return Boolean(result.rowCount);
}
