import { pool } from '../../database/pool.js';

export type RunStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';

export type RunRecord = {
  id: string;
  agentId: string;
  agentName: string;
  clientId: string;
  clientName: string;
  triggeredByUserId: string;
  triggeredByName: string;
  task: string;
  status: RunStatus;
  output: string | null;
  draftId: string | null;
  error: string | null;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  stepCount: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type RunStepRecord = {
  id: string;
  stepIndex: number;
  type: 'MODEL' | 'TOOL' | 'ERROR';
  toolName: string | null;
  args: unknown;
  content: string | null;
  inputTokens: number;
  outputTokens: number;
  createdAt: string;
};

const MAX_ACTIVE_RUNS = 3;
const STALE_MINUTES = 15;

const REAP_STALE_SQL = `UPDATE "AgentRun"
  SET status = 'FAILED', error = 'The run was interrupted. Please try again.', "finishedAt" = now()
  WHERE "agencyId" = $1 AND status IN ('QUEUED','RUNNING')
    AND "createdAt" < now() - make_interval(mins => $2::int)`;

const RUN_SELECT = `
  SELECT r.id, r."agentId", a.name AS "agentName", r."clientId", c.name AS "clientName",
         r."triggeredByUserId", u.name AS "triggeredByName", r.task, r.status, r.output,
         r."draftId", r.error, r.model, r."inputTokens", r."outputTokens", r."stepCount",
         r."createdAt", r."startedAt", r."finishedAt"
    FROM "AgentRun" r
    JOIN "Agent" a ON a.id = r."agentId" AND a."agencyId" = r."agencyId"
    JOIN "Client" c ON c.id = r."clientId" AND c."agencyId" = r."agencyId"
    JOIN "User" u ON u.id = r."triggeredByUserId"`;

async function reapStaleRuns(agencyId: string) {
  await pool.query(REAP_STALE_SQL, [agencyId, STALE_MINUTES]);
}

export async function createRun(
  agencyId: string,
  agentId: string,
  clientId: string,
  userId: string,
  task: string,
): Promise<{ id: string } | 'busy'> {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    // Serializes starts in this agency so concurrent requests cannot exceed the active-run cap.
    await connection.query(`SELECT id FROM "Agency" WHERE id = $1 FOR UPDATE`, [agencyId]);
    await connection.query(REAP_STALE_SQL, [agencyId, STALE_MINUTES]);
    const active = await connection.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM "AgentRun" WHERE "agencyId" = $1 AND status IN ('QUEUED','RUNNING')`,
      [agencyId],
    );
    if (active.rows[0].n >= MAX_ACTIVE_RUNS) {
      await connection.query('COMMIT');
      return 'busy';
    }

    const { rows } = await connection.query<{ id: string }>(
      `INSERT INTO "AgentRun" ("agencyId", "agentId", "clientId", "triggeredByUserId", task)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [agencyId, agentId, clientId, userId, task],
    );
    await connection.query('COMMIT');
    return { id: rows[0].id };
  } catch (error) {
    try {
      await connection.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[agents] run creation rollback failed', rollbackError);
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function listRuns(agencyId: string, agentId: string | null, limit: number) {
  await reapStaleRuns(agencyId);
  const { rows } = await pool.query<RunRecord>(
    `${RUN_SELECT}
      WHERE r."agencyId" = $1 AND ($2::text IS NULL OR r."agentId" = $2::text)
      ORDER BY r."createdAt" DESC LIMIT $3`,
    [agencyId, agentId, limit],
  );
  return rows;
}

export async function getRun(agencyId: string, runId: string) {
  await reapStaleRuns(agencyId);
  const { rows } = await pool.query<RunRecord>(
    `${RUN_SELECT} WHERE r."agencyId" = $1 AND r.id = $2`,
    [agencyId, runId],
  );
  return rows[0] ?? null;
}

export async function getRunSteps(agencyId: string, runId: string) {
  const { rows } = await pool.query<RunStepRecord>(
    `SELECT id, "stepIndex", type, "toolName", args, content, "inputTokens", "outputTokens", "createdAt"
       FROM "AgentRunStep"
      WHERE "agencyId" = $1 AND "runId" = $2
      ORDER BY "stepIndex"`,
    [agencyId, runId],
  );
  return rows;
}

// QUEUED -> RUNNING. Sirf ek hi worker run utha sakta hai.
export async function claimRun(agencyId: string, runId: string) {
  const { rows } = await pool.query<{
    id: string;
    agentId: string;
    clientId: string;
    triggeredByUserId: string;
    task: string;
  }>(
    `UPDATE "AgentRun" SET status = 'RUNNING', "startedAt" = now()
      WHERE id = $1 AND "agencyId" = $2 AND status = 'QUEUED'
      RETURNING id, "agentId", "clientId", "triggeredByUserId", task`,
    [runId, agencyId],
  );
  return rows[0] ?? null;
}

export async function addStep(
  agencyId: string,
  runId: string,
  step: {
    stepIndex: number;
    type: 'MODEL' | 'TOOL' | 'ERROR';
    toolName?: string;
    args?: unknown;
    content?: string;
    inputTokens?: number;
    outputTokens?: number;
  },
) {
  // args bahut bada ho (jaise poora blog) to usse chhota karke rakhte hain
  let args: string | null = null;
  if (step.args !== undefined) {
    const raw = JSON.stringify(step.args);
    args = raw.length > 19000 ? JSON.stringify({ truncated: true }) : raw;
  }
  await pool.query(
    `INSERT INTO "AgentRunStep" ("agencyId", "runId", "stepIndex", type, "toolName", args, content, "inputTokens", "outputTokens")
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)`,
    [
      agencyId,
      runId,
      step.stepIndex,
      step.type,
      step.toolName ?? null,
      args,
      step.content ? step.content.slice(0, 19000) : null,
      step.inputTokens ?? 0,
      step.outputTokens ?? 0,
    ],
  );
}

export async function finishRun(
  agencyId: string,
  runId: string,
  data: {
    status: 'SUCCEEDED' | 'FAILED';
    output: string | null;
    error: string | null;
    draftId: string | null;
    model: string;
    inputTokens: number;
    outputTokens: number;
    stepCount: number;
  },
) {
  await pool.query(
    `UPDATE "AgentRun"
        SET status = $3, output = $4, error = $5, "draftId" = $6, model = $7,
            "inputTokens" = $8, "outputTokens" = $9, "stepCount" = $10, "finishedAt" = now()
      WHERE id = $1 AND "agencyId" = $2 AND status = 'RUNNING'`,
    [
      runId,
      agencyId,
      data.status,
      data.output ? data.output.slice(0, 100000) : null,
      data.error ? data.error.slice(0, 1000) : null,
      data.draftId,
      data.model,
      data.inputTokens,
      data.outputTokens,
      data.stepCount,
    ],
  );
}
