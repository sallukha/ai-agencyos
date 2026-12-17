import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool } from '../../database/pool.js';

const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('hex');

async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export type CreateLinkResult =
  | { kind: 'ok'; token: string; expiresAt: Date }
  | { kind: 'not_found' }
  | { kind: 'not_approved' };

// Sirf internally APPROVED approval client ko bheja ja sakta hai. Naya link purane khule link ko band kar deta hai.
export async function createClientLink(
  agencyId: string,
  userId: string,
  approvalId: string,
): Promise<CreateLinkResult> {
  return withTransaction(async (client): Promise<CreateLinkResult> => {
    const found = await client.query<{ status: string; draftStatus: string | null }>(
      `SELECT a.status, d.status AS "draftStatus"
         FROM "Approval" a
         LEFT JOIN "ContentDraft" d ON d.id = a."draftId" AND d."agencyId" = a."agencyId"
        WHERE a.id = $2 AND a."agencyId" = $1
          FOR UPDATE OF a`,
      [agencyId, approvalId],
    );
    if (!found.rows[0]) return { kind: 'not_found' };
    if (found.rows[0].status !== 'APPROVED' || found.rows[0].draftStatus !== 'APPROVED') {
      return { kind: 'not_approved' };
    }

    await client.query(
      `UPDATE "ClientReviewLink" SET "revokedAt" = now()
        WHERE "agencyId" = $1 AND "approvalId" = $2 AND "decidedAt" IS NULL AND "revokedAt" IS NULL`,
      [agencyId, approvalId],
    );

    const token = newToken();
    const expiresAt = new Date(Date.now() + LINK_TTL_MS);
    await client.query(
      `INSERT INTO "ClientReviewLink" ("agencyId", "approvalId", "tokenHash", "createdByUserId", "expiresAt")
       VALUES ($1, $2, $3, $4, $5)`,
      [agencyId, approvalId, hashToken(token), userId, expiresAt],
    );
    await client.query(
      `INSERT INTO "ApprovalEvent" ("agencyId", "approvalId", "actorUserId", action)
       VALUES ($1, $2, $3, 'SENT_TO_CLIENT')`,
      [agencyId, approvalId, userId],
    );
    return { kind: 'ok', token, expiresAt };
  });
}

