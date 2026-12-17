import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { list, remove, save, test } from './integrations.controller.js';

export const integrationsRouter = Router({ mergeParams: true });

// Sirf Owner aur Admin
integrationsRouter.use(requireRole('OWNER', 'ADMIN'));
integrationsRouter.get('/', list);
integrationsRouter.put('/:type', save);
integrationsRouter.delete('/:type', remove);
integrationsRouter.post('/:type/test', test);
