import type { Request, Response } from 'express';
import { listNotifications } from './notifications.model.js';

export async function notifications(req: Request, res: Response) {
  try {
    const data = await listNotifications(
      req.agencyId as string,
      req.userId as string,
      req.role as string,
    );
    res.json({ data });
  } catch (err) {
    console.error('notifications failed', err);
    res.status(500).json({ error: { message: 'Could not load notifications' } });
  }
}
