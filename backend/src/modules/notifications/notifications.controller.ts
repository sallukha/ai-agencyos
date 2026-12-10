import type { Request, Response } from 'express';
import type { AgencyRole } from '../../middleware/agency.js';
import { listNotifications } from './notifications.model.js';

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
