import { useState } from 'react';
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
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/ui/Avatar';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { getAgentIcon } from '../components/agents/AgentCard';

type ClientTab = 'overview' | 'knowledge' | 'content' | 'tasks' | 'activity';

export function ClientDetailPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const {
    getClientById,
    documents,
    approvals,
    drafts,
    agents,
    activities,
    runAgent,
    updateClientStatus,
    deleteClient,
  } = useApp();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<ClientTab>('overview');
  const client = clientId ? getClientById(clientId) : undefined;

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
  const clientApprovals = approvals.filter((a) => a.clientId === client.id);
  const clientDrafts = drafts.filter((d) => d.clientId === client.id);
  const clientAgents = agents.filter((a) => a.clientId === client.id || a.clientId === 'all');
  const clientActivities = activities.filter((a) => a.clientId === client.id);

  const tabs: Array<{ id: ClientTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'knowledge', label: 'Knowledge Base', count: clientDocs.length },
    { id: 'content', label: 'Content', count: clientApprovals.length + clientDrafts.length },
    { id: 'tasks', label: 'AI Tasks', count: clientAgents.length },
    { id: 'activity', label: 'Activity', count: clientActivities.length },
  ];

  return (
    <div className="space-y-6">
      {/* Top Back & Client Header */}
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
                  <span>{client.industry}</span>
                  <span aria-hidden="true">·</span>
                  <span>{client.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#475569]">
                    <Globe className="h-3.5 w-3.5 text-[#94A3B8]" />
                    {client.website.replace(/^https?:\/\//, '')}
                  </span>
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
                onClick={() => navigate('/content-studio')}
                className="h-9 px-3.5 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <FilePenLine className="h-3.5 w-3.5" />
                <span>Generate Content</span>
              </button>
            </div>
          </div>

          {/* Workspace Tabs */}
          <div className="mt-6 pt-1 border-t border-[#E5E7EB] flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${activeTab === tab.id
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

      {/* Tab Content */}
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
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Account Lead</dt>
                <dd className="font-medium text-[#111827]">{client.accountLead || '—'}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Monthly Retainer</dt>
                <dd className="font-mono font-semibold text-[#111827] tabular-nums">
                  {client.monthlyRetainer || '—'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Active Projects</dt>
                <dd className="font-mono font-semibold text-[#111827] tabular-nums">
                  {client.activeProjects}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Indexed Docs</dt>
                <dd className="font-mono font-semibold text-[#111827] tabular-nums">
                  {clientDocs.length}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-[#64748B]">Last Activity</dt>
                <dd className="text-xs text-[#64748B]">{client.lastActivity}</dd>
              </div>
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
          {clientApprovals.length === 0 && clientDrafts.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-5 w-5" />}
              title="No content assets yet"
              description={`Create an SEO blog, caption pack, or brief for ${client.name} inside AI Content Studio.`}
              actionLabel="Open Content Studio"
              onAction={() => navigate('/content-studio')}
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#F1F5F9]">
              {clientApprovals.map((item) => (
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
              {clientDrafts.map((draft) => (
                <div
                  key={draft.id}
                  onClick={() => navigate('/content-studio')}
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

      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clientAgents.map((agent) => (
            <div
              key={agent.id}
              className="bg-white rounded-xl border border-[#E5E7EB] p-5 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="h-9 w-9 rounded-lg bg-[#635BFF]/[0.08] text-[#635BFF] flex items-center justify-center shrink-0">
                  {getAgentIcon(agent.iconKey)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#111827]">{agent.name}</h3>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2">{agent.description}</p>
                  <p className="text-xs text-[#64748B] mt-2 tabular-nums">
                    {agent.category} · {agent.executions} runs · Last run {agent.lastExecuted}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  runAgent(agent.id, client.id);
                  addToast({
                    title: `${agent.name} executed`,
                    description: `Completed run for ${client.name}.`,
                    variant: 'success',
                  });
                }}
                className="h-8 px-3 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Play className="h-3 w-3" />
                <span>Run</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="space-y-4">
          {clientActivities.length === 0 ? (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No recent activity logged"
              description={`Run an AI agent or generate content for ${client.name} to populate this timeline.`}
              actionLabel="Open Content Studio"
              onAction={() => navigate('/content-studio')}
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#F1F5F9]">
              {clientActivities.map((act) => (
                <div key={act.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{act.title}</p>
                    <p className="text-xs text-[#64748B] mt-1">{act.description}</p>
                  </div>
                  <span className="text-xs text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                    {act.timestamp}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
