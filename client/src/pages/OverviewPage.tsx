import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Building2,
  Bot,
  CheckCircle2,
  Clock,
  Plus,
  ArrowRight,
  Play,
  FileText,
  Radar,
  BookOpen,
  CheckSquare,
  GitBranch,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { AI_ACTIVITY_7D } from '../data/mockData';
import { AIAgent } from '../types';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Avatar } from '../components/ui/Avatar';
import { getAgentIcon } from '../components/agents/AgentCard';
import { AgentDetailModal } from '../components/agents/AgentDetailModal';

interface OutletContextType {
  onOpenQuickCreate: () => void;
}

export function OverviewPage() {
  const navigate = useNavigate();
  const { onOpenQuickCreate } = useOutletContext<OutletContextType>();
  const {
    clients,
    agents,
    activities,
    tasksCompleted,
    timeSavedHours,
    runAgent,
    toggleAgentStatus,
    getClientById,
    settings,
  } = useApp();
  const { addToast } = useToast();

  const [chartMetric, setChartMetric] = useState<'tasks' | 'hoursSaved'>('tasks');
  const [selectedAgent, setSelectedAgent] = useState<AIAgent | null>(null);

  const activeAgentsCount = agents.filter((a) => a.status === 'active').length;
  const featuredAgents = agents.slice(0, 4);
  const recentClients = clients.slice(0, 6);

  const activityIcon = (category: string) => {
    switch (category) {
      case 'content':
        return <FileText className="h-4 w-4 text-[#635BFF]" />;
      case 'research':
        return <Radar className="h-4 w-4 text-[#14B8A6]" />;
      case 'knowledge':
        return <BookOpen className="h-4 w-4 text-[#2563EB]" />;
      case 'approval':
        return <CheckSquare className="h-4 w-4 text-[#15803D]" />;
      case 'workflow':
        return <GitBranch className="h-4 w-4 text-[#635BFF]" />;
      default:
        return <Bot className="h-4 w-4 text-[#64748B]" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#111827]">
            Good morning, {settings.userName.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Here&apos;s what&apos;s happening with your agency today.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenQuickCreate}
          className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Create AI Task</span>
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Clients"
          value={clients.length}
          change="+18.2%"
          trend="up"
          comparison="vs last month"
          icon={<Building2 className="h-4 w-4" />}
          onClick={() => navigate('/clients')}
        />
        <StatCard
          label="Active AI Agents"
          value={activeAgentsCount}
          change="+2 active"
          trend="up"
          comparison="vs last month"
          icon={<Bot className="h-4 w-4" />}
          onClick={() => navigate('/agents')}
        />
        <StatCard
          label="Tasks Completed"
          value={tasksCompleted}
          change="+24.6%"
          trend="up"
          comparison="vs last month"
          icon={<CheckCircle2 className="h-4 w-4" />}
          onClick={() => navigate('/analytics')}
        />
        <StatCard
          label="Time Saved"
          value={`${timeSavedHours} hours`}
          change="+19.4%"
          trend="up"
          comparison="vs last month"
          icon={<Clock className="h-4 w-4" />}
          onClick={() => navigate('/analytics')}
        />
      </div>

      {/* Main Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* AI Activity Chart */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#111827]">AI Activity (Last 7 Days)</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Daily AI task executions and team hours recovered across all client accounts.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartMetric('tasks')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chartMetric === 'tasks'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                AI Tasks
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('hoursSaved')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  chartMetric === 'hoursSaved'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                Hours Saved
              </button>
            </div>
          </div>

          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={AI_ACTIVITY_7D} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="overviewAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={chartMetric === 'tasks' ? '#635BFF' : '#14B8A6'}
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="100%"
                      stopColor={chartMetric === 'tasks' ? '#635BFF' : '#14B8A6'}
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '10px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  name={chartMetric === 'tasks' ? 'Tasks Executed' : 'Hours Saved'}
                  stroke={chartMetric === 'tasks' ? '#635BFF' : '#14B8A6'}
                  strokeWidth={2.25}
                  fill="url(#overviewAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="lg:col-span-5 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#111827]">Recent Activity</h2>
            <Link
              to="/approvals"
              className="text-xs font-medium text-[#635BFF] hover:text-[#5248E5] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Review Queue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#F1F5F9] flex-1">
            {activities.slice(0, 5).map((item) => (
              <div
                key={item.id}
                onClick={() => item.clientId && navigate(`/clients/${item.clientId}`)}
                className={`py-3 first:pt-1 last:pb-0 flex items-start gap-3 ${
                  item.clientId ? 'cursor-pointer hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors' : ''
                }`}
              >
                <div className="h-8 w-8 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center shrink-0 mt-0.5">
                  {activityIcon(item.category)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#111827] leading-snug">{item.title}</p>
                    <span className="text-[11px] text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Active AI Agents */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">Active AI Agents</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Core autonomous marketing assistants currently operating for your agency.
            </p>
          </div>
          <Link
            to="/agents"
            className="text-xs font-semibold text-[#635BFF] hover:text-[#5248E5] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Manage All Agents</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {featuredAgents.map((agent) => (
            <div
              key={agent.id}
              className="bg-white rounded-xl border border-[#E5E7EB] hover:border-[#CBD5E1] transition-colors p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-9 rounded-lg bg-[#635BFF]/[0.08] text-[#635BFF] flex items-center justify-center shrink-0">
                    {getAgentIcon(agent.iconKey)}
                  </div>
                  <StatusBadge status={agent.status} />
                </div>
                <h3 className="text-sm font-semibold text-[#111827] mt-3">{agent.name}</h3>
                <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                  {agent.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                <span className="text-xs text-[#64748B] tabular-nums">
                  <strong className="text-[#111827] font-mono">{agent.executions}</strong> runs
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAgent(agent)}
                    className="text-xs font-semibold text-[#635BFF] hover:text-[#5248E5] whitespace-nowrap"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    aria-label={`Run ${agent.name}`}
                    onClick={() => {
                      runAgent(agent.id);
                      addToast({
                        title: `${agent.name} executed`,
                        description: 'Task completed and added to Recent Activity.',
                        variant: 'success',
                      });
                    }}
                    className="h-7 w-7 rounded-md bg-[#F8FAFC] border border-[#E5E7EB] hover:border-[#635BFF] hover:text-[#635BFF] flex items-center justify-center text-[#475569] transition-colors"
                  >
                    <Play className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Clients */}
      <section className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">Recent Clients</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Active agency accounts and most recent operational activity.
            </p>
          </div>
          <Link
            to="/clients"
            className="text-xs font-semibold text-[#635BFF] hover:text-[#5248E5] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>View All ({clients.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs font-semibold text-[#64748B]">
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Industry</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Active Projects</th>
                <th className="px-5 py-3 text-right">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-sm">
              {recentClients.map((client) => (
                <tr
                  key={client.id}
                  onClick={() => navigate(`/clients/${client.id}`)}
                  className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={client.name} accentColor={client.accentColor} size="sm" />
                      <div>
                        <p className="font-medium text-[#111827]">{client.name}</p>
                        <p className="text-xs text-[#64748B]">{client.location}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#475569]">{client.industry}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={client.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#111827]">
                    {client.activeProjects}
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs text-[#64748B] tabular-nums">
                    {client.lastActivity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AgentDetailModal
        agent={selectedAgent}
        clientName={
          selectedAgent
            ? selectedAgent.clientId === 'all'
              ? 'All Clients'
              : getClientById(selectedAgent.clientId)?.name || 'Agency Workspace'
            : ''
        }
        onClose={() => setSelectedAgent(null)}
        onRun={(agent) => {
          runAgent(agent.id);
          addToast({
            title: `${agent.name} executed`,
            description: 'Execution logged and dashboard metrics updated.',
            variant: 'success',
          });
        }}
        onToggleStatus={(agent) => {
          toggleAgentStatus(agent.id);
          setSelectedAgent((prev) =>
            prev ? { ...prev, status: prev.status === 'active' ? 'paused' : 'active' } : null
          );
          addToast({
            title: `${agent.name} ${agent.status === 'active' ? 'paused' : 'activated'}`,
            variant: 'info',
          });
        }}
      />
    </div>
  );
}
