import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { createAgencyWithOwner, findAgency, updateAgency } from './agencies.model.js';

const createSchema = z.object({ name: z.string().trim().min(2).max(160) });
const updateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  website: z.string().trim().url().max(300).regex(/^https?:\/\//i).optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
});

const invalid = (res: Response, error: z.ZodError) =>
  res.status(400).json({ error: { message: 'Please check the submitted fields.', fields: error.flatten().fieldErrors } });

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const agency = await createAgencyWithOwner(parsed.data.name, req.userId!);
    return res.status(201).json({ data: { agency, role: 'OWNER' } });
  } catch (error) { return next(error); }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const agencyRequest = req as Request & { agencyId: string; role: string };
    return res.json({ data: { agency: await findAgency(agencyRequest.agencyId), role: agencyRequest.role } });
  } catch (error) { return next(error); }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    return res.json({ data: { agency: await updateAgency((req as Request & { agencyId: string }).agencyId, parsed.data) } });
  } catch (error) { return next(error); }
}