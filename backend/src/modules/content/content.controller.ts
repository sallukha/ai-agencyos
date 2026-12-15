import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { EmbeddingError } from '../../integrations/gemini/embeddings.js';
import { GenerationError } from '../../integrations/gemini/generate.js';
import { ClientNotFoundError, generateDraft } from './content.generate.js';
import { archiveDraft, findDraft, listDrafts, updateDraft } from './content.model.js';

const TYPES = [
  'BLOG_POST', 'BLOG_OUTLINE', 'META_TAGS', 'SOCIAL_POST', 'WEBSITE_COPY', 'PRODUCT_DESCRIPTION',
  'CONTENT_BRIEF', 'EMAIL', 'AD_COPY', 'SEO_BRIEF', 'OTHER',
] as const;

const metaSchema = z
  .object({
    seoTitle: z.string().trim().max(120),
    seoDescription: z.string().trim().max(300),
    targetKeyword: z.string().trim().max(200),
    audience: z.string().trim().max(1000),
    language: z.string().trim().max(60),
    length: z.string().trim().max(60),
    brandVoice: z.string().trim().max(1000),
  })
  .partial()
  .strict();

const generateSchema = z.object({
  clientId: z.string().trim().min(1).max(64),
  brief: z.string().trim().min(5).max(2000),
  contentType: z.enum(TYPES).default('OTHER'),
  title: z.string().trim().min(1).max(200).optional(),
  options: metaSchema.optional(),
});

const updateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    body: z.string().min(1).max(100000).optional(),
    meta: metaSchema.optional(),
  })
  .refine((v) => v.title !== undefined || v.body !== undefined || v.meta !== undefined, {
    message: 'Nothing to update.',
  });

const listSchema = z.object({ clientId: z.string().trim().min(1).max(64).optional() });

const notFound = (res: Response) => res.status(404).json({ error: { message: 'Draft not found.' } });

const recent = new Map<string, number[]>();
function allowGenerate(key: string): boolean {
  const now = Date.now();
  const times = (recent.get(key) ?? []).filter((t) => now - t < 60_000);
  if (times.length >= 10) {
    recent.set(key, times);
    return false;
  }
  times.push(now);
  recent.set(key, times);
  return true;
}

export async function generate(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { message: 'Please choose a client and describe what to write (5 to 2000 characters).' },
      });
    }
    if (!allowGenerate(`${req.agencyId}:${req.userId}`)) {
      return res.status(429).json({ error: { message: 'Too many requests. Please wait a minute.' } });
    }

    const result = await generateDraft({
      agencyId: req.agencyId!,
      userId: req.userId!,
      ...parsed.data,
    });
    return res.status(201).json({
      data: { draft: result.draft, truncated: result.truncated, usedKnowledge: result.usedKnowledge },
    });
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return res.status(404).json({ error: { message: 'Client not found.' } });
    }
    if (error instanceof GenerationError && error.code === 'BLOCKED') {
      return res.status(422).json({ error: { message: 'The AI could not write this. Try rephrasing the brief.' } });
    }
    if (error instanceof GenerationError || error instanceof EmbeddingError) {
      return res.status(503).json({ error: { message: 'AI writing is temporarily unavailable. Please try again.' } });
    }
    return next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = listSchema.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Invalid filter.' } });
    return res.json({ data: { drafts: await listDrafts(req.agencyId!, parsed.data.clientId ?? null) } });
  } catch (error) {
    return next(error);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const draft = await findDraft(req.agencyId!, String(req.params.draftId));
    if (!draft) return notFound(res);
    return res.json({ data: { draft } });
  } catch (error) {
    return next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Invalid title or content.' } });

    const agencyId = req.agencyId!;
    const draftId = String(req.params.draftId);
    const existing = await findDraft(agencyId, draftId);
    if (!existing) return notFound(res);
    if (existing.status !== 'DRAFT') {
      return res.status(409).json({ error: { message: 'This draft can no longer be edited.' } });
    }

    const draft = await updateDraft(agencyId, draftId, parsed.data);
    if (!draft) return res.status(409).json({ error: { message: 'This draft can no longer be edited.' } });
    return res.json({ data: { draft } });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const done = await archiveDraft(req.agencyId!, String(req.params.draftId));
    if (!done) return notFound(res);
    return res.json({ data: { message: 'Draft archived.' } });
  } catch (error) {
    return next(error);
  }
}
