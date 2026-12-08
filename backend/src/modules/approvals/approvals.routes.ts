import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { cancel, decide, get, list, submit } from './approvals.controller.js';

export const approvalsRouter = Router();

approvalsRouter.get('/', list);
approvalsRouter.post('/', requireRole('OWNER', 'ADMIN', 'EDITOR'), submit);
approvalsRouter.get('/:approvalId', get);
approvalsRouter.post('/:approvalId/decision', requireRole('OWNER', 'ADMIN', 'APPROVER'), decide);
approvalsRouter.post('/:approvalId/cancel', cancel);
