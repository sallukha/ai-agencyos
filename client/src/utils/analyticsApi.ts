import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';

export interface AnalyticsData {
  days: number;
  totals: {
    draftsCreated: number;
    approvalsSubmitted: number;
    approvalsApproved: number;
    avgTurnaroundHours: number | null;
    runsTotal: number;
    runsSucceeded: number;
    runsFailed: number;
    tokensUsed: number;
  };
  byDay: { day: string; drafts: number; approved: number; runs: number }[];
  draftsByType: { type: string; count: number }[];
  approvalsByStatus: { status: string; count: number }[];
  topClients: { id: string; name: string; drafts: number; approved: number }[];
  agents: { id: string; name: string; runs: number; succeeded: number; tokens: number }[];
}

export async function fetchAnalytics(days: 7 | 30 | 90): Promise<AnalyticsData> {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('Pehle apni agency banao.');
  return apiRequest<AnalyticsData>(`/agencies/${agency.id}/analytics?days=${days}`);
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function formatHours(h: number | null): string {
  if (h === null) return '-';
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 48) return `${h.toFixed(1)} h`;
  return `${(h / 24).toFixed(1)} days`;
}

const TYPE_LABELS: Record<string, string> = {
  BLOG_POST: 'Blog post',
  SOCIAL_POST: 'Social post',
  EMAIL: 'Email',
  AD_COPY: 'Ad copy',
  SEO_BRIEF: 'SEO brief',
  OTHER: 'Other',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  CHANGES_REQUESTED: 'Changes requested',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const typeLabel = (t: string) => TYPE_LABELS[t] ?? t;
export const statusLabel = (s: string) => STATUS_LABELS[s] ?? s;
