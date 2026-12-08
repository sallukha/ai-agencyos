import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { create, createFromTemplate, get, list, remove, templates, update } from './agents.controller.js';

// mergeParams: parent ka :agencyId yahan bhi mile
export const agentsRouter = Router({ mergeParams: true });

// Static paths pehle, taaki "/templates" ko :agentId na samajh liya jaye
agentsRouter.get('/templates', templates);
agentsRouter.post('/from-template', requireRole('OWNER', 'ADMIN'), createFromTemplate);

agentsRouter.get('/', list);
agentsRouter.post('/', requireRole('OWNER', 'ADMIN'), create);
agentsRouter.get('/:agentId', get);
agentsRouter.patch('/:agentId', requireRole('OWNER', 'ADMIN'), update);
agentsRouter.delete('/:agentId', requireRole('OWNER', 'ADMIN'), remove);