export async function revokeClientLink(agencyId: string, approvalId: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE "ClientReviewLink" SET "revokedAt" = now()
      WHERE "agencyId" = $1 AND "approvalId" = $2 AND "decidedAt" IS NULL AND "revokedAt" IS NULL`,
    [agencyId, approvalId],
  );
  return (result.rowCount ?? 0) > 0;
}

export interface ClientReviewState {
  status: 'NONE' | 'WAITING' | 'EXPIRED' | 'APPROVED' | 'CHANGES_REQUESTED';
  expiresAt: Date | null;
  decidedAt: Date | null;
  comment: string | null;
}

// Agency ke liye: is approval ka client-review abhi kis haal mein hai
export async function getClientReviewState(agencyId: string, approvalId: string): Promise<ClientReviewState> {
  const { rows } = await pool.query<{
    expiresAt: Date;
    decision: 'APPROVED' | 'CHANGES_REQUESTED' | null;
    decidedAt: Date | null;
    decisionComment: string | null;
    revokedAt: Date | null;
    expired: boolean;
  }>(
    `SELECT "expiresAt", decision, "decidedAt", "decisionComment", "revokedAt", ("expiresAt" <= now()) AS expired
       FROM "ClientReviewLink"
      WHERE "agencyId" = $1 AND "approvalId" = $2
      ORDER BY "createdAt" DESC LIMIT 1`,
    [agencyId, approvalId],
  );
  const row = rows[0];
  if (!row) return { status: 'NONE', expiresAt: null, decidedAt: null, comment: null };
  if (row.decision) {
    return { status: row.decision, expiresAt: row.expiresAt, decidedAt: row.decidedAt, comment: row.decisionComment };
  }
  if (row.revokedAt) return { status: 'NONE', expiresAt: null, decidedAt: null, comment: null };
  return {
    status: row.expired ? 'EXPIRED' : 'WAITING',
    expiresAt: row.expiresAt,
    decidedAt: null,
    comment: null,
  };
}

export interface PublicReview {
  agencyName: string;
  clientName: string;
  title: string;
  contentType: string;
  body: string;
  expiresAt: Date;
  decision: 'APPROVED' | 'CHANGES_REQUESTED' | null;
}

// Bina login: token hi pass hai. Band ya expire link par null (decide ho chuka link "dhanyavaad" dikhane ke liye milta hai)
export async function getReviewByToken(token: string): Promise<PublicReview | null> {
  const { rows } = await pool.query<PublicReview>(
    `SELECT ag.name AS "agencyName", c.name AS "clientName", ap.title, ap."contentType", ap.body,
            l."expiresAt", l.decision
       FROM "ClientReviewLink" l
       JOIN "Approval" ap ON ap.id = l."approvalId" AND ap."agencyId" = l."agencyId"
       JOIN "Client" c ON c.id = ap."clientId" AND c."agencyId" = ap."agencyId"
       JOIN "Agency" ag ON ag.id = l."agencyId"
      WHERE l."tokenHash" = $1 AND l."revokedAt" IS NULL
        AND (l."decidedAt" IS NOT NULL OR l."expiresAt" > now())`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export type ClientAction = 'APPROVE' | 'REQUEST_CHANGES';
export type ClientDecisionResult =
  | { kind: 'ok'; agencyId: string; approvalId: string }
  | { kind: 'invalid' }
  | { kind: 'already' };

export async function decideByToken(input: {
  token: string;
  action: ClientAction;
  comment: string | null;
  reviewerName: string | null;
}): Promise<ClientDecisionResult> {
  const { token, action, comment, reviewerName } = input;
  return withTransaction(async (client): Promise<ClientDecisionResult> => {
    const found = await client.query<{ id: string; agencyId: string; approvalId: string; decidedAt: Date | null }>(
      `SELECT id, "agencyId", "approvalId", "decidedAt" FROM "ClientReviewLink"
        WHERE "tokenHash" = $1 AND "revokedAt" IS NULL
          AND ("decidedAt" IS NOT NULL OR "expiresAt" > now())
        FOR UPDATE`,
      [hashToken(token)],
    );
    const link = found.rows[0];
    if (!link) return { kind: 'invalid' };
    if (link.decidedAt) return { kind: 'already' };

    const decision = action === 'APPROVE' ? 'APPROVED' : 'CHANGES_REQUESTED';
    await client.query(
      `UPDATE "ClientReviewLink"
          SET decision = $2, "decisionComment" = $3, "decidedAt" = now()
        WHERE id = $1`,
      [link.id, decision, comment],
    );
    await client.query(
      `INSERT INTO "ApprovalEvent" ("agencyId", "approvalId", "actorUserId", "actorLabel", action, comment)
       VALUES ($1, $2, NULL, $3, $4, $5)`,
      [
        link.agencyId,
        link.approvalId,
        reviewerName ? `Client: ${reviewerName}` : 'Client (via link)',
        action === 'APPROVE' ? 'CLIENT_APPROVED' : 'CLIENT_CHANGES_REQUESTED',
        comment,
      ],
    );
    if (action === 'REQUEST_CHANGES') {
      await client.query(
        `UPDATE "ContentDraft" SET status = 'DRAFT', "updatedAt" = now()
          WHERE "agencyId" = $1 AND status = 'APPROVED'
            AND id = (SELECT "draftId" FROM "Approval" WHERE id = $2 AND "agencyId" = $1)`,
        [link.agencyId, link.approvalId],
      );
    }
    return { kind: 'ok', agencyId: link.agencyId, approvalId: link.approvalId };
  });
}
