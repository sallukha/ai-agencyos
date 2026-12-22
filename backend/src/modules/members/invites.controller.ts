import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { appUrl, sendMail } from '../../integrations/email/mailer.js';
import {
  acceptInvite,
  getInviteByToken,
  inviteContext,
  listInvites,
  renewInvite,
  revokeInvite,
} from './invites.model.js';

export function inviteLink(token: string): string {
  return `${appUrl()}/invite?token=${token}`;
}

const tokenSchema = z.object({ token: z.string().min(32).max(128) });

// Mail fail ho to bhi invite bana rehta hai (owner "Resend" dabakar dobara bhej sakta hai)
export async function emailInvite(
  agencyId: string,
  invitedByUserId: string,
  email: string,
  role: string,
  token: string,
): Promise<void> {
  try {
    const ctx = await inviteContext(agencyId, invitedByUserId);
    const link = inviteLink(token);
    await sendMail({
      to: email,
      subject: `You are invited to join ${ctx?.agencyName ?? 'an agency'} on Postwells`,
      text:
        `${ctx?.inviterName ?? 'Someone'} invited you to join ${ctx?.agencyName ?? 'their agency'} on Postwells as ${role}.\n\n` +
        `Open this link to accept. It works once and expires in 7 days:\n${link}\n\n` +
        `Use this email address (${email}) when you create your account or sign in.\n` +
        `If you were not expecting this, you can ignore this email.`,
    });
  } catch (error) {
    console.error('Invite email failed:', error instanceof Error ? error.message : error);
  }
}

export async function listPending(req: Request, res: Response, next: NextFunction) {
  try {
    return res.json({ data: { invites: await listInvites(req.agencyId!) } });
  } catch (error) {
    return next(error);
  }
}

export async function revoke(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await revokeInvite(req.agencyId!, String(req.params.inviteId));
    if (!ok) return res.status(404).json({ error: { message: 'Invitation not found.' } });
    return res.json({ data: { message: 'Invitation cancelled.' } });
  } catch (error) {
    return next(error);
  }
}

export async function resend(req: Request, res: Response, next: NextFunction) {
  try {
    const renewed = await renewInvite(req.agencyId!, String(req.params.inviteId));
    if (!renewed) return res.status(404).json({ error: { message: 'Invitation not found.' } });
    await emailInvite(req.agencyId!, req.userId!, renewed.email, renewed.role, renewed.token);
    return res.json({ data: { message: 'Invitation sent again.', link: inviteLink(renewed.token) } });
  } catch (error) {
    return next(error);
  }
}

// Bina login: link kholne wale ko dikhane ke liye (token hi iska pass hai)
export async function info(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = tokenSchema.safeParse({ token: req.query.token });
    if (!parsed.success) return res.status(400).json({ error: { message: 'This invitation link is invalid.' } });
    const invite = await getInviteByToken(parsed.data.token);
    if (!invite) {
      return res.status(404).json({ error: { message: 'This invitation is invalid or has expired. Ask for a new one.' } });
    }
    return res.json({ data: invite });
  } catch (error) {
    return next(error);
  }
}

// Login zaroori (requireAuth route par laga hai)
export async function accept(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = tokenSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { message: 'This invitation link is invalid.' } });
    const result = await acceptInvite(parsed.data.token, req.userId!);
    if (result.status === 'invalid') {
      return res.status(400).json({ error: { message: 'This invitation is invalid or has expired. Ask for a new one.' } });
    }
    if (result.status === 'wrong-email') {
      return res.status(403).json({ error: { message: 'This invitation was sent to a different email address. Please sign in with the invited email.' } });
    }
    return res.json({ data: { agencyId: result.agencyId, agencyName: result.agencyName } });
  } catch (error) {
    return next(error);
  }
}
