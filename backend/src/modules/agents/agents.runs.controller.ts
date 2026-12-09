import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { getClientContext } from '../content/content.model.js';
import { findAgent } from './agents.model.js';
import { enqueueRun } from './agents.runner.js';
import { createRun, getRun, getRunSteps, listRuns } from './agents.runs.model.js';

const idSchema = z.string().min(1).max(64);
const startSchema = z
  .object({
    clientId: z.string().trim().min(1).max(64),
    task: z.string().trim().min(3).max(4000),
  })
  .strict();
const listSchema = z.object({
  agentId: z.string().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

const invalid = (res: Response, error: z.ZodError) =>
  res.status(400).json({
    error: { message: 'Please check the submitted fields.', fields: error.flatten().fieldErrors },
  });

export async function start(req: Request, res: Response, next: NextFunction) {
  try {
    const agentId = idSchema.safeParse(req.params.agentId);
    if (!agentId.success) return res.status(404).json({ error: { message: 'Agent not found.' } });
    const parsed = startSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);

    const agent = await findAgent(req.agencyId!, agentId.data);
    if (!agent) return res.status(404).json({ error: { message: 'Agent not found.' } });
    if (agent.status !== 'ACTIVE') return res.status(409).json({ error: { message: 'This agent is paused.' } });

    const client = await getClientContext(req.agencyId!, parsed.data.clientId);
    if (!client) return res.status(404).json({ error: { message: 'Client not found.' } });

    const created = await createRun(req.agencyId!, agent.id, parsed.data.clientId, req.userId!, parsed.data.task);
    if (created === 'busy') {
      return res.status(429).json({ error: { message: 'Too many agent runs are in progress. Please wait a moment.' } });
    }

    enqueueRun(created.id, req.agencyId!);
    const run = await getRun(req.agencyId!, created.id);
    return res.status(202).json({ data: { run } });
  } catch (error) {
    return next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = listSchema.safeParse(req.query);
    if (!parsed.success) return invalid(res, parsed.error);
    const runs = await listRuns(req.agencyId!, parsed.data.agentId ?? null, parsed.data.limit);
    return res.json({ data: { runs } });
  } catch (error) {
    return next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const runId = idSchema.safeParse(req.params.runId);
    if (!runId.success) return res.status(404).json({ error: { message: 'Run not found.' } });
    const run = await getRun(req.agencyId!, runId.data);
    if (!run) return res.status(404).json({ error: { message: 'Run not found.' } });
    const steps = await getRunSteps(req.agencyId!, runId.data);
    return res.json({ data: { run, steps } });
  } catch (error) {
    return next(error);
  }
}
