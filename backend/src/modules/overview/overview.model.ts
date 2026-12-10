import { pool } from '../../database/pool.js';

export interface OverviewCounts {
  clients: number;
  documentsReady: number;
  drafts: number;
  pendingApprovals: number;
  activeAgents: number;
  runsSucceeded: number;
}

export interface ActivityDay {
  day: string;
  runs: number;
  drafts: number;
}

export interface ActivityItem {
  category: 'content' | 'approval' | 'agent';
  title: string;
  description: string;
  clientId: string;
  happenedAt: string;
}

export interface RecentClient {
  id: string;
  name: string;
  industry: string | null;
  drafts: number;
  lastActivityAt: string;
}

export async function getOverview(agencyId: string) {
  const countsRes = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM "Client" WHERE "agencyId" = $1 AND status = 'ACTIVE')::int AS clients,
       (SELECT COUNT(*) FROM "Document" WHERE "agencyId" = $1 AND status = 'READY')::int AS "documentsReady",
       (SELECT COUNT(*) FROM "ContentDraft" WHERE "agencyId" = $1 AND "archivedAt" IS NULL)::int AS drafts,
       (SELECT COUNT(*) FROM "Approval" WHERE "agencyId" = $1 AND status = 'PENDING')::int AS "pendingApprovals",
       (SELECT COUNT(*) FROM "Agent" WHERE "agencyId" = $1 AND status = 'ACTIVE' AND "archivedAt" IS NULL)::int AS "activeAgents",
       (SELECT COUNT(*) FROM "AgentRun" WHERE "agencyId" = $1 AND status = 'SUCCEEDED')::int AS "runsSucceeded"`,
    [agencyId],
  );

  const activityRes = await pool.query(
    `SELECT to_char(d, 'Dy') AS day,
       (SELECT COUNT(*) FROM "AgentRun" r
         WHERE r."agencyId" = $1 AND r.status = 'SUCCEEDED' AND r."finishedAt"::date = d::date)::int AS runs,
       (SELECT COUNT(*) FROM "ContentDraft" c
         WHERE c."agencyId" = $1 AND c."createdAt"::date = d::date)::int AS drafts
     FROM generate_series((current_date - 6)::timestamp, current_date::timestamp, interval '1 day') AS d
     ORDER BY d`,
    [agencyId],
  );

  const recentRes = await pool.query(
    `SELECT * FROM (
       SELECT 'content' AS category,
              'Draft created: ' || c.title AS title,
              cl.name AS description,
              c."clientId" AS "clientId",
              c."createdAt" AS "happenedAt"
         FROM "ContentDraft" c
         JOIN "Client" cl ON cl.id = c."clientId" AND cl."agencyId" = c."agencyId"
        WHERE c."agencyId" = $1
       UNION ALL
       SELECT 'approval',
              CASE a.status
                WHEN 'PENDING' THEN 'Sent for approval: '
                ELSE 'Approval ' || lower(replace(a.status, '_', ' ')) || ': '
              END || a.title,
              cl.name,
              a."clientId",
              COALESCE(a."decidedAt", a."createdAt")
         FROM "Approval" a
         JOIN "Client" cl ON cl.id = a."clientId" AND cl."agencyId" = a."agencyId"
        WHERE a."agencyId" = $1
       UNION ALL
       SELECT 'agent',
              ag.name || ' run ' || lower(r.status),
              cl.name,
              r."clientId",
              COALESCE(r."finishedAt", r."createdAt")
         FROM "AgentRun" r
         JOIN "Agent" ag ON ag.id = r."agentId" AND ag."agencyId" = r."agencyId"
         JOIN "Client" cl ON cl.id = r."clientId" AND cl."agencyId" = r."agencyId"
        WHERE r."agencyId" = $1
     ) t
     ORDER BY "happenedAt" DESC
     LIMIT 8`,
    [agencyId],
  );

  const clientsRes = await pool.query(
    `SELECT c.id, c.name, c.industry,
            (SELECT COUNT(*) FROM "ContentDraft" d
              WHERE d."clientId" = c.id AND d."agencyId" = c."agencyId" AND d."archivedAt" IS NULL)::int AS drafts,
            COALESCE(
              (SELECT MAX(d."updatedAt") FROM "ContentDraft" d
                WHERE d."clientId" = c.id AND d."agencyId" = c."agencyId"),
              c."updatedAt"
            ) AS "lastActivityAt"
       FROM "Client" c
      WHERE c."agencyId" = $1 AND c.status = 'ACTIVE'
      ORDER BY c."createdAt" DESC
      LIMIT 6`,
    [agencyId],
  );

  return {
    counts: countsRes.rows[0] as OverviewCounts,
    activity7d: activityRes.rows as ActivityDay[],
    recentActivity: recentRes.rows as ActivityItem[],
    recentClients: clientsRes.rows as RecentClient[],
  };
}
