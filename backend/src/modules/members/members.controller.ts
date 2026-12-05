import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { addMember, changeRole, listMembers, removeMember } from './members.model.js';

declare global {
  namespace Express {
    interface Request {
      agencyId?: string;
    }
  }
}

const roleSchema = z.enum(['ADMIN', 'EDITOR', 'APPROVER', 'VIEWER']);
const addSchema = z.object({ email: z.string().trim().email().max(254), role: roleSchema });
const changeSchema = z.object({ role: roleSchema });

const invalid = (res: Response, error: z.ZodError) =>
  res.status(400).json({ error: { message: 'Please check the submitted fields.', fields: error.flatten().fieldErrors } });
const notFound = (res: Response) => res.status(404).json({ error: { message: 'Member not found or cannot be changed.' } });

export async function list(req: Request, res: Response, next: NextFunction) {
  try { return res.json({ data: { members: await listMembers(req.agencyId!) } }); }
  catch (error) { return next(error); }
}

export async function add(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = addSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const result = await addMember(req.agencyId!, parsed.data.email.toLowerCase(), parsed.data.role);
    if (result === 'no-user') return res.status(404).json({ error: { message: 'No account with this email. Ask them to sign up first.' } });
    if (result === 'exists') return res.status(409).json({ error: { message: 'This user is already a member.' } });
    return res.status(201).json({ data: { message: 'Member added.' } });
  } catch (error) { return next(error); }
}

export async function change(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = changeSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    if (!(await changeRole(req.agencyId!, String(req.params.userId), parsed.data.role))) return notFound(res);
    return res.json({ data: { message: 'Role updated.' } });
  } catch (error) { return next(error); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    if (!(await removeMember(req.agencyId!, String(req.params.userId)))) return notFound(res);
    return res.json({ data: { message: 'Member removed.' } });
  } catch (error) { return next(error); }
}