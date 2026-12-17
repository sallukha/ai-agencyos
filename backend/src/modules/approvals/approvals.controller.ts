import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { notifyApprovalEvent } from '../../integrations/notify.js';
import {
  cancelApproval,
  decideApproval,
  getApproval,
  getApprovalEvents,
  listApprovals,
  submitDraftForApproval,
} from './approvals.model.js';

const submitSchema = z.object({ draftId: z.string().trim().min(1).max(64) });

const listSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'CANCELLED']).optional(),
  clientId: z.string().trim().min(1).max(64).optional(),
});

const notFound = (res: Response) => res.status(404).json({ error: { message: 'Approval not found.' } });

function approvalCancellationRole(req: Request): string {
  if (req.role === 'OWNER' || req.tempRole === 'OWNER') return 'OWNER';
  if (req.role === 'ADMIN' || req.tempRole === 'ADMIN') return 'ADMIN';
  return req.role!;
}

function isPostgresUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}

export async function submit(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Please choose a draft to send.' } });

    const agencyId = req.agencyId!;
    const result = await submitDraftForApproval(agencyId, req.userId!, parsed.data.draftId);

    if (result.kind === 'not_found') return res.status(404).json({ error: { message: 'Draft not found.' } });
    if (result.kind === 'not_draft') {
      return res.status(409).json({ error: { message: 'Only drafts can be sent for approval.' } });
    }
    if (result.kind === 'empty') {
      return res.status(400).json({ error: { message: 'The draft is empty. Add content before sending.' } });
    }

    const approval = await getApproval(agencyId, result.approvalId);
    if (!approval) return next(new Error('Submitted approval could not be loaded.'));
    void notifyApprovalEvent(agencyId, result.approvalId, 'SUBMITTED');
    return res.status(201).json({ data: { approval } });
  } catch (error) {
    if (isPostgresUniqueViolation(error)) {
      return res.status(409).json({ error: { message: 'This draft is already waiting for approval.' } });
    }
    return next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = listSchema.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Invalid filter.' } });
    const approvals = await listApprovals(req.agencyId!, {
      status: parsed.data.status ?? null,
      clientId: parsed.data.clientId ?? null,
    });
    return res.json({ data: { approvals } });
  } catch (error) {
    return next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const agencyId = req.agencyId!;
    const approvalId = String(req.params.approvalId);
    const approval = await getApproval(agencyId, approvalId);
    if (!approval) return notFound(res);
    const events = await getApprovalEvents(agencyId, approvalId);
    return res.json({ data: { approval, events } });
  } catch (error) {
    return next(error);
  }
}

const decisionSchema = z
  .object({
    action: z.enum(['APPROVE', 'REQUEST_CHANGES', 'REJECT']),
    comment: z.string().trim().max(2000).optional(),
  })
  .refine((value) => value.action === 'APPROVE' || (value.comment?.length ?? 0) >= 3, {
    path: ['comment'],
  });

const cancelSchema = z.object({ comment: z.string().trim().max(2000).optional() });

async function respond(req: Request, res: Response, approvalId: string) {
  const agencyId = req.agencyId!;
  const approval = await getApproval(agencyId, approvalId);
  if (!approval) return notFound(res);
  const events = await getApprovalEvents(agencyId, approvalId);
  return res.json({ data: { approval, events } });
}

export async function decide(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = decisionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { message: 'Invalid decision. Requests for changes and rejections need a short comment.' },
      });
    }
    const approvalId = String(req.params.approvalId);
    const result = await decideApproval({
      agencyId: req.agencyId!,
      userId: req.userId!,
      role: req.role!,
      approvalId,
      action: parsed.data.action,
      comment: parsed.data.comment || null,
    });

    if (result.kind === 'not_found') return notFound(res);
    if (result.kind === 'not_pending') {
      return res.status(409).json({ error: { message: 'This approval has already been decided or cancelled.' } });
    }
    if (result.kind === 'own_submission') {
      return res.status(403).json({ error: { message: 'You cannot review your own submission.' } });
    }
    if (result.kind === 'forbidden') {
      return res.status(403).json({ error: { message: 'You do not have permission to review this approval.' } });
    }
    const kind =
      parsed.data.action === 'APPROVE' ? 'APPROVED' : parsed.data.action === 'REJECT' ? 'REJECTED' : 'CHANGES_REQUESTED';
    void notifyApprovalEvent(req.agencyId!, approvalId, kind, { comment: parsed.data.comment });
    return await respond(req, res, approvalId);
  } catch (error) {
    return next(error);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = cancelSchema.safeParse(req.body ?? {});
    if (!parsed.success) return res.status(400).json({ error: { message: 'Invalid comment.' } });
    const approvalId = String(req.params.approvalId);
    const result = await cancelApproval({
      agencyId: req.agencyId!,
      userId: req.userId!,
      role: approvalCancellationRole(req),
      approvalId,
      comment: parsed.data.comment || null,
    });

    if (result.kind === 'not_found') return notFound(res);
    if (result.kind === 'not_pending') {
      return res.status(409).json({ error: { message: 'This approval has already been decided or cancelled.' } });
    }
    if (result.kind === 'forbidden') {
      return res.status(403).json({ error: { message: 'Only the person who sent it, or an owner or admin, can cancel.' } });
    }
    return await respond(req, res, approvalId);
  } catch (error) {
    return next(error);
  }
}
