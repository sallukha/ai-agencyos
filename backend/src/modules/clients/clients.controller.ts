import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { archiveClient, createClient, findClient, listClients, updateClient } from './clients.model.js';

const text = (max: number) => z.string().trim().max(max);
const website = z.string().trim().url().max(300).regex(/^https?:\/\//i);

const createSchema = z.object({
  name: z.string().trim().min(2).max(180),
  industry: text(120).optional(),
  website: website.optional(),
  description: text(2000).optional(),
  brandVoice: text(2000).optional(),
  services: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  targetAudience: text(1000).optional(),
  location: text(120).optional(),
  status: z.enum(['ACTIVE', 'ONBOARDING', 'PAUSED']).optional(),
});
const updateSchema = createSchema.partial();

const invalid = (res: Response, error: z.ZodError) =>
  res.status(400).json({ error: { message: 'Please check the submitted fields.', fields: error.flatten().fieldErrors } });
const notFound = (res: Response) => res.status(404).json({ error: { message: 'Client not found.' } });

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const includeArchived = req.query.includeArchived === 'true';
    return res.json({ data: { clients: await listClients(req.agencyId!, includeArchived) } });
  } catch (error) { return next(error); }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const client = await findClient(req.agencyId!, String(req.params.clientId));
    if (!client) return notFound(res);
    return res.json({ data: { client } });
  } catch (error) { return next(error); }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const client = await createClient(req.agencyId!, req.userId!, parsed.data);
    return res.status(201).json({ data: { client } });
  } catch (error) { return next(error); }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const client = await updateClient(req.agencyId!, String(req.params.clientId), parsed.data);
    if (!client) return notFound(res);
    return res.json({ data: { client } });
  } catch (error) { return next(error); }
}

export async function archive(req: Request, res: Response, next: NextFunction) {
  try {
    if (!(await archiveClient(req.agencyId!, String(req.params.clientId)))) return notFound(res);
    return res.json({ data: { message: 'Client archived.' } });
  } catch (error) { return next(error); }
}