import type { Request, Response } from 'express';
import { getAnalytics } from './analytics.model.js';

const ALLOWED_DAYS = [7, 30, 90];

export async function analytics(req: Request, res: Response) {
  const raw = Number(req.query.days ?? 30);
  if (!ALLOWED_DAYS.includes(raw)) {
    res.status(400).json({ error: { message: 'days must be 7, 30 or 90' } });
    return;
  }
  try {
    const data = await getAnalytics(req.agencyId as string, raw);
    res.json({ data });
  } catch (err) {
    console.error('analytics failed', err);
    res.status(500).json({ error: { message: 'Could not load analytics' } });
  }
}
