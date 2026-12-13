import type { Request, Response } from 'express';
import { z } from 'zod';
import type { AgencyRole } from '../../middleware/agency.js';
import { listNotifications, markNotificationsRead } from './notifications.model.js';

const readSchema = z.object({ keys: z.array(z.string().min(1).max(200)).min(1).max(50) });

export async function notifications(req: Request, res: Response) {
  try {
    const data = await listNotifications(
      req.agencyId as string,
      req.userId as string,
      [req.role, req.tempRole].filter(
        (role): role is AgencyRole => role !== undefined,
      ),
    );
    res.json({ data });
  } catch (err) {
    console.error('notifications failed', err);
    res.status(500).json({ error: { message: 'Could not load notifications' } });
  }
}

export async function markRead(req: Request, res: Response) {
  const parsed = readSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { message: 'Invalid request.' } });
    return;
  }
  try {
    await markNotificationsRead(req.agencyId as string, req.userId as string, parsed.data.keys);
    res.json({ data: { ok: true } });
  } catch (err) {
    console.error('mark notifications read failed', err);
    res.status(500).json({ error: { message: 'Could not update notifications' } });
  }
}
