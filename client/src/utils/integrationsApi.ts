import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';

export type IntegrationType = 'SLACK' | 'EMAIL';
export type IntegrationEventKey = 'APPROVAL_SUBMITTED' | 'APPROVAL_DECIDED' | 'CLIENT_DECIDED';

export interface IntegrationView {
  type: IntegrationType;
  connected: boolean;
  enabled: boolean;
  events: string[];
  lastStatus: 'OK' | 'FAILED' | null;
  lastError: string | null;
  lastSentAt: string | null;
}

export interface IntegrationsData {
  integrations: IntegrationView[];
  smtpConfigured: boolean;
}

async function agencyId(): Promise<string> {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('No active agency.');
  return agency.id;
}

export async function fetchIntegrations(): Promise<IntegrationsData> {
  return apiRequest<IntegrationsData>(`/agencies/${await agencyId()}/integrations`);
}

export async function saveIntegrationApi(
  type: IntegrationType,
  input: { enabled?: boolean; events?: string[]; webhookUrl?: string },
): Promise<IntegrationsData> {
  return apiRequest<IntegrationsData>(`/agencies/${await agencyId()}/integrations/${type}`, 'PUT', input);
}

export async function removeIntegrationApi(type: IntegrationType): Promise<IntegrationsData> {
  return apiRequest<IntegrationsData>(`/agencies/${await agencyId()}/integrations/${type}`, 'DELETE');
}

export async function testIntegrationApi(type: IntegrationType): Promise<{ ok: boolean; error?: string }> {
  return apiRequest<{ ok: boolean; error?: string }>(`/agencies/${await agencyId()}/integrations/${type}/test`, 'POST', {});
}
