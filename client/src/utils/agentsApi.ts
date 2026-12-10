import type { AIAgent, AgentCategory } from '../types';
import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';

// ---------- Backend ke types ----------
type ApiAgent = {
  id: string;
  name: string;
  description: string;
  templateKey: string | null;
  systemPrompt: string;
  tools: string[];
  model: string | null;
  temperature: number;
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
};

export type AgentTemplateItem = {
  key: string;
  name: string;
  description: string;
  systemPrompt: string;
  tools: string[];
  temperature: number;
};

export type RunStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';

export type AgentRunItem = {
  id: string;
  agentId: string;
  agentName: string;
  clientId: string;
  clientName: string;
  triggeredByName: string;
  task: string;
  status: RunStatus;
  output: string | null;
  draftId: string | null;
  error: string | null;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  stepCount: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type AgentRunStepItem = {
  id: string;
  stepIndex: number;
  type: 'MODEL' | 'TOOL' | 'ERROR';
  toolName: string | null;
  args: unknown;
  content: string | null;
  inputTokens: number;
  outputTokens: number;
  createdAt: string;
};

// ---------- Mapping: backend -> purana UI ka AIAgent ----------
const TEMPLATE_LOOK: Record<string, { category: AgentCategory; iconKey: AIAgent['iconKey'] }> = {
  'seo-blog-writer': { category: 'SEO', iconKey: 'search' },
  'social-media-planner': { category: 'Social Media', iconKey: 'share' },
  'content-brief-builder': { category: 'Content', iconKey: 'pen' },
};

function formatDate(iso: string | null): string {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toAgent(a: ApiAgent, stats?: { executions: number; lastExecuted: string | null }): AIAgent {
  const look = (a.templateKey && TEMPLATE_LOOK[a.templateKey]) || { category: 'Content' as AgentCategory, iconKey: 'pen' as const };
  return {
    id: a.id,
    name: a.name,
    description: a.description,
    category: look.category,
    status: a.status === 'PAUSED' ? 'paused' : 'active',
    executions: stats?.executions ?? 0,
    lastExecuted: formatDate(stats?.lastExecuted ?? null),
    model: a.model ?? 'Gemini',
    clientId: 'all',
    instructions: a.systemPrompt,
    avgDuration: '-',
    successRate: 0,
    iconKey: look.iconKey,
  };
}

export const formatRunDate = formatDate;

// ---------- API calls ----------
async function base(): Promise<string> {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('No active agency.');
  return `/agencies/${agency.id}/agents`;
}

export async function fetchAgents(): Promise<AIAgent[]> {
  const root = await base();
  const [agentsRes, runsRes] = await Promise.all([
    apiRequest<{ agents: ApiAgent[] }>(root),
    apiRequest<{ runs: AgentRunItem[] }>(`${root}/runs?limit=50`),
  ]);
  // Har agent ke runs gino (abhi ke 50 recent runs mein se)
  const stats = new Map<string, { executions: number; lastExecuted: string | null }>();
  for (const run of runsRes.runs) {
    const current = stats.get(run.agentId) ?? { executions: 0, lastExecuted: null };
    current.executions += 1;
    if (!current.lastExecuted || run.createdAt > current.lastExecuted) current.lastExecuted = run.createdAt;
    stats.set(run.agentId, current);
  }
  return agentsRes.agents.map((a) => toAgent(a, stats.get(a.id)));
}

export async function fetchTemplates(): Promise<AgentTemplateItem[]> {
  const root = await base();
  const res = await apiRequest<{ templates: AgentTemplateItem[] }>(`${root}/templates`);
  return res.templates;
}

export async function createAgentFromTemplate(templateKey: string, name?: string): Promise<AIAgent> {
  const root = await base();
  const res = await apiRequest<{ agent: ApiAgent }>(`${root}/from-template`, 'POST', {
    templateKey,
    ...(name?.trim() ? { name: name.trim() } : {}),
  });
  return toAgent(res.agent);
}

export async function setAgentPausedApi(agentId: string, paused: boolean): Promise<AIAgent> {
  const root = await base();
  const res = await apiRequest<{ agent: ApiAgent }>(`${root}/${agentId}`, 'PATCH', {
    status: paused ? 'PAUSED' : 'ACTIVE',
  });
  return toAgent(res.agent);
}

export async function archiveAgentApi(agentId: string): Promise<void> {
  const root = await base();
  await apiRequest(`${root}/${agentId}`, 'DELETE');
}

export async function startRunApi(agentId: string, clientId: string, task: string): Promise<AgentRunItem> {
  const root = await base();
  const res = await apiRequest<{ run: AgentRunItem }>(`${root}/${agentId}/run`, 'POST', { clientId, task });
  return res.run;
}

export async function fetchRuns(agentId?: string): Promise<AgentRunItem[]> {
  const root = await base();
  const query = agentId ? `?agentId=${encodeURIComponent(agentId)}&limit=30` : '?limit=30';
  const res = await apiRequest<{ runs: AgentRunItem[] }>(`${root}/runs${query}`);
  return res.runs;
}

export async function fetchRun(runId: string): Promise<{ run: AgentRunItem; steps: AgentRunStepItem[] }> {
  const root = await base();
  return apiRequest<{ run: AgentRunItem; steps: AgentRunStepItem[] }>(`${root}/runs/${runId}`);
}