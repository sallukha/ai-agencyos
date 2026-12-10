import { pool } from '../../database/pool.js';

export async function getAnalytics(agencyId: string, days: number) {
  const totalsRes = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM "ContentDraft"
         WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2))::int AS "draftsCreated",
       (SELECT COUNT(*) FROM "Approval"
         WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2))::int AS "approvalsSubmitted",
       (SELECT COUNT(*) FROM "Approval"
         WHERE "agencyId" = $1 AND status = 'APPROVED'
           AND "decidedAt" >= now() - make_interval(days => $2))::int AS "approvalsApproved",
       (SELECT ROUND(AVG(EXTRACT(EPOCH FROM ("decidedAt" - "createdAt")) / 3600)::numeric, 1)::float
          FROM "Approval"
         WHERE "agencyId" = $1 AND "decidedAt" IS NOT NULL
           AND "decidedAt" >= now() - make_interval(days => $2)) AS "avgTurnaroundHours",
       (SELECT COUNT(*) FROM "AgentRun"
         WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2))::int AS "runsTotal",
       (SELECT COUNT(*) FROM "AgentRun"
         WHERE "agencyId" = $1 AND status = 'SUCCEEDED'
           AND "createdAt" >= now() - make_interval(days => $2))::int AS "runsSucceeded",
       (SELECT COUNT(*) FROM "AgentRun"
         WHERE "agencyId" = $1 AND status = 'FAILED'
           AND "createdAt" >= now() - make_interval(days => $2))::int AS "runsFailed",
       (
         COALESCE((SELECT SUM(COALESCE("inputTokens", 0) + COALESCE("outputTokens", 0)) FROM "ContentDraft"
                    WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2)), 0)
         +
         COALESCE((SELECT SUM("inputTokens" + "outputTokens") FROM "AgentRun"
                    WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2)), 0)
       )::bigint::float AS "tokensUsed"`,
    [agencyId, days],
  );

  const byDayRes = await pool.query(
    `SELECT to_char(d, 'DD Mon') AS day,
       (SELECT COUNT(*) FROM "ContentDraft" c
         WHERE c."agencyId" = $1 AND c."createdAt"::date = d::date)::int AS drafts,
       (SELECT COUNT(*) FROM "Approval" a
         WHERE a."agencyId" = $1 AND a.status = 'APPROVED' AND a."decidedAt"::date = d::date)::int AS approved,
       (SELECT COUNT(*) FROM "AgentRun" r
         WHERE r."agencyId" = $1 AND r.status = 'SUCCEEDED' AND r."finishedAt"::date = d::date)::int AS runs
     FROM generate_series((current_date - ($2::int - 1))::timestamp, current_date::timestamp, interval '1 day') AS d
     ORDER BY d`,
    [agencyId, days],
  );

  const typeRes = await pool.query(
    `SELECT "contentType" AS type, COUNT(*)::int AS count
       FROM "ContentDraft"
      WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2)
      GROUP BY "contentType"
      ORDER BY count DESC`,
    [agencyId, days],
  );

  const statusRes = await pool.query(
    `SELECT status, COUNT(*)::int AS count
       FROM "Approval"
      WHERE "agencyId" = $1 AND "createdAt" >= now() - make_interval(days => $2)
      GROUP BY status
      ORDER BY count DESC`,
    [agencyId, days],
  );

  const clientRes = await pool.query(
    `SELECT cl.id, cl.name,
            COUNT(c.id)::int AS drafts,
            (SELECT COUNT(*) FROM "Approval" a
              WHERE a."clientId" = cl.id AND a."agencyId" = cl."agencyId" AND a.status = 'APPROVED'
                AND a."decidedAt" >= now() - make_interval(days => $2))::int AS approved
       FROM "Client" cl
       LEFT JOIN "ContentDraft" c
         ON c."clientId" = cl.id AND c."agencyId" = cl."agencyId"
        AND c."createdAt" >= now() - make_interval(days => $2)
      WHERE cl."agencyId" = $1 AND cl.status = 'ACTIVE'
      GROUP BY cl.id, cl.name, cl."agencyId"
      ORDER BY drafts DESC, cl.name ASC
      LIMIT 8`,
    [agencyId, days],
  );

  const agentRes = await pool.query(
    `SELECT ag.id, ag.name,
            COUNT(r.id)::int AS runs,
            COUNT(r.id) FILTER (WHERE r.status = 'SUCCEEDED')::int AS succeeded,
            COALESCE(SUM(r."inputTokens" + r."outputTokens"), 0)::bigint::float AS tokens
       FROM "Agent" ag
       LEFT JOIN "AgentRun" r
         ON r."agentId" = ag.id AND r."agencyId" = ag."agencyId"
        AND r."createdAt" >= now() - make_interval(days => $2)
      WHERE ag."agencyId" = $1 AND ag."archivedAt" IS NULL
      GROUP BY ag.id, ag.name
      ORDER BY runs DESC, ag.name ASC`,
    [agencyId, days],
  );

  return {
    days,
    totals: totalsRes.rows[0],
    byDay: byDayRes.rows,
    draftsByType: typeRes.rows,
    approvalsByStatus: statusRes.rows,
    topClients: clientRes.rows,
    agents: agentRes.rows,
  };
}
