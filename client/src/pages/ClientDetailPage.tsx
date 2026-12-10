import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Globe,
  FilePenLine,
  Upload,
  FileText,
  Play,
  Building2,
  CheckSquare,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/ui/Avatar';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { fetchDrafts } from '../utils/contentApi';
import { fetchApprovals } from '../utils/approvalsApi';
import { fetchAgents, fetchRuns, formatRunDate, type AgentRunItem } from '../utils/agentsApi';
import type { ApprovalItem, GeneratedContentItem } from '../types';

type ClientTab = 'overview' | 'knowledge' | 'content' | 'runs';

const RUN_LABEL: Record<string, string> = {
  QUEUED: 'Queued',
  RUNNING: 'Running',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
};

export function ClientDetailPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const { getClientById, documents, updateClientStatus, deleteClient } = useApp();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<ClientTab>('overview');
  const [drafts, setDrafts] = useState<GeneratedContentItem[]>([]);
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [runs, setRuns] = useState<AgentRunItem[]>([]);
  const [agentNames, setAgentNames] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState('');

  const client = clientId ? getClientById(clientId) : undefined;

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setLoadError('');
    Promise.all([fetchDrafts(clientId), fetchApprovals(), fetchRuns(), fetchAgents()])
      .then(([draftItems, approvalItems, runItems, agentItems]) => {
        if (cancelled) return;
        setDrafts(draftItems);
        setApprovals(approvalItems.filter((a) => a.clientId === clientId));
        setRuns(runItems.filter((r) => r.clientId === clientId));
        setAgentNames(Object.fromEntries(agentItems.map((a) => [a.id, a.name])));
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Could not load client activity.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (!client) {
    return (
      <EmptyState
        icon={<Building2 className="h-5 w-5" />}
        title="Client workspace not found"
        description="This client may have been removed or the link is outdated."
        actionLabel="Back to Clients"
        onAction={() => navigate('/clients')}
      />
    );
  }

  const clientDocs = documents.filter((d) => d.clientId === client.id);
  const approvalDraftIds = new Set(approvals.map((a) => a.draftId));
  const looseDrafts = drafts.filter((d) => !approvalDraftIds.has(d.id));
  const pendingApprovals = approvals.filter((a) => a.status === 'pending').length;
  const studioLink = (draftId: string) =>
    `/content-studio?client=${encodeURIComponent(client.id)}&draft=${encodeURIComponent(draftId)}`;

  const tabs: Array<{ id: ClientTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'knowledge', label: 'Knowledge Base', count: clientDocs.length },
    { id: 'content', label: 'Content', count: approvals.length + looseDrafts.length },
    { id: 'runs', label: 'AI Runs', count: runs.length },
  ];

  const meta = [client.industry, client.location, client.website?.replace(/^https?:\/\//, '')].filter(Boolean);

  return (
    <div className="space-y-6">
      {loadError && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {loadError}
        </div>
      )}

      <div className="space-y-4">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Clients</span>
        </Link>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <Avatar name={client.name} accentColor={client.accentColor} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                    {client.name}
                  </h1>
                  <StatusBadge status={client.status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] mt-1.5">
                  {meta.map((item, index) => (
                    <span key={`${item}-${index}`} className="inline-flex items-center gap-2.5">
                      {index > 0 && <span aria-hidden="true">·</span>}
                      {index === meta.length - 1 && client.website ? (
                        <span className="inline-flex items-center gap-1 text-[#475569]">
                          <Globe className="h-3.5 w-3.5 text-[#94A3B8]" />
                          {item}
                        </span>
                      ) : (
                        <span>{item}</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <select
                aria-label="Update client status"
                value={client.status}
                onChange={(e) => {
                  const status = e.target.value as typeof client.status;
                  void updateClientStatus(client.id, status)
                    .then(() => addToast({
                      title: 'Client status updated',
                      description: `${client.name} marked as ${status}.`,
                      variant: 'info',
                    }))
                    .catch((error: unknown) => addToast({
                      title: 'Could not update client status',
                      description: error instanceof Error ? error.message : 'Please try again.',
                      variant: 'error',
                    }));
                }}
                className="h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#111827] focus:outline-none focus:border-[#635BFF]"
              >
                <option value="active">Status: Active</option>
                <option value="onboarding">Status: Onboarding</option>
                <option value="paused">Status: Paused</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  if (!window.confirm(`Archive ${client.name}?`)) return;
                  void deleteClient(client.id)
                    .then(() => {
                      addToast({ title: 'Client archived', description: `${client.name} has been archived.`, variant: 'info' });
                      navigate('/clients');
                    })
                    .catch((error: unknown) => addToast({
                      title: 'Could not archive client',
                      description: error instanceof Error ? error.message : 'Please try again.',
                      variant: 'error',
                    }));
                }}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-red-50 text-xs font-semibold text-[#DC2626] whitespace-nowrap"
              >
                Archive
              </button>

              <button
                type="button"
                onClick={() => navigate('/knowledge-base')}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Doc</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/content-studio?client=${encodeURIComponent(client.id)}`)}
                className="h-9 px-3.5 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <FilePenLine className="h-3.5 w-3.5" />
                <span>Generate Content</span>
              </button>
            </div>
          </div>

          <div className="mt-6 pt-1 border-t border-[#E5E7EB] flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'border-[#635BFF] text-[#635BFF]'
                    : 'border-transparent text-[#64748B] hover:text-[#111827]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="text-xs font-mono tabular-nums opacity-75">{tab.count}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Business Overview</h2>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">{client.description || 'Not added yet.'}</p>
            </div>
            <div className="pt-5 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <h3 className="text-xs font-semibold text-[#64748B]">Brand Voice</h3>
                <p className="text-sm text-[#111827] mt-1.5 leading-relaxed">{client.brandVoice || 'Not added yet.'}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#64748B]">Target Audience</h3>
                <p className="text-sm text-[#111827] mt-1.5 leading-relaxed">
                  {client.targetAudience || 'Not added yet.'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111827]">Account Summary</h2>
            <dl className="divide-y divide-[#F1F5F9] text-sm">
              {[
                ['Documents', clientDocs.length],
                ['Drafts in Studio', looseDrafts.length],
                ['Approvals', approvals.length],
                ['Pending approvals', pendingApprovals],
                ['Agent runs', runs.length],
              ].map(([label, value]) => (
                <div key={label} className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#64748B]">{label}</dt>
                  <dd className="font-mono font-semibold text-[#111827] tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'knowledge' && (
        <div className="space-y-4">
          {clientDocs.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No documents uploaded yet"
              description={`Upload brand books, service brochures, or FAQs for ${client.name} to ground AI agents.`}
              actionLabel="Go to Knowledge Base"
              onAction={() => navigate('/knowledge-base')}
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#F1F5F9]">
              {clientDocs.map((doc) => (
                <div key={doc.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#635BFF] shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827] truncate">{doc.name}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {doc.type} · {doc.size} · {doc.chunks} chunks · Uploaded {doc.uploadDate}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'content' && (
        <div className="space-y-4">
          {approvals.length === 0 && looseDrafts.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No content assets yet"
              description={`Create an SEO blog, caption pack, or brief for ${client.name} inside AI Content Studio.`}
              actionLabel="Open Content Studio"
              onAction={() => navigate(`/content-studio?client=${encodeURIComponent(client.id)}`)}
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#F1F5F9]">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate('/approvals')}
                  className="p-5 hover:bg-[#F8FAFC] cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827] truncate">{item.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {item.contentType} · Submitted by {item.submittedBy} · {item.submittedDate}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
              {looseDrafts.map((draft) => (
                <div
                  key={draft.id}
                  onClick={() => navigate(studioLink(draft.id))}
                  className="p-5 hover:bg-[#F8FAFC] cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827] truncate">{draft.title}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {draft.contentType} · Draft ({draft.wordCount} words) · {draft.updatedAt}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#64748B]">Studio Draft</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'runs' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/agents')}
              className="h-9 px-3.5 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run an agent</span>
            </button>
          </div>
          {runs.length === 0 ? (
            <EmptyState
              icon={<Play className="h-5 w-5" />}
              title="No agent runs yet"
              description={`Run an AI agent for ${client.name} and the result will show up here.`}
              actionLabel="Go to AI Agents"
              onAction={() => navigate('/agents')}
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#F1F5F9]">
              {runs.map((run) => (
                <div key={run.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827] truncate">
                      {agentNames[run.agentId] ?? 'AI agent'}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">{run.task}</p>
                    <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                      {RUN_LABEL[run.status] ?? run.status} · {formatRunDate(run.createdAt)}
                    </p>
                  </div>
                  {run.status === 'SUCCEEDED' && run.draftId && (
                    <button
                      type="button"
                      onClick={() => navigate(studioLink(run.draftId as string))}
                      className="h-8 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#635BFF] whitespace-nowrap shrink-0"
                    >
                      Open draft
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
