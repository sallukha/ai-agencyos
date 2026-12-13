import { pool } from '../../database/pool.js';

export interface NotificationRow {
  type: 'REVIEW_NEEDED' | 'CHANGES_REQUESTED' | 'CLIENT_APPROVED' | 'CLIENT_CHANGES_REQUESTED';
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
       UNION ALL
       SELECT CASE l.decision WHEN 'APPROVED' THEN 'CLIENT_APPROVED' ELSE 'CLIENT_CHANGES_REQUESTED' END,
              a.id,
              a.title,
              cl.name,
              l."decidedAt"
         FROM "ClientReviewLink" l
         JOIN "Approval" a ON a.id = l."approvalId" AND a."agencyId" = l."agencyId"
         JOIN "Client" cl ON cl.id = a."clientId" AND cl."agencyId" = a."agencyId"
        WHERE l."agencyId" = $1
          AND l."decidedAt" > now() - interval '7 days'
          AND NOT EXISTS (
            SELECT 1 FROM "ClientReviewLink" l2
             WHERE l2."approvalId" = l."approvalId" AND l2."decidedAt" > l."decidedAt"
          )
          AND (l."createdByUserId" = $2 OR a."submittedByUserId" = $2 OR $4::boolean)
          AND (
            l.decision = 'APPROVED'
            OR NOT EXISTS (
              SELECT 1 FROM "Approval" n
               WHERE n."agencyId" = a."agencyId"
                 AND n."draftId" = a."draftId"
                 AND n."createdAt" > l."decidedAt"
            )
          )
     ) t
     ORDER BY "happenedAt" DESC
     LIMIT 20`,
    [agencyId, userId, canReview, isOwner],
  );

  const rows = res.rows as NotificationRow[];
  const keyed = rows.map((row) => ({
    ...row,
    key: `${row.type}:${row.approvalId}:${new Date(row.happenedAt).getTime()}`,
  }));
  const readRes = keyed.length
    ? await pool.query<{ notificationKey: string }>(
        `SELECT "notificationKey" FROM "NotificationRead"
          WHERE "userId" = $1 AND "agencyId" = $2 AND "notificationKey" = ANY($3::text[])`,
        [userId, agencyId, keyed.map((item) => item.key)],
      )
    : { rows: [] as { notificationKey: string }[] };
  const readKeys = new Set(readRes.rows.map((r) => r.notificationKey));
  const items = keyed.map((item) => ({ ...item, read: readKeys.has(item.key) }));
  return { count: items.filter((item) => !item.read).length, items };
}

export async function markNotificationsRead(agencyId: string, userId: string, keys: string[]) {
  await pool.query(
    `INSERT INTO "NotificationRead" ("userId", "agencyId", "notificationKey")
     SELECT $1, $2, k FROM unnest($3::text[]) AS k
     ON CONFLICT DO NOTHING`,
    [userId, agencyId, keys],
  );
  // Purane read rows saaf (30 din se purane)
  await pool.query(`DELETE FROM "NotificationRead" WHERE "userId" = $1 AND "readAt" < now() - interval '30 days'`, [userId]);
}
