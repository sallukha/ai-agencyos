import { apiRequest } from './api';
import { getInitials } from './helpers';
import type { Client, ClientIndustry, ClientStatus } from '../types';

type ApiClient = {
  id: string; name: string; industry: string | null; website: string | null;
  description: string | null; brandVoice: string | null; targetAudience: string | null;
  location: string | null; status: 'ACTIVE' | 'ONBOARDING' | 'PAUSED' | 'ARCHIVED'; createdAt: string;
};
type Me = { agencies: { id: string; name: string; role: string }[] };

const KEY = 'agencyos_active_agency';
const ACCENTS = ['#635BFF', '#0D9488', '#2563EB', '#EA580C', '#DB2777', '#16A34A', '#7C3AED'];

export async function getActiveAgency() {
  const me = await apiRequest<Me>('/me');
  return me.agencies.find((a) => a.id === localStorage.getItem(KEY)) ?? me.agencies[0] ?? null;
}

function toClient(c: ApiClient): Client {
  const hash = [...c.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return {
    id: c.id,
    name: c.name,
    initials: getInitials(c.name) || 'CL',
    accentColor: ACCENTS[hash % ACCENTS.length],
    industry: (c.industry ?? 'SaaS') as ClientIndustry,
    website: c.website ?? '',
    description: c.description ?? '',
    brandVoice: c.brandVoice ?? '',
    targetAudience: c.targetAudience ?? '',
    activeProjects: 0,
    lastActivity: new Date(c.createdAt).toLocaleDateString(),
    status: c.status.toLowerCase() as ClientStatus,
    location: c.location ?? '',
    monthlyRetainer: '',
    accountLead: '',
  };
}

async function base() {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('Pehle apni agency banao.');
  return `/agencies/${agency.id}/clients`;
}

export async function fetchClients(): Promise<Client[]> {
  const data = await apiRequest<{ clients: ApiClient[] }>(await base());
  return data.clients.map(toClient);
}

export async function createClientApi(payload: {
  name: string; website?: string; industry?: string; description?: string;
  brandVoice?: string; targetAudience?: string; location?: string;
}): Promise<Client> {
  const data = await apiRequest<{ client: ApiClient }>(await base(), 'POST', payload);
  return toClient(data.client);
}

export async function archiveClientApi(clientId: string): Promise<void> {
  await apiRequest(`${await base()}/${clientId}`, 'DELETE');
}

export async function updateClientStatusApi(clientId: string, status: ClientStatus): Promise<void> {
  await apiRequest(`${await base()}/${clientId}`, 'PATCH', { status: status.toUpperCase() });
}
