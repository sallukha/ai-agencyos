import type { Request, Response } from 'express';
import { getOverview } from './overview.model.js';

export async function overview(req: Request, res: Response) {
  try {
    const data = await getOverview(req.agencyId as string);
    res.json({ data });
  } catch (err) {
    console.error('overview failed', err);
    res.status(500).json({ error: { message: 'Could not load overview' } });
  }
}
