import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';
import { countWords } from './helpers';
import type { ContentType, GeneratedContentItem } from '../types';

export interface DraftMetaInput {
  seoTitle?: string;
  seoDescription?: string;
  targetKeyword?: string;
  audience?: string;
  language?: string;
  length?: string;
  brandVoice?: string;
}

type ApiDraft = {
  id: string;
  clientId: string;
  title: string;
  contentType: string;
  body: string;
  status: string;
  sources: Array<{ fileName: string; chunkIndex: number; score: number; excerpt: string }>;
  meta: DraftMetaInput;
  factCheck?: GeneratedContentItem['factCheck'];
  updatedAt: string;
};

const TO_API: Record<ContentType, string> = {
  'SEO Blog': 'BLOG_POST',
  'Blog Outline': 'BLOG_OUTLINE',
  'Meta Title & Description': 'META_TAGS',
  'Social Media Caption': 'SOCIAL_POST',
  'Website Copy': 'WEBSITE_COPY',
  'Product Description': 'PRODUCT_DESCRIPTION',
  'Content Brief': 'CONTENT_BRIEF',
};

const FROM_API = Object.fromEntries(
  Object.entries(TO_API).map(([studio, api]) => [api, studio])
) as Record<string, ContentType>;

const STATUS: Record<string, GeneratedContentItem['status']> = {
  DRAFT: 'draft',
  PENDING_APPROVAL: 'in_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

function toItem(d: ApiDraft): GeneratedContentItem {
  const meta = d.meta ?? {};
  return {
    id: d.id,
    clientId: d.clientId,
    contentType: FROM_API[d.contentType] ?? 'Website Copy',
    title: d.title,
    seoTitle: meta.seoTitle ?? '',
    seoDescription: meta.seoDescription ?? '',
    targetKeyword: meta.targetKeyword ?? '',
    body: d.body,
    wordCount: countWords(d.body),
    language: meta.language ?? '',
    brandVoice: meta.brandVoice ?? '',
    updatedAt: new Date(d.updatedAt).toLocaleString(),
    status: STATUS[d.status] ?? 'draft',
    factCheck: d.factCheck ?? null,
    sources: (d.sources ?? []).map((s) => ({
      fileName: s.fileName,
      chunkIndex: s.chunkIndex,
      score: s.score,
      excerpt: s.excerpt,
    })),
  };
}

async function base() {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('Create an agency first.');
  return `/agencies/${agency.id}/content`;
}

export async function fetchDrafts(clientId?: string): Promise<GeneratedContentItem[]> {
  const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : '';
  const data = await apiRequest<{ drafts: ApiDraft[] }>(`${await base()}${query}`);
  return data.drafts.map(toItem);
}

export interface GenerateResult {
  draft: GeneratedContentItem;
  usedKnowledge: boolean;
  truncated: boolean;
}

export async function generateDraftApi(input: {
  clientId: string;
  brief: string;
  contentType: ContentType;
  title?: string;
  options?: DraftMetaInput;
}): Promise<GenerateResult> {
  const data = await apiRequest<{ draft: ApiDraft; usedKnowledge: boolean; truncated: boolean }>(
    `${await base()}/generate`,
    'POST',
    {
      clientId: input.clientId,
      brief: input.brief,
      contentType: TO_API[input.contentType],
      ...(input.title ? { title: input.title } : {}),
      ...(input.options ? { options: input.options } : {}),
    }
  );
  return { draft: toItem(data.draft), usedKnowledge: data.usedKnowledge, truncated: data.truncated };
}

export async function updateDraftApi(
  draftId: string,
  patch: { title?: string; body?: string; meta?: DraftMetaInput }
): Promise<GeneratedContentItem> {
  const data = await apiRequest<{ draft: ApiDraft }>(`${await base()}/${draftId}`, 'PATCH', patch);
  return toItem(data.draft);
}

export async function archiveDraftApi(draftId: string): Promise<void> {
  await apiRequest(`${await base()}/${draftId}`, 'DELETE');
}

export const studioTypeFromApi = (apiType: string): ContentType => FROM_API[apiType] ?? 'Website Copy';
