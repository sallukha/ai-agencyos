import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';

export interface NotificationEntry {
  type: 'REVIEW_NEEDED' | 'CHANGES_REQUESTED' | 'CLIENT_APPROVED' | 'CLIENT_CHANGES_REQUESTED';
  approvalId: string;
  title: string;
  clientName: string;
  happenedAt: string;
  key: string;
  read: boolean;
}

export interface NotificationsData {
  count: number;
  items: NotificationEntry[];
}

export async function fetchNotifications(): Promise<NotificationsData> {
  const agency = await getActiveAgency();
  if (!agency) return { count: 0, items: [] };
  return apiRequest<NotificationsData>(`/agencies/${agency.id}/notifications`);
}

export async function markNotificationsReadApi(keys: string[]): Promise<void> {
  const agency = await getActiveAgency();
  if (!agency) return;
  await apiRequest(`/agencies/${agency.id}/notifications/read`, 'POST', { keys });
}
