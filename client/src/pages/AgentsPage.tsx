import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Bot } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { AIAgent, AgentCategory } from '../types';
import { archiveAgentApi, fetchAgents, setAgentPausedApi } from '../utils/agentsApi';
import { fetchMyAccess } from '../utils/approvalsApi';
import { SearchInput } from '../components/ui/SearchInput';
import { EmptyState } from '../components/ui/EmptyState';
import { AgentCard } from '../components/agents/AgentCard';
import { CreateAgentModal } from '../components/agents/CreateAgentModal';
import { AgentDetailModal } from '../components/agents/AgentDetailModal';
import { RunAgentModal } from '../components/agents/RunAgentModal';

const CATEGORIES: Array<'All' | AgentCategory> = [
  'All',
  'SEO',
  'Content',
  'Research',
  'Social Media',
  'Reporting',
  'Lead Gen',
];

// In categories mein abhi koi agent nahi hai. Tab dikhte hain par "Coming soon" ke saath.
const COMING_SOON: Partial<Record<AgentCategory, string>> = {
  Reporting: 'Reporting agents need real analytics data. They will arrive after Google Search Console is connected.',
  'Lead Gen': 'Lead generation agents need a safe way to find leads. This is planned for a later release.',
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Please try again.');

export function AgentsPage() {
  const { addToast } = useToast();

  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AgentCategory>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailAgent, setDetailAgent] = useState<AIAgent | null>(null);
  const [runView, setRunView] = useState<{ agent: AIAgent; runId: string | null } | null>(null);

  const canManage = roles.some((r) => r === 'OWNER' || r === 'ADMIN');
  const canRun = roles.some((r) => r === 'OWNER' || r === 'ADMIN' || r === 'EDITOR');

  const reload = useCallback(
    () =>
      fetchAgents()
        .then(setAgents)
        .catch(() => undefined),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAgents(), fetchMyAccess()])
      .then(([items, me]) => {
        if (cancelled) return;
        setAgents(items);
        setRoles(me.roles);
      })
      .catch((error: unknown) => {
        if (!cancelled) addToast({ title: 'Could not load agents', description: errorText(error), variant: 'error' });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agents.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (
        q &&
        !a.name.toLowerCase().includes(q) &&
        !a.description.toLowerCase().includes(q) &&
        !a.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [agents, categoryFilter, search, statusFilter]);

  const activeCount = agents.filter((a) => a.status === 'active').length;

  const handleToggle = async (agent: AIAgent) => {
    try {
      const updated = await setAgentPausedApi(agent.id, agent.status === 'active');
      const merged: AIAgent = { ...updated, executions: agent.executions, lastExecuted: agent.lastExecuted };
      setAgents((prev) => prev.map((a) => (a.id === agent.id ? merged : a)));
      setDetailAgent((prev) => (prev && prev.id === agent.id ? merged : prev));
      addToast({
        title: `${agent.name} ${merged.status === 'paused' ? 'paused' : 'activated'}`,
        variant: 'info',
      });
    } catch (error) {
      addToast({ title: 'Could not update agent', description: errorText(error), variant: 'error' });
    }
  };

  const handleArchive = async (agent: AIAgent) => {
    if (!window.confirm(`Archive "${agent.name}"? Past runs and drafts stay available.`)) return;
    try {
      await archiveAgentApi(agent.id);
      setAgents((prev) => prev.filter((a) => a.id !== agent.id));
      setDetailAgent((prev) => (prev && prev.id === agent.id ? null : prev));
      addToast({ title: `Archived ${agent.name}`, variant: 'warning' });
    } catch (error) {
      addToast({ title: 'Could not archive agent', description: errorText(error), variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">AI Agents</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Create, manage and monitor your AI-powered marketing assistants.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Agent</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search agents by name, skill, or description..."
            className="w-full md:max-w-sm"
          />

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg">
              {(['all', 'active', 'paused'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  {status === 'all'
                    ? `All (${agents.length})`
                    : status === 'active'
                    ? `Active (${activeCount})`
                    : `Paused (${agents.length - activeCount})`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-[#635BFF]/[0.09] text-[#635BFF]'
                  : 'text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC]'
              }`}
            >
              {cat}
              {cat !== 'All' && COMING_SOON[cat] && (
                <span className="ml-1.5 text-[10px] font-semibold text-[#94A3B8]">Soon</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Agent Cards Grid */}
      {loading ? (
        <p className="text-sm text-[#64748B]">Loading agents...</p>
      ) : categoryFilter !== 'All' && COMING_SOON[categoryFilter] && filteredAgents.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-5 w-5" />}
          title={`${categoryFilter} agents are coming soon`}
          description={COMING_SOON[categoryFilter] ?? ''}
        />
      ) : filteredAgents.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-5 w-5" />}
          title={agents.length === 0 ? 'No AI agents yet' : 'No AI agents match your filters'}
          description={
            agents.length === 0
              ? 'Create your first agent from a ready-made template and run it for any client.'
              : 'Try clearing your search criteria or create a new assistant.'
          }
          actionLabel={canManage ? 'Create New Agent' : undefined}
          onAction={canManage ? () => setCreateOpen(true) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAgents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              clientName="Any client (chosen when you run it)"
              canManage={canManage}
              canRun={canRun}
              onViewDetails={(a) => setDetailAgent(a)}
              onRunAgent={(a) => setRunView({ agent: a, runId: null })}
              onToggleStatus={(a) => void handleToggle(a)}
              onDelete={(a) => void handleArchive(a)}
            />
          ))}
        </div>
      )}

      <CreateAgentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(agent) => setAgents((prev) => [agent, ...prev])}
      />

      <AgentDetailModal
        agent={detailAgent}
        canManage={canManage}
        canRun={canRun}
        onClose={() => setDetailAgent(null)}
        onRun={(a) => {
          setDetailAgent(null);
          setRunView({ agent: a, runId: null });
        }}
        onOpenRun={(a, runId) => {
          setDetailAgent(null);
          setRunView({ agent: a, runId });
        }}
        onToggleStatus={(a) => void handleToggle(a)}
      />

      <RunAgentModal
        key={runView ? `${runView.agent.id}-${runView.runId ?? 'new'}` : 'closed'}
        open={Boolean(runView)}
        agent={runView?.agent ?? null}
        initialRunId={runView?.runId ?? null}
        onClose={() => setRunView(null)}
        onFinished={() => void reload()}
      />
    </div>
  );
}
