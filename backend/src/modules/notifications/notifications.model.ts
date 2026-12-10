import { pool } from '../../database/pool.js';

export interface NotificationRow {
  type: 'REVIEW_NEEDED' | 'CHANGES_REQUESTED';
  approvalId: string;
  title: string;
  clientName: string;
  happenedAt: string;
}

export async function listNotifications(agencyId: string, userId: string, roles: string[]) {
  const canReview = roles.some((role) => ['OWNER', 'ADMIN', 'APPROVER'].includes(role));
  const isOwner = roles.includes('OWNER');

  const res = await pool.query(
    `SELECT * FROM (
       SELECT 'REVIEW_NEEDED' AS type,
              a.id AS "approvalId",
              a.title,
              cl.name AS "clientName",
              a."createdAt" AS "happenedAt"
         FROM "Approval" a
         JOIN "Client" cl ON cl.id = a."clientId" AND cl."agencyId" = a."agencyId"
        WHERE a."agencyId" = $1
          AND $3::boolean
          AND a.status = 'PENDING'
          AND (a."submittedByUserId" <> $2 OR $4::boolean)
       UNION ALL
       SELECT 'CHANGES_REQUESTED',
              a.id,
              a.title,
              cl.name,
              a."decidedAt"
         FROM "Approval" a
         JOIN "Client" cl ON cl.id = a."clientId" AND cl."agencyId" = a."agencyId"
        WHERE a."agencyId" = $1
          AND a."submittedByUserId" = $2
          AND a.status = 'CHANGES_REQUESTED'
          AND a."decidedAt" > now() - interval '7 days'
          AND EXISTS (
            SELECT 1 FROM "ContentDraft" d
             WHERE d.id = a."draftId" AND d."agencyId" = a."agencyId" AND d."archivedAt" IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM "Approval" n
             WHERE n."agencyId" = a."agencyId"
               AND n."draftId" = a."draftId"
               AND n."createdAt" > a."createdAt"
          )
     ) t
     ORDER BY "happenedAt" DESC
     LIMIT 20`,
    [agencyId, userId, canReview, isOwner],
  );

  return { count: res.rows.length, items: res.rows as NotificationRow[] };
}
