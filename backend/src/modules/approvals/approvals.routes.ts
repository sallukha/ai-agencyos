import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { cancel, decide, get, list, submit } from './approvals.controller.js';
import { cancelClientLink, clientReviewStatus, sendToClient } from './clientReview.controller.js';

export const approvalsRouter = Router();

approvalsRouter.get('/', list);
approvalsRouter.post('/', requireRole('OWNER', 'ADMIN', 'EDITOR'), submit);
approvalsRouter.get('/:approvalId', get);
approvalsRouter.post('/:approvalId/decision', requireRole('OWNER', 'ADMIN', 'APPROVER'), decide);
approvalsRouter.post('/:approvalId/cancel', cancel);
approvalsRouter.post('/:approvalId/client-link', requireRole('OWNER', 'ADMIN', 'EDITOR'), sendToClient);
approvalsRouter.get('/:approvalId/client-review', clientReviewStatus);
approvalsRouter.delete('/:approvalId/client-link', requireRole('OWNER', 'ADMIN', 'EDITOR'), cancelClientLink);
