import { Router } from 'express';

import { requireRole } from '../../middleware/agency.js';
import { archive, create, get, list, update } from './clients.controller.js';

export const clientsRouter = Router({ mergeParams: true });
clientsRouter.get('/', list);
clientsRouter.get('/:clientId', get);
clientsRouter.post('/', requireRole('OWNER', 'ADMIN'), create);
clientsRouter.patch('/:clientId', requireRole('OWNER', 'ADMIN'), update);
clientsRouter.delete('/:clientId', requireRole('OWNER', 'ADMIN'), archive);