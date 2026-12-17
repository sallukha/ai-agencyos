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
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {loadError}
        </div>
      )}

      <div className="space-y-4">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Clients</span>
        </Link>

        <div className="bg-surface rounded-xl border border-line p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <Avatar name={client.name} accentColor={client.accentColor} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
                    {client.name}
                  </h1>
                  <StatusBadge status={client.status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted mt-1.5">
                  {meta.map((item, index) => (
                    <span key={`${item}-${index}`} className="inline-flex items-center gap-2.5">
                      {index > 0 && <span aria-hidden="true">·</span>}
                      {index === meta.length - 1 && client.website ? (
                        <span className="inline-flex items-center gap-1 text-body">
                          <Globe className="h-3.5 w-3.5 text-faint" />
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
                className="h-9 px-3 rounded-lg border border-line bg-surface text-xs font-medium text-ink focus:outline-none focus:border-brand"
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
                className="h-9 px-3.5 rounded-lg border border-line bg-surface hover:bg-red-50 text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap"
              >
                Archive
              </button>

              <button
                type="button"
                onClick={() => navigate('/knowledge-base')}
                className="h-9 px-3.5 rounded-lg border border-line bg-surface hover:bg-canvas text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Doc</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/content-studio?client=${encodeURIComponent(client.id)}`)}
                className="h-9 px-3.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <FilePenLine className="h-3.5 w-3.5" />
                <span>Generate Content</span>
              </button>
            </div>
          </div>

          <div className="mt-6 pt-1 border-t border-line flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'border-brand text-brand'
                    : 'border-transparent text-muted hover:text-ink'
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
          <div className="lg:col-span-2 bg-surface rounded-xl border border-line p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-ink">Business Overview</h2>
              <p className="text-sm text-body mt-2 leading-relaxed">{client.description || 'Not added yet.'}</p>
            </div>
            <div className="pt-5 border-t border-line-soft grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <h3 className="text-xs font-semibold text-muted">Brand Voice</h3>
                <p className="text-sm text-ink mt-1.5 leading-relaxed">{client.brandVoice || 'Not added yet.'}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-muted">Target Audience</h3>
                <p className="text-sm text-ink mt-1.5 leading-relaxed">
                  {client.targetAudience || 'Not added yet.'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-surface rounded-xl border border-line p-6 space-y-4">
            <h2 className="text-sm font-semibold text-ink">Account Summary</h2>
            <dl className="divide-y divide-line-soft text-sm">
              {[
                ['Documents', clientDocs.length],
                ['Drafts in Studio', looseDrafts.length],
                ['Approvals', approvals.length],
                ['Pending approvals', pendingApprovals],
                ['Agent runs', runs.length],
              ].map(([label, value]) => (
                <div key={label} className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">{value}</dd>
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
            <div className="bg-surface rounded-xl border border-line divide-y divide-line-soft">
              {clientDocs.map((doc) => (
                <div key={doc.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-canvas border border-line flex items-center justify-center text-brand shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{doc.name}</p>
                      <p className="text-xs text-muted mt-0.5">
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
            <div className="bg-surface rounded-xl border border-line divide-y divide-line-soft">
              {approvals.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate('/approvals')}
                  className="p-5 hover:bg-canvas cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
                    <p className="text-xs text-muted mt-0.5">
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
                  className="p-5 hover:bg-canvas cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{draft.title}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {draft.contentType} · Draft ({draft.wordCount} words) · {draft.updatedAt}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-muted">Studio Draft</span>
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
              className="h-9 px-3.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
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
            <div className="bg-surface rounded-xl border border-line divide-y divide-line-soft">
              {runs.map((run) => (
                <div key={run.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {agentNames[run.agentId] ?? 'AI agent'}
                    </p>
                    <p className="text-xs text-muted mt-0.5 line-clamp-2">{run.task}</p>
                    <p className="text-xs text-muted mt-1 tabular-nums">
                      {RUN_LABEL[run.status] ?? run.status} · {formatRunDate(run.createdAt)}
                    </p>
                  </div>
                  {run.status === 'SUCCEEDED' && run.draftId && (
                    <button
                      type="button"
                      onClick={() => navigate(studioLink(run.draftId as string))}
                      className="h-8 px-3 rounded-lg border border-line bg-surface hover:bg-canvas text-xs font-semibold text-brand whitespace-nowrap shrink-0"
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
