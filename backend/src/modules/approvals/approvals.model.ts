import type { PoolClient } from 'pg';
import { pool } from '../../database/pool.js';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'CANCELLED';

export interface ApprovalRecord {
  id: string;
  clientId: string;
  draftId: string;
  submittedByUserId: string;
  submittedByName: string | null;
  status: ApprovalStatus;
  title: string;
  contentType: string;
  body: string;
  meta: Record<string, unknown>;
  factCheck: unknown | null;
  draftVersion: number;
  decidedByUserId: string | null;
  decidedByName: string | null;
  decidedAt: Date | null;
  decisionComment: string | null;
  selfApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApprovalEventRecord {
  id: string;
  action: string;
  comment: string | null;
  actorUserId: string | null;
  actorName: string | null;
  createdAt: Date;
}

const SELECT = `SELECT a.id, a."clientId", a."draftId", a."submittedByUserId", su.name AS "submittedByName",
    a.status, a.title, a."contentType", a.body, a.meta, a."factCheck", a."draftVersion",
    a."decidedByUserId", du.name AS "decidedByName", a."decidedAt", a."decisionComment",
    a."selfApproved", a."createdAt", a."updatedAt"
  FROM "Approval" a
  JOIN "User" su ON su.id = a."submittedByUserId"
  LEFT JOIN "User" du ON du.id = a."decidedByUserId"`;

export async function getApproval(agencyId: string, approvalId: string): Promise<ApprovalRecord | null> {
  const { rows } = await pool.query<ApprovalRecord>(
    `${SELECT} WHERE a."agencyId" = $1 AND a.id = $2`,
    [agencyId, approvalId]
  );
  return rows[0] ?? null;
}

export async function getApprovalEvents(agencyId: string, approvalId: string): Promise<ApprovalEventRecord[]> {
  const { rows } = await pool.query<ApprovalEventRecord>(
    `SELECT e.id, e.action, e.comment, e."actorUserId",
            COALESCE(u.name, e."actorLabel") AS "actorName", e."createdAt"
       FROM "ApprovalEvent" e
       LEFT JOIN "User" u ON u.id = e."actorUserId"
      WHERE e."agencyId" = $1 AND e."approvalId" = $2
      ORDER BY e."createdAt", e.id`,
    [agencyId, approvalId]
  );
  return rows;
}

export async function listApprovals(
  agencyId: string,
  filter: { status: ApprovalStatus | null; clientId: string | null }
): Promise<ApprovalRecord[]> {
  const { rows } = await pool.query<ApprovalRecord>(
    `${SELECT}
      WHERE a."agencyId" = $1
        AND ($2::text IS NULL OR a.status = $2::text)
        AND ($3::text IS NULL OR a."clientId" = $3::text)
      ORDER BY a."createdAt" DESC
      LIMIT 100`,
    [agencyId, filter.status, filter.clientId]
  );
  return rows;
}

export type SubmitResult =
  | { kind: 'ok'; approvalId: string }
  | { kind: 'not_found' }
  | { kind: 'not_draft' }
  | { kind: 'empty' };

export async function submitDraftForApproval(
  agencyId: string,
  userId: string,
  draftId: string
): Promise<SubmitResult> {
  const client = await pool.connect();
  let transactionStarted = false;
  let releaseError: Error | undefined;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const found = await client.query<{ status: string; body: string }>(
      `SELECT status, body FROM "ContentDraft" WHERE id = $2 AND "agencyId" = $1 FOR UPDATE`,
      [agencyId, draftId]
    );
    const draft = found.rows[0];
    if (!draft || draft.status === 'ARCHIVED') {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return { kind: 'not_found' };
    }
    if (draft.status !== 'DRAFT') {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return { kind: 'not_draft' };
    }
    if (!draft.body.trim()) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return { kind: 'empty' };
    }

