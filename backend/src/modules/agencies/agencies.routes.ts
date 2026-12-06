import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireMember, requireRole } from '../../middleware/agency.js';
import { membersRouter } from '../members/members.routes.js';
import { create, get, update } from './agencies.controller.js';
import { clientsRouter } from '../clients/clients.routes.js';

export const agenciesRouter = Router();
agenciesRouter.use(requireAuth);
agenciesRouter.post('/', create);
agenciesRouter.get('/:agencyId', requireMember, get);
agenciesRouter.patch('/:agencyId', requireMember, requireRole('OWNER', 'ADMIN'), update);
agenciesRouter.use('/:agencyId/members', requireMember, membersRouter);
agenciesRouter.use('/:agencyId/clients', requireMember, clientsRouter);