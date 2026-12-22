import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { recordResult, sendToIntegration, smtpConfigured } from '../../integrations/notify.js';
import {
  EVENTS,
  getIntegrationRow,
  getUserEmail,
  listIntegrations,
  removeIntegration,
  saveIntegration,
  type IntegrationType,
} from './integrations.model.js';

const typeSchema = z.enum(['SLACK', 'EMAIL']);

// Sirf Slack ka asli webhook: koi aur URL nahi (server us par request bhejta hai, isliye).
const webhookSchema = z
  .string()
  .trim()
  .max(300)
  .regex(/^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9_\-/]+$/);

const saveSchema = z
  .object({
    enabled: z.boolean().optional(),
    events: z.array(z.enum(EVENTS)).min(1).max(EVENTS.length).optional(),
    webhookUrl: webhookSchema.optional(),
  })
  .strict();

const badType = (res: Response) => res.status(404).json({ error: { message: 'Unknown integration.' } });

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const integrations = await listIntegrations(req.agencyId!);
    return res.json({ data: { integrations, smtpConfigured: smtpConfigured() } });
  } catch (error) {
    return next(error);
  }
}

export async function save(req: Request, res: Response, next: NextFunction) {
  try {
    const type = typeSchema.safeParse(req.params.type);
    if (!type.success) return badType(res);
    const parsed = saveSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: { message: 'Invalid settings. Slack needs a webhook link that starts with https://hooks.slack.com/services/' },
      });
    }
    if (type.data === 'EMAIL' && parsed.data.webhookUrl) {
      return res.status(400).json({ error: { message: 'Email does not use a webhook.' } });
    }
    const result = await saveIntegration(req.agencyId!, type.data, parsed.data);
    if (result.kind === 'need_webhook') {
      return res.status(400).json({ error: { message: 'Paste your Slack webhook link to connect Slack.' } });
    }
    const integrations = await listIntegrations(req.agencyId!);
    return res.json({ data: { integrations, smtpConfigured: smtpConfigured() } });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const type = typeSchema.safeParse(req.params.type);
    if (!type.success) return badType(res);
    await removeIntegration(req.agencyId!, type.data);
    const integrations = await listIntegrations(req.agencyId!);
    return res.json({ data: { integrations, smtpConfigured: smtpConfigured() } });
  } catch (error) {
    return next(error);
  }
}

export async function test(req: Request, res: Response, next: NextFunction) {
  try {
    const parsedType = typeSchema.safeParse(req.params.type);
    if (!parsedType.success) return badType(res);
    const type: IntegrationType = parsedType.data;
    const agencyId = req.agencyId!;
    const row = await getIntegrationRow(agencyId, type);
    if (!row) return res.status(404).json({ error: { message: 'Connect this integration first.' } });

    // Test email sirf test karne wale ko jati hai, poori team ko nahi.
    const email = type === 'EMAIL' ? await getUserEmail(req.userId!) : null;
    const result = await sendToIntegration(
      agencyId,
      row,
      { headline: 'Test message from Postwells', detail: 'If you can read this, your integration works.', path: '/integrations' },
      email ? [email] : undefined,
    );
    await recordResult(row.id, result);
    return res.json({ data: result });
  } catch (error) {
    return next(error);
  }
}
