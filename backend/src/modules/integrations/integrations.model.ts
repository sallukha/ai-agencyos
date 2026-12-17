import { pool } from '../../database/pool.js';
import { encryptSecret } from '../../integrations/crypto.js';
import type { IntegrationRow } from '../../integrations/notify.js';

export type IntegrationType = 'SLACK' | 'EMAIL';
export const EVENTS = ['APPROVAL_SUBMITTED', 'APPROVAL_DECIDED', 'CLIENT_DECIDED'] as const;
export type IntegrationEvent = (typeof EVENTS)[number];

export interface IntegrationView {
  type: IntegrationType;
  connected: boolean;
  enabled: boolean;
  events: string[];
  lastStatus: string | null;
  lastError: string | null;
  lastSentAt: Date | null;
}

// Webhook yahan kabhi wapas nahi jata, sirf "connected" ka haal.
export async function listIntegrations(agencyId: string): Promise<IntegrationView[]> {
  const { rows } = await pool.query<Omit<IntegrationView, 'connected'>>(
    `SELECT type, enabled, events, "lastStatus", "lastError", "lastSentAt"
       FROM "Integration" WHERE "agencyId" = $1`,
    [agencyId],
  );
  return (['SLACK', 'EMAIL'] as const).map((type) => {
    const row = rows.find((r) => r.type === type);
    return row
      ? { ...row, connected: true }
      : { type, connected: false, enabled: false, events: [...EVENTS], lastStatus: null, lastError: null, lastSentAt: null };
  });
}

export type SaveResult = { kind: 'ok' } | { kind: 'need_webhook' };

export async function saveIntegration(
  agencyId: string,
  type: IntegrationType,
  input: { enabled?: boolean; events?: string[]; webhookUrl?: string },
): Promise<SaveResult> {
  if (type === 'SLACK' && !input.webhookUrl) {
    const existing = await pool.query(
      `SELECT 1 FROM "Integration" WHERE "agencyId" = $1 AND type = 'SLACK' AND "secretEncrypted" IS NOT NULL`,
      [agencyId],
    );
    if (existing.rowCount === 0) return { kind: 'need_webhook' };
  }
  const secret = input.webhookUrl ? encryptSecret(input.webhookUrl) : null;
  await pool.query(
    `INSERT INTO "Integration" ("agencyId", type, enabled, events, "secretEncrypted")
     VALUES ($1, $2, COALESCE($3::boolean, true),
             COALESCE($4::text[], ARRAY['APPROVAL_SUBMITTED','APPROVAL_DECIDED','CLIENT_DECIDED']),
             $5)
     ON CONFLICT ("agencyId", type) DO UPDATE SET
       enabled = COALESCE($3::boolean, "Integration".enabled),
       events = COALESCE($4::text[], "Integration".events),
       "secretEncrypted" = COALESCE($5, "Integration"."secretEncrypted"),
       "updatedAt" = now()`,
    [agencyId, type, input.enabled ?? null, input.events ?? null, secret],
  );
  return { kind: 'ok' };
}

export async function removeIntegration(agencyId: string, type: IntegrationType): Promise<boolean> {
  const res = await pool.query(`DELETE FROM "Integration" WHERE "agencyId" = $1 AND type = $2`, [agencyId, type]);
  return (res.rowCount ?? 0) > 0;
}

export async function getIntegrationRow(agencyId: string, type: IntegrationType): Promise<IntegrationRow | null> {
  const { rows } = await pool.query<IntegrationRow>(
    `SELECT id, type, "secretEncrypted" FROM "Integration" WHERE "agencyId" = $1 AND type = $2`,
    [agencyId, type],
  );
  return rows[0] ?? null;
}

export async function getUserEmail(userId: string): Promise<string | null> {
  const { rows } = await pool.query<{ email: string }>(`SELECT email FROM "User" WHERE id = $1`, [userId]);
  return rows[0]?.email ?? null;
}
