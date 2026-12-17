import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { appUrl } from '../../integrations/email/mailer.js';
import { notifyApprovalEvent } from '../../integrations/notify.js';
import { getApproval } from './approvals.model.js';
import {
  createClientLink,
  decideByToken,
  getClientReviewState,
  getReviewByToken,
  revokeClientLink,
} from './clientReview.model.js';

const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/);

const publicDecisionSchema = z
  .object({
    action: z.enum(['APPROVE', 'REQUEST_CHANGES']),
    comment: z.string().trim().max(2000).optional(),
    reviewerName: z.string().trim().max(80).optional(),
  })
  .refine((value) => value.action === 'APPROVE' || (value.comment?.length ?? 0) >= 3, {
    path: ['comment'],
  });

const approvalNotFound = (res: Response) =>
  res.status(404).json({ error: { message: 'Approval not found.' } });
const linkInvalid = (res: Response) =>
  res.status(404).json({ error: { message: 'This review link is invalid or has expired. Ask the agency for a new one.' } });

export const reviewLink = (token: string) => `${appUrl()}/review?token=${token}`;

// ---------- Agency side (login + role) ----------

export async function sendToClient(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await createClientLink(req.agencyId!, req.userId!, String(req.params.approvalId));
    if (result.kind === 'not_found') return approvalNotFound(res);
    if (result.kind === 'not_approved') {
      return res.status(409).json({ error: { message: 'Only an approved draft can be sent to the client.' } });
    }
    return res.status(201).json({
      data: { link: reviewLink(result.token), expiresAt: result.expiresAt },
    });
  } catch (error) {
    return next(error);
  }
}

export async function clientReviewStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const agencyId = req.agencyId!;
    const approvalId = String(req.params.approvalId);
    if (!(await getApproval(agencyId, approvalId))) return approvalNotFound(res);
    return res.json({ data: { clientReview: await getClientReviewState(agencyId, approvalId) } });
  } catch (error) {
    return next(error);
  }
}

export async function cancelClientLink(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await revokeClientLink(req.agencyId!, String(req.params.approvalId));
    if (!ok) return res.status(404).json({ error: { message: 'There is no open client link to cancel.' } });
    return res.json({ data: { message: 'Client link cancelled.' } });
  } catch (error) {
    return next(error);
  }
}

// ---------- Public side (bina login, token hi pass hai) ----------

export async function reviewInfo(req: Request, res: Response, next: NextFunction) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const token = tokenSchema.safeParse(req.params.token);
    if (!token.success) return linkInvalid(res);
    const review = await getReviewByToken(token.data);
    if (!review) return linkInvalid(res);
    return res.json({ data: review });
  } catch (error) {
    return next(error);
  }
}

export async function reviewDecide(req: Request, res: Response, next: NextFunction) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const token = tokenSchema.safeParse(req.params.token);
    if (!token.success) return linkInvalid(res);
    const parsed = publicDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { message: 'Please write a short comment (at least 3 characters) when asking for changes.' },
      });
    }
    const result = await decideByToken({
      token: token.data,
      action: parsed.data.action,
      comment: parsed.data.comment || null,
      reviewerName: parsed.data.reviewerName || null,
    });
    if (result.kind === 'invalid') return linkInvalid(res);
    if (result.kind === 'already') {
      return res.status(409).json({ error: { message: 'You have already responded to this review. Thank you!' } });
    }
    void notifyApprovalEvent(
      result.agencyId,
      result.approvalId,
      parsed.data.action === 'APPROVE' ? 'CLIENT_APPROVED' : 'CLIENT_CHANGES_REQUESTED',
      { comment: parsed.data.comment, actorName: parsed.data.reviewerName },
    );
    return res.json({ data: { message: 'Thank you! Your response has been sent to the agency.' } });
  } catch (error) {
    return next(error);
  }
}
