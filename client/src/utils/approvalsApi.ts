import { apiRequest } from './api';
import { getActiveAgency } from './clientsApi';
import { studioTypeFromApi } from './contentApi';
import type { ApprovalItem, ApprovalStatus, ApprovalVersion } from '../types';

type ApiApproval = {
  id: string;
  clientId: string;
  draftId: string;
  submittedByUserId: string;
  submittedByName: string | null;
  status: string;
  title: string;
  contentType: string;
  body: string;
  meta: { seoTitle?: string; seoDescription?: string };
  factCheck?: ApprovalItem['factCheck'];
  draftVersion: number;
  decidedByUserId: string | null;
  decidedByName: string | null;
  decisionComment: string | null;
  selfApproved: boolean;
  createdAt: string;
};

type ApiEvent = {
  id: string;
  action: string;
  comment: string | null;
  actorName: string | null;
  createdAt: string;
};

const STATUS: Record<string, ApprovalStatus> = {
  PENDING: 'pending',
  APPROVED: 'approved',
  CHANGES_REQUESTED: 'changes_requested',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
};

const ACTION_LABEL: Record<string, string> = {
  SUBMITTED: 'Submitted for approval',
  APPROVED: 'Approved',
  CHANGES_REQUESTED: 'Changes requested',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  COMMENTED: 'Commented',
  SENT_TO_CLIENT: 'Sent to client',
  CLIENT_APPROVED: 'Client approved',
  CLIENT_CHANGES_REQUESTED: 'Client requested changes',
};

function toVersions(events: ApiEvent[]): ApprovalVersion[] {
  return events.map((event, index) => ({
    version: `v${index + 1}`,
    date: new Date(event.createdAt).toLocaleString(),
    author: event.actorName ?? 'Unknown',
    note: `${ACTION_LABEL[event.action] ?? event.action}${event.comment ? `: ${event.comment}` : ''}`,
  }));
}

function toItem(approval: ApiApproval, events: ApiEvent[] = []): ApprovalItem {
  return {
    id: approval.id,
    title: approval.title,
    clientId: approval.clientId,
    contentType: studioTypeFromApi(approval.contentType),
    submittedDate: new Date(approval.createdAt).toLocaleString(),
    submittedBy: approval.submittedByName ?? 'Unknown',
    status: STATUS[approval.status] ?? 'pending',
    content: approval.body,
    seoTitle: approval.meta?.seoTitle ?? '',
    seoDescription: approval.meta?.seoDescription ?? '',
    feedback: approval.decisionComment ?? '',
    versions: toVersions(events),
    draftId: approval.draftId,
    submittedByUserId: approval.submittedByUserId,
    decidedByName: approval.decidedByName ?? undefined,
    selfApproved: approval.selfApproved,
    factCheck: approval.factCheck ?? null,
  };
}

async function base() {
  const agency = await getActiveAgency();
  if (!agency) throw new Error('Create an agency first.');
  return `/agencies/${agency.id}/approvals`;
}

export async function fetchApprovals(): Promise<ApprovalItem[]> {
  const data = await apiRequest<{ approvals: ApiApproval[] }>(await base());
  return data.approvals.map((approval) => toItem(approval));
}

export async function fetchApproval(approvalId: string): Promise<ApprovalItem> {
  const data = await apiRequest<{ approval: ApiApproval; events: ApiEvent[] }>(
    `${await base()}/${approvalId}`
  );
  return toItem(data.approval, data.events);
}

export async function submitForApprovalApi(draftId: string): Promise<ApprovalItem> {
  const data = await apiRequest<{ approval: ApiApproval }>(await base(), 'POST', { draftId });
  return toItem(data.approval);
}

export type DecisionAction = 'APPROVE' | 'REQUEST_CHANGES' | 'REJECT';

export async function decideApprovalApi(
  approvalId: string,
  action: DecisionAction,
  comment?: string
): Promise<ApprovalItem> {
  const data = await apiRequest<{ approval: ApiApproval; events: ApiEvent[] }>(
    `${await base()}/${approvalId}/decision`,
    'POST',
    { action, ...(comment?.trim() ? { comment: comment.trim() } : {}) }
  );
  return toItem(data.approval, data.events);
}

export async function cancelApprovalApi(approvalId: string, comment?: string): Promise<ApprovalItem> {
  const data = await apiRequest<{ approval: ApiApproval; events: ApiEvent[] }>(
    `${await base()}/${approvalId}/cancel`,
    'POST',
    comment?.trim() ? { comment: comment.trim() } : {}
  );
  return toItem(data.approval, data.events);
}

type MeFull = {
  user: { id: string };
  agencies: { id: string; name: string; role: string; tempRole?: string | null }[];
};

export async function fetchMyAccess(): Promise<{ userId: string; role: string; tempRole: string | null; roles: string[] }> {
  const me = await apiRequest<MeFull>('/me');
  let activeId: string | null = null;
  try {
    activeId = localStorage.getItem('agencyos_active_agency');
  } catch {
    activeId = null;
  }
  const agency = me.agencies.find((item) => item.id === activeId) ?? me.agencies[0];
  const role = agency?.role ?? 'VIEWER';
  const tempRole = agency?.tempRole ?? null;
  return {
    userId: me.user.id,
    role,
    tempRole,
    // Permissions are the union of the normal role and any active temporary role.
    roles: tempRole ? [role, tempRole] : [role],
  };
}

export type ClientReview = {
  status: 'NONE' | 'WAITING' | 'EXPIRED' | 'APPROVED' | 'CHANGES_REQUESTED';
  expiresAt: string | null;
  decidedAt: string | null;
  comment: string | null;
};

export async function fetchClientReviewApi(approvalId: string): Promise<ClientReview> {
  const data = await apiRequest<{ clientReview: ClientReview }>(`${await base()}/${approvalId}/client-review`);
  return data.clientReview;
}

export async function sendToClientApi(approvalId: string): Promise<{ link: string; expiresAt: string }> {
  return apiRequest<{ link: string; expiresAt: string }>(`${await base()}/${approvalId}/client-link`, 'POST', {});
}

export async function cancelClientLinkApi(approvalId: string): Promise<void> {
  await apiRequest(`${await base()}/${approvalId}/client-link`, 'DELETE');
}