    await client.query(
      `UPDATE "ContentDraft" SET status = 'PENDING_APPROVAL', "updatedAt" = now()
        WHERE id = $2 AND "agencyId" = $1`,
      [agencyId, draftId]
    );

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO "Approval"
         ("agencyId", "clientId", "draftId", "submittedByUserId", title, "contentType", body, meta, "factCheck", "draftVersion")
       SELECT "agencyId", "clientId", id, $3, title, "contentType", body, meta, "factCheck", version
         FROM "ContentDraft" WHERE id = $2 AND "agencyId" = $1
       RETURNING id`,
      [agencyId, draftId, userId]
    );
    const approvalId = inserted.rows[0].id;

    await client.query(
      `INSERT INTO "ApprovalEvent" ("agencyId", "approvalId", "actorUserId", action)
       VALUES ($1, $2, $3, 'SUBMITTED')`,
      [agencyId, approvalId, userId]
    );

    await client.query('COMMIT');
    transactionStarted = false;
    return { kind: 'ok', approvalId };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
        transactionStarted = false;
      } catch (rollbackError) {
        const failure = new AggregateError(
          [error, rollbackError],
          'Approval submission failed and its transaction could not be rolled back.'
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
          'Approval transaction failed and could not be rolled back.'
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

export type DecisionAction = 'APPROVE' | 'REQUEST_CHANGES' | 'REJECT';

const OUTCOME = {
  APPROVE: { approval: 'APPROVED', draft: 'APPROVED' },
  REQUEST_CHANGES: { approval: 'CHANGES_REQUESTED', draft: 'DRAFT' },
  REJECT: { approval: 'REJECTED', draft: 'REJECTED' },
} as const;

export type DecisionResult =
  | { kind: 'ok' }
  | { kind: 'not_found' }
  | { kind: 'not_pending' }
  | { kind: 'own_submission' }
  | { kind: 'forbidden' };

export async function decideApproval(input: {
  agencyId: string;
  userId: string;
  role: string;
  approvalId: string;
  action: DecisionAction;
  comment: string | null;
}): Promise<DecisionResult> {
  const { agencyId, userId, role, approvalId, action, comment } = input;
  const outcome = OUTCOME[action];

  return withTransaction(async (client) => {
    const found = await client.query<{ status: string; draftId: string; submittedByUserId: string }>(
      `SELECT status, "draftId", "submittedByUserId" FROM "Approval"
        WHERE id = $2 AND "agencyId" = $1 FOR UPDATE`,
      [agencyId, approvalId]
    );
    const row = found.rows[0];
    if (!row) return { kind: 'not_found' };
    if (row.status !== 'PENDING') return { kind: 'not_pending' };

    const isOwnSubmission = row.submittedByUserId === userId;
    if (isOwnSubmission && role !== 'OWNER') return { kind: 'own_submission' };
    const selfApproved = isOwnSubmission && action === 'APPROVE';

    await client.query(
      `UPDATE "Approval"
          SET status = $3, "decidedByUserId" = $4, "decidedAt" = now(),
              "decisionComment" = $5, "selfApproved" = $6, "updatedAt" = now()
        WHERE id = $2 AND "agencyId" = $1`,
      [agencyId, approvalId, outcome.approval, userId, comment, selfApproved]
    );

    const draftUpdate = await client.query(
      `UPDATE "ContentDraft" SET status = $3, "updatedAt" = now()
        WHERE id = $2 AND "agencyId" = $1 AND status = 'PENDING_APPROVAL'`,
      [agencyId, row.draftId, outcome.draft]
    );
    if (draftUpdate.rowCount !== 1) throw new Error('Draft was not waiting for approval.');

    await client.query(
      `INSERT INTO "ApprovalEvent" ("agencyId", "approvalId", "actorUserId", action, comment)
       VALUES ($1, $2, $3, $4, $5)`,
      [agencyId, approvalId, userId, outcome.approval, comment]
    );

    return { kind: 'ok' };
  });
}

export async function cancelApproval(input: {
  agencyId: string;
  userId: string;
  role: string;
  approvalId: string;
  comment: string | null;
}): Promise<DecisionResult> {
  const { agencyId, userId, role, approvalId, comment } = input;

  return withTransaction(async (client) => {
    const found = await client.query<{ status: string; draftId: string; submittedByUserId: string }>(
      `SELECT status, "draftId", "submittedByUserId" FROM "Approval"
        WHERE id = $2 AND "agencyId" = $1 FOR UPDATE`,
      [agencyId, approvalId]
    );
    const row = found.rows[0];
    if (!row) return { kind: 'not_found' };
    if (row.status !== 'PENDING') return { kind: 'not_pending' };
    if (row.submittedByUserId !== userId && role !== 'OWNER' && role !== 'ADMIN') {
      return { kind: 'forbidden' };
    }

    await client.query(
      `UPDATE "Approval"
          SET status = 'CANCELLED', "decidedByUserId" = $3, "decidedAt" = now(),
              "decisionComment" = $4, "updatedAt" = now()
        WHERE id = $2 AND "agencyId" = $1`,
      [agencyId, approvalId, userId, comment]
    );

    const draftUpdate = await client.query(
      `UPDATE "ContentDraft" SET status = 'DRAFT', "updatedAt" = now()
        WHERE id = $2 AND "agencyId" = $1 AND status = 'PENDING_APPROVAL'`,
      [agencyId, row.draftId]
    );
    if (draftUpdate.rowCount !== 1) throw new Error('Draft was not waiting for approval.');

    await client.query(
      `INSERT INTO "ApprovalEvent" ("agencyId", "approvalId", "actorUserId", action, comment)
       VALUES ($1, $2, $3, 'CANCELLED', $4)`,
      [agencyId, approvalId, userId, comment]
    );

    return { kind: 'ok' };
  });
}
