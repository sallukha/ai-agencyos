import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';

export interface OverviewData {
  counts: {
    clients: number;
    documentsReady: number;
    drafts: number;
    pendingApprovals: number;
    activeAgents: number;
    runsSucceeded: number;
  };
  activity7d: { day: string; runs: number; drafts: number }[];
  recentActivity: {
    category: 'content' | 'approval' | 'agent';
    title: string;
    description: string;
    clientId: string;
    happenedAt: string;
  }[];
  recentClients: {
    id: string;
    name: string;
    industry: string | null;
    drafts: number;
    lastActivityAt: string;
  }[];
}

export async function fetchOverview(): Promise<OverviewData> {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('Pehle apni agency banao.');
  return apiRequest<OverviewData>(`/agencies/${agency.id}/overview`);
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
