import { pool } from '../database/pool.js';
import { decryptSecret } from './crypto.js';
import { appUrl, sendMail } from './email/mailer.js';

export type NotifyEvent = 'APPROVAL_SUBMITTED' | 'APPROVAL_DECIDED' | 'CLIENT_DECIDED';
export interface NotifyMessage {
  headline: string;
  detail?: string;
  path?: string; // jaise '/approvals'
}
export interface IntegrationRow {
  id: string;
  type: 'SLACK' | 'EMAIL';
  secretEncrypted: string | null;
}
export interface SendResult {
  ok: boolean;
  error?: string;
}

export const smtpConfigured = () => Boolean(process.env.SMTP_HOST?.trim());

const clean = (value: string, max: number) => value.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
const slackEscape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function postSlack(webhook: string, msg: NotifyMessage, link: string): Promise<SendResult> {
  const text = [
    `*${slackEscape(clean(msg.headline, 200))}*`,
    msg.detail ? slackEscape(clean(msg.detail, 500)) : null,
    `<${link}|Open in Postwells>`,
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
      redirect: 'error', // redirect par kisi aur jagah request na jaye
    });
    return res.ok ? { ok: true } : { ok: false, error: `Slack returned an error (${res.status}).` };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    return { ok: false, error: timedOut ? 'Slack did not respond in time.' : 'Could not reach Slack.' };
  } finally {
    clearTimeout(timer);
  }
}

async function adminEmails(agencyId: string): Promise<string[]> {
  const { rows } = await pool.query<{ email: string }>(
    `SELECT u.email
       FROM "AgencyMember" m
       JOIN "User" u ON u.id = m."userId"
      WHERE m."agencyId" = $1 AND m.status = 'ACTIVE' AND m.role IN ('OWNER', 'ADMIN')
      LIMIT 20`,
    [agencyId],
  );
  return rows.map((r) => r.email);
}

async function sendEmails(recipients: string[], msg: NotifyMessage, link: string): Promise<SendResult> {
  if (!smtpConfigured()) return { ok: false, error: 'SMTP is not configured on the server.' };
  if (recipients.length === 0) return { ok: false, error: 'No recipients found.' };
  try {
    for (const to of recipients) {
      await sendMail({
        to,
        subject: clean(msg.headline, 150),
        text: `${msg.detail ? clean(msg.detail, 500) + '\n\n' : ''}Open in Postwells: ${link}`,
      });
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Email could not be sent.' };
  }
}

export async function sendToIntegration(
  agencyId: string,
  row: IntegrationRow,
  msg: NotifyMessage,
  recipientsOverride?: string[],
): Promise<SendResult> {
  const link = `${appUrl()}${msg.path ?? '/approvals'}`;
  if (row.type === 'SLACK') {
    if (!row.secretEncrypted) return { ok: false, error: 'Slack webhook is not set.' };
    let webhook: string;
    try {
      webhook = decryptSecret(row.secretEncrypted);
    } catch {
      return { ok: false, error: 'Saved webhook could not be read. Please reconnect Slack.' };
    }
    return postSlack(webhook, msg, link);
  }
  return sendEmails(recipientsOverride ?? (await adminEmails(agencyId)), msg, link);
}

export async function recordResult(id: string, result: SendResult) {
  await pool.query(
    `UPDATE "Integration"
        SET "lastStatus" = $2, "lastError" = $3, "lastSentAt" = now()
      WHERE id = $1`,
    [id, result.ok ? 'OK' : 'FAILED', result.ok ? null : (result.error ?? 'Unknown error').slice(0, 200)],
  );
}

// Asli kaam (approve, submit...) kabhi na rukhe: yeh function kabhi throw nahi karta.
export async function notifyAgency(agencyId: string, event: NotifyEvent, msg: NotifyMessage): Promise<void> {
  try {
    const { rows } = await pool.query<IntegrationRow>(
      `SELECT id, type, "secretEncrypted"
         FROM "Integration"
        WHERE "agencyId" = $1 AND enabled AND $2 = ANY(events)`,
      [agencyId, event],
    );
    await Promise.all(
      rows.map(async (row) => {
        const result = await sendToIntegration(agencyId, row, msg);
        await recordResult(row.id, result);
      }),
    );
  } catch (error) {
    console.error('notifyAgency failed:', error instanceof Error ? error.message : 'unknown error');
  }
}

// ---------- Approvals ke liye ready-made alerts ----------

export type ApprovalKind =
  | 'SUBMITTED'
  | 'APPROVED'
  | 'CHANGES_REQUESTED'
  | 'REJECTED'
  | 'CLIENT_APPROVED'
  | 'CLIENT_CHANGES_REQUESTED';

const KIND_INFO: Record<ApprovalKind, { event: NotifyEvent; label: string }> = {
  SUBMITTED: { event: 'APPROVAL_SUBMITTED', label: '⏳ Review needed' },
  APPROVED: { event: 'APPROVAL_DECIDED', label: '✅ Approved' },
  CHANGES_REQUESTED: { event: 'APPROVAL_DECIDED', label: '✏️ Changes requested' },
  REJECTED: { event: 'APPROVAL_DECIDED', label: '⛔ Rejected' },
  CLIENT_APPROVED: { event: 'CLIENT_DECIDED', label: '🎉 Client approved' },
  CLIENT_CHANGES_REQUESTED: { event: 'CLIENT_DECIDED', label: '💬 Client asked for changes' },
};

// Kabhi throw nahi karta: alert fail ho to bhi asli kaam (submit/approve) nahi rukta.
export async function notifyApprovalEvent(
  agencyId: string,
  approvalId: string,
  kind: ApprovalKind,
  opts: { comment?: string | null; actorName?: string | null } = {},
): Promise<void> {
  try {
    const { rows } = await pool.query<{ title: string; clientName: string }>(
      `SELECT a.title, cl.name AS "clientName"
         FROM "Approval" a
         JOIN "Client" cl ON cl.id = a."clientId" AND cl."agencyId" = a."agencyId"
        WHERE a.id = $1 AND a."agencyId" = $2`,
      [approvalId, agencyId],
    );
    const info = rows[0];
    if (!info) return;
    const { event, label } = KIND_INFO[kind];
    const lines = [`Client: ${info.clientName}`];
    if (opts.actorName) lines.push(`From: ${opts.actorName}`);
    if (opts.comment) lines.push(`Comment: ${opts.comment}`);
    await notifyAgency(agencyId, event, {
      headline: `${label}: ${info.title}`,
      detail: lines.join('. '),
      path: '/approvals',
    });
  } catch (error) {
    console.error('notifyApprovalEvent failed:', error instanceof Error ? error.message : 'unknown error');
  }
}
