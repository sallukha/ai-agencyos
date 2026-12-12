import { embedQuery, EmbeddingError } from '../../integrations/gemini/embeddings.js';
import type { ToolDeclaration } from '../../integrations/gemini/generateWithTools.js';
import { MIN_SCORE } from '../content/content.generate.js';
import { createDraft, getClientContext, setDraftFactCheck, type ContentType } from '../content/content.model.js';
import { runFactCheck } from '../content/content.factcheck.js';
import { searchChunks } from '../documents/documents.indexing.model.js';
import { TOOL_NAMES, type ToolName } from './agents.templates.js';

export type ToolContext = {
  agencyId: string;
  clientId: string;
  userId: string;
  task: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number };
  draftId: string | null;
};

export type ToolResult = Record<string, unknown>;

const CONTENT_TYPES: ContentType[] = [
  'BLOG_POST',
  'BLOG_OUTLINE',
  'META_TAGS',
  'SOCIAL_POST',
  'WEBSITE_COPY',
  'PRODUCT_DESCRIPTION',
  'CONTENT_BRIEF',
  'EMAIL',
  'AD_COPY',
  'SEO_BRIEF',
  'OTHER',
];

const TOP_K = 6;
const EXCERPT_CHARS = 1200;
const MAX_EXCERPT_TOTAL = 6000;

export const TOOL_DECLARATIONS: Record<ToolName, ToolDeclaration> = {
  get_client_profile: {
    name: 'get_client_profile',
    description:
      'Returns the profile of the client this task is for: name, industry, description, brand voice, services, target audience and location.',
  },
  search_knowledge: {
    name: 'search_knowledge',
    description:
      "Searches the client's uploaded documents and returns the most relevant excerpts. Returns an empty list when nothing relevant exists.",
    parameters: {
      properties: { query: { type: 'string', description: 'What to look for, in a short specific phrase' } },
      required: ['query'],
    },
  },
  create_draft: {
    name: 'create_draft',
    description: 'Saves the finished content as a draft for the team to review. Call it exactly once, with the complete final text.',
    parameters: {
      properties: {
        title: { type: 'string', description: 'Short draft title' },
        contentType: { type: 'string', description: 'The type that best matches the deliverable', enum: CONTENT_TYPES },
        body: { type: 'string', description: 'The complete final content' },
      },
      required: ['title', 'contentType', 'body'],
    },
  },
};

async function getClientProfile(_args: Record<string, unknown>, ctx: ToolContext): Promise<ToolResult> {
  const client = await getClientContext(ctx.agencyId, ctx.clientId);
  if (!client) return { error: 'Client not found.' };
  return { profile: client };
}

async function searchKnowledge(args: Record<string, unknown>, ctx: ToolContext): Promise<ToolResult> {
  const query = typeof args.query === 'string' ? args.query.trim() : '';
  if (query.length < 2 || query.length > 500) return { error: 'query must be between 2 and 500 characters.' };

  try {
    const vector = await embedQuery(query);
    const hits = (await searchChunks(ctx.agencyId, ctx.clientId, vector, TOP_K)).filter((hit) => hit.score >= MIN_SCORE);
    if (hits.length === 0) {
      return { excerpts: [], note: 'No relevant excerpts found. Use clear placeholders for missing facts.' };
    }

    let budget = MAX_EXCERPT_TOTAL;
    const excerpts: Array<{ source: string; text: string; score: number }> = [];
    for (const hit of hits) {
      const text = scrubSampleDetails(hit.content).slice(0, Math.min(EXCERPT_CHARS, budget));
      if (text.length === 0) break;
      budget -= text.length;
      excerpts.push({ source: hit.fileName, text, score: Math.round(hit.score * 100) / 100 });
    }
    return { excerpts };
  } catch (error) {
    if (error instanceof EmbeddingError) return { error: 'Knowledge search is temporarily unavailable.' };
    throw error;
  }
}

async function createDraftTool(args: Record<string, unknown>, ctx: ToolContext): Promise<ToolResult> {
  if (ctx.draftId) return { error: 'A draft was already created in this run. Do not create another.' };

  const title = typeof args.title === 'string' ? args.title.trim() : '';
  const body = typeof args.body === 'string' ? args.body.trim() : '';
  if (title.length < 2 || title.length > 200) return { error: 'title must be between 2 and 200 characters.' };
  if (body.length < 20) return { error: 'body is too short.' };
  if (body.length > 100000) return { error: 'body is too long.' };
  const contentType = CONTENT_TYPES.find((type) => type === args.contentType) ?? 'OTHER';

  const draft = await createDraft(ctx.agencyId, ctx.userId, {
    clientId: ctx.clientId,
    title,
    contentType,
    prompt: ctx.task.slice(0, 4000),
    body,
    sources: [],
    meta: {},
    model: ctx.model,
    inputTokens: ctx.usage.inputTokens,
    outputTokens: ctx.usage.outputTokens,
  });
  ctx.draftId = draft.id;
  const factCheck = await runFactCheck({ agencyId: ctx.agencyId, clientId: ctx.clientId, body });
  if (factCheck) await setDraftFactCheck(ctx.agencyId, draft.id, factCheck);
  return { ok: true, message: 'Draft saved. Now reply with a short summary.' };
}

const TOOLS: Record<ToolName, (args: Record<string, unknown>, ctx: ToolContext) => Promise<ToolResult>> = {
  get_client_profile: getClientProfile,
  search_knowledge: searchKnowledge,
  create_draft: createDraftTool,
};

export async function runTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolContext,
  allowed: readonly ToolName[],
): Promise<ToolResult> {
  const toolName = TOOL_NAMES.find((candidate) => candidate === name);
  if (!toolName || !allowed.includes(toolName)) return { error: `Tool "${name}" is not available.` };
  try {
    return await TOOLS[toolName](args, ctx);
  } catch (error) {
    console.error(`Agent tool ${toolName} failed`, error);
    return { error: 'The tool failed. Continue without it or use placeholders.' };
  }
}

// "+91 98260 00000 (sample number)" jaisi cheez placeholder ban jaye, tag ke saath number bhi
function scrubSampleDetails(s: string): string {
  return s
    .replace(/\+?\d[\d\s-]{7,}\d\s*\((?:sample|example|dummy|placeholder)[^)]*\)/gi, '[add phone number here]')
    .replace(/\((?:sample|example|dummy|placeholder)[^)]*\)/gi, '');
}