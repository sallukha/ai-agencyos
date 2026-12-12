import { Router } from 'express';
import { listPending, resend, revoke } from './invites.controller.js';
import { requireRole } from '../../middleware/agency.js';
import { add, change, grantTemp, list, remove, revokeTemp } from './members.controller.js';

// mergeParams: parent ka :agencyId yahan bhi mile
export const membersRouter = Router({ mergeParams: true });
membersRouter.get('/', list);
membersRouter.get('/invites', requireRole('OWNER'), listPending);
membersRouter.delete('/invites/:inviteId', requireRole('OWNER'), revoke);
membersRouter.post('/invites/:inviteId/resend', requireRole('OWNER'), resend);
membersRouter.post('/', requireRole('OWNER'), add);
membersRouter.patch('/:userId', requireRole('OWNER'), change);
membersRouter.delete('/:userId', requireRole('OWNER'), remove);
membersRouter.put('/:userId/temp-role', requireRole('OWNER'), grantTemp);
membersRouter.delete('/:userId/temp-role', requireRole('OWNER'), revokeTemp);