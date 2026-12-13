import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  addMember,
  changeRole,
  grantTempRole,
  listMembers,
  removeMember,
  revokeTempRole,
} from './members.model.js';
import { createInvite } from './invites.model.js';
import { emailInvite, inviteLink } from './invites.controller.js';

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
const tempSchema = z.object({
  role: roleSchema,
  hours: z.number().int().min(1).max(720),
});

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
    if (result === 'no-user') {
      const email = parsed.data.email.toLowerCase();
      const token = await createInvite(req.agencyId!, email, parsed.data.role, req.userId!);
      await emailInvite(req.agencyId!, req.userId!, email, parsed.data.role, token);
      return res.status(201).json({ data: { message: 'Invitation sent.', invited: true, link: inviteLink(token) } });
    }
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

export async function grantTemp(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = tempSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const result = await grantTempRole(
      req.agencyId!,
      String(req.params.userId),
      req.userId!,
      parsed.data.role,
      parsed.data.hours,
    );
    if (!result) {
      return res.status(400).json({
        error: { message: 'Cannot give this temporary role to this member (owner, inactive, or same as their current role).' },
      });
    }
    return res.json({ data: { message: 'Temporary access granted.', expiresAt: result.expiresAt } });
  } catch (error) { return next(error); }
}

export async function revokeTemp(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await revokeTempRole(req.agencyId!, String(req.params.userId), req.userId!);
    if (!ok) return res.status(404).json({ error: { message: 'No active temporary access for this member.' } });
    return res.json({ data: { message: 'Temporary access removed.' } });
  } catch (error) { return next(error); }
}