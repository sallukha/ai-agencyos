import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { add, change, list, remove } from './members.controller.js';

// mergeParams: parent ka :agencyId yahan bhi mile
export const membersRouter = Router({ mergeParams: true });
membersRouter.get('/', list);
membersRouter.post('/', requireRole('OWNER'), add);
membersRouter.patch('/:userId', requireRole('OWNER'), change);
membersRouter.delete('/:userId', requireRole('OWNER'), remove);