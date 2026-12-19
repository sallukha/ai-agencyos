import { pool } from '../../database/pool.js';
import type { ToolName } from './agents.templates.js';

export type AgentStatus = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

export type AgentRecord = {
  id: string;
  agencyId: string;
  name: string;
  description: string;
  templateKey: string | null;
  systemPrompt: string;
  tools: ToolName[];
  model: string | null;
  temperature: number;
  status: AgentStatus;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

const PUBLIC = `id, "agencyId", name, description, "templateKey", "systemPrompt", tools, model,
  temperature::float8 AS temperature, status, "createdByUserId", "createdAt", "updatedAt", "archivedAt"`;

export type NewAgent = {
  name: string;
  description: string;
  templateKey: string | null;
  systemPrompt: string;
  tools: ToolName[];
  temperature: number;
};

export async function createAgent(agencyId: string, userId: string, input: NewAgent) {
  const { rows } = await pool.query<AgentRecord>(
    `INSERT INTO "Agent" ("agencyId", name, description, "templateKey", "systemPrompt", tools, temperature, "createdByUserId")
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)
     RETURNING ${PUBLIC}`,
    [
      agencyId,
      input.name,
      input.description,
      input.templateKey,
      input.systemPrompt,
      JSON.stringify(input.tools),
      input.temperature,
      userId,
    ],
  );
  return rows[0];
}

export async function listAgents(agencyId: string) {
  const { rows } = await pool.query<AgentRecord>(
    `SELECT ${PUBLIC} FROM "Agent"
     WHERE "agencyId" = $1 AND "archivedAt" IS NULL
     ORDER BY "createdAt" DESC LIMIT 200`,
    [agencyId],
  );
  return rows;
}

export async function findAgent(agencyId: string, agentId: string) {
  const { rows } = await pool.query<AgentRecord>(
    `SELECT ${PUBLIC} FROM "Agent" WHERE id = $1 AND "agencyId" = $2 AND "archivedAt" IS NULL`,
    [agentId, agencyId],
  );
  return rows[0] ?? null;
}

export type AgentPatch = Partial<{
  name: string;
  description: string;
  systemPrompt: string;
  tools: ToolName[];
  temperature: number;
  status: 'ACTIVE' | 'PAUSED';
}>;

export async function updateAgent(agencyId: string, agentId: string, patch: AgentPatch) {
  const sets: string[] = [];
  const values: unknown[] = [];
  // Column ke naam yahin hardcoded hain (user se nahi aate), values hamesha $n se jaati hain
  const add = (column: string, value: unknown, cast = '') => {
    values.push(value);
    sets.push(`${column} = $${values.length}${cast}`);
  };
  if (patch.name !== undefined) add('name', patch.name);
  if (patch.description !== undefined) add('description', patch.description);
  if (patch.systemPrompt !== undefined) add('"systemPrompt"', patch.systemPrompt);
  if (patch.tools !== undefined) add('tools', JSON.stringify(patch.tools), '::jsonb');
  if (patch.temperature !== undefined) add('temperature', patch.temperature);
  if (patch.status !== undefined) add('status', patch.status);
  if (sets.length === 0) return findAgent(agencyId, agentId);

  values.push(agentId, agencyId);
  const { rows } = await pool.query<AgentRecord>(
    `UPDATE "Agent" SET ${sets.join(', ')}, "updatedAt" = now()
     WHERE id = $${values.length - 1} AND "agencyId" = $${values.length} AND "archivedAt" IS NULL
     RETURNING ${PUBLIC}`,
    values,
  );
  return rows[0] ?? null;
}

export async function archiveAgent(agencyId: string, agentId: string) {
  const { rowCount } = await pool.query(
    `UPDATE "Agent" SET status = 'ARCHIVED', "archivedAt" = now(), "updatedAt" = now()
     WHERE id = $1 AND "agencyId" = $2 AND "archivedAt" IS NULL`,
    [agentId, agencyId],
  );
  return (rowCount ?? 0) > 0;
}
