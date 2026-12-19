import { Router } from 'express';
import { requireRole } from '../../middleware/agency.js';
import { create, createFromTemplate, get, list, remove, templates, update } from './agents.controller.js';
import { get as getRun, list as listRuns, start as startRun } from './agents.runs.controller.js';

// mergeParams: parent ka :agencyId yahan bhi mile
export const agentsRouter = Router({ mergeParams: true });

// Static paths pehle, taaki "/templates" aur "/runs" ko :agentId na samajh liya jaye
agentsRouter.get('/templates', templates);
agentsRouter.post('/from-template', requireRole('OWNER', 'ADMIN'), createFromTemplate);
agentsRouter.get('/runs', listRuns);
agentsRouter.get('/runs/:runId', getRun);

agentsRouter.get('/', list);
agentsRouter.post('/', requireRole('OWNER', 'ADMIN'), create);
agentsRouter.get('/:agentId', get);
agentsRouter.patch('/:agentId', requireRole('OWNER', 'ADMIN'), update);
agentsRouter.delete('/:agentId', requireRole('OWNER', 'ADMIN'), remove);
agentsRouter.post('/:agentId/run', requireRole('OWNER', 'ADMIN', 'EDITOR'), startRun);
