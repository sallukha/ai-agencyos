import { useState, useMemo } from 'react';
import { Plus, Bot } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { AIAgent, AgentCategory } from '../types';
import { SearchInput } from '../components/ui/SearchInput';
import { EmptyState } from '../components/ui/EmptyState';
import { AgentCard } from '../components/agents/AgentCard';
import { CreateAgentModal } from '../components/agents/CreateAgentModal';
import { AgentDetailModal } from '../components/agents/AgentDetailModal';

const CATEGORIES: Array<'All' | AgentCategory> = [
  'All',
  'SEO',
  'Content',
  'Research',
  'Social Media',
  'Reporting',
  'Lead Gen',
];

export function AgentsPage() {
  const { agents, getClientById, runAgent, toggleAgentStatus, deleteAgent } = useApp();
  const { addToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AgentCategory>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailAgent, setDetailAgent] = useState<AIAgent | null>(null);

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
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Agent</span>
        </button>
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
            </button>
          ))}
        </div>
      </div>

      {/* Agent Cards Grid */}
      {filteredAgents.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-5 w-5" />}
          title="No AI agents match your filters"
          description="Try clearing your search criteria or spin up a new specialized marketing assistant."
          actionLabel="Create New Agent"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAgents.map((agent) => {
            const clientName =
              agent.clientId === 'all'
                ? 'All Clients'
                : getClientById(agent.clientId)?.name || 'Agency Workspace';
            return (
              <AgentCard
                key={agent.id}
                agent={agent}
                clientName={clientName}
                onViewDetails={(a) => setDetailAgent(a)}
                onRunAgent={(a) => {
                  runAgent(a.id);
                  addToast({
                    title: `${a.name} executed`,
                    description: `Completed task for ${clientName}.`,
                    variant: 'success',
                  });
                }}
                onToggleStatus={(a) => {
                  toggleAgentStatus(a.id);
                  addToast({
                    title: `${a.name} ${a.status === 'active' ? 'paused' : 'activated'}`,
                    variant: 'info',
                  });
                }}
                onDelete={(a) => {
                  deleteAgent(a.id);
                  addToast({
                    title: `Removed ${a.name}`,
                    variant: 'warning',
                  });
                }}
              />
            );
          })}
        </div>
      )}

      <CreateAgentModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <AgentDetailModal
        agent={detailAgent}
        clientName={
          detailAgent
            ? detailAgent.clientId === 'all'
              ? 'All Clients'
              : getClientById(detailAgent.clientId)?.name || 'Agency Workspace'
            : ''
        }
        onClose={() => setDetailAgent(null)}
        onRun={(a) => {
          runAgent(a.id);
          addToast({
            title: `${a.name} executed`,
            description: 'Deliverable added to Recent Activity.',
            variant: 'success',
          });
        }}
        onToggleStatus={(a) => {
          toggleAgentStatus(a.id);
          setDetailAgent((prev) =>
            prev ? { ...prev, status: prev.status === 'active' ? 'paused' : 'active' } : null
          );
          addToast({
            title: `${a.name} ${a.status === 'active' ? 'paused' : 'activated'}`,
            variant: 'info',
          });
        }}
      />
    </div>
  );
}
