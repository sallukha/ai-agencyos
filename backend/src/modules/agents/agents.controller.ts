import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { archiveAgent, createAgent, findAgent, listAgents, updateAgent } from './agents.model.js';
import { findTemplate, TEMPLATES, TOOL_NAMES } from './agents.templates.js';

const toolsSchema = z
  .array(z.enum(TOOL_NAMES))
  .max(10)
  .transform((tools) => Array.from(new Set(tools)));

const createSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).default(''),
    systemPrompt: z.string().trim().min(10).max(8000),
    tools: toolsSchema.default([]),
    temperature: z.number().min(0).max(1.5).default(0.7),
  })
  .strict();

const fromTemplateSchema = z
  .object({
    templateKey: z.string().trim().min(1).max(60),
    name: z.string().trim().min(2).max(120).optional(),
  })
  .strict();

const patchSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500),
    systemPrompt: z.string().trim().min(10).max(8000),
    tools: toolsSchema,
    temperature: z.number().min(0).max(1.5),
    status: z.enum(['ACTIVE', 'PAUSED']),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nothing to update.' });

const idSchema = z.string().min(1).max(64);

const invalid = (res: Response, error: z.ZodError) =>
  res.status(400).json({ error: { message: 'Please check the submitted fields.', fields: error.flatten().fieldErrors } });
const notFound = (res: Response) => res.status(404).json({ error: { message: 'Agent not found.' } });
const duplicate = (res: Response) =>
  res.status(409).json({ error: { message: 'An agent with this name already exists.' } });
const isUniqueViolation = (error: unknown) => (error as { code?: string }).code === '23505';

export function templates(_req: Request, res: Response) {
  return res.json({ data: { templates: TEMPLATES } });
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    return res.json({ data: { agents: await listAgents(req.agencyId!) } });
  } catch (error) {
    return next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const id = idSchema.safeParse(req.params.agentId);
    if (!id.success) return notFound(res);
    const agent = await findAgent(req.agencyId!, id.data);
    if (!agent) return notFound(res);
    return res.json({ data: { agent } });
  } catch (error) {
    return next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const agent = await createAgent(req.agencyId!, req.userId!, { ...parsed.data, templateKey: null });
    return res.status(201).json({ data: { agent } });
  } catch (error) {
    if (isUniqueViolation(error)) return duplicate(res);
    return next(error);
  }
}

export async function createFromTemplate(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = fromTemplateSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const template = findTemplate(parsed.data.templateKey);
    if (!template) return res.status(400).json({ error: { message: 'Unknown template.' } });
    const agent = await createAgent(req.agencyId!, req.userId!, {
      name: parsed.data.name ?? template.name,
      description: template.description,
      templateKey: template.key,
      systemPrompt: template.systemPrompt,
      tools: template.tools,
      temperature: template.temperature,
    });
    return res.status(201).json({ data: { agent } });
  } catch (error) {
    if (isUniqueViolation(error)) return duplicate(res);
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const id = idSchema.safeParse(req.params.agentId);
    if (!id.success) return notFound(res);
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const agent = await updateAgent(req.agencyId!, id.data, parsed.data);
    if (!agent) return notFound(res);
    return res.json({ data: { agent } });
  } catch (error) {
    if (isUniqueViolation(error)) return duplicate(res);
    return next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const id = idSchema.safeParse(req.params.agentId);
    if (!id.success) return notFound(res);
    const done = await archiveAgent(req.agencyId!, id.data);
    if (!done) return notFound(res);
    return res.json({ data: { message: 'Agent archived.' } });
  } catch (error) {
    return next(error);
  }
}
