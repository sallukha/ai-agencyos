import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Building2,
  Bot,
  FileText,
  CheckSquare,
  Plus,
  ArrowRight,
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
import { StatCard } from '../components/ui/StatCard';
import { Avatar } from '../components/ui/Avatar';
import { fetchOverview, timeAgo, type OverviewData } from '../utils/overviewApi';

interface OutletContextType {
  onOpenQuickCreate: () => void;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function OverviewPage() {
  const navigate = useNavigate();
  const { onOpenQuickCreate } = useOutletContext<OutletContextType>();
  const { settings } = useApp();

  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState('');
  const [chartMetric, setChartMetric] = useState<'runs' | 'drafts'>('drafts');

  useEffect(() => {
    let cancelled = false;
    fetchOverview()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load overview');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activityIcon = (category: string) => {
    if (category === 'content') return <FileText className="h-4 w-4 text-[#635BFF]" />;
    if (category === 'approval') return <CheckSquare className="h-4 w-4 text-[#15803D]" />;
    return <Bot className="h-4 w-4 text-[#64748B]" />;
  };

  const counts = data?.counts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#111827]">
            {greeting()}, {settings.userName.split(' ')[0]}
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

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Clients"
          value={counts ? counts.clients : '-'}
          change="—"
          trend="neutral"
          comparison="active accounts"
          icon={<Building2 className="h-4 w-4" />}
          onClick={() => navigate('/clients')}
        />
        <StatCard
          label="Active AI Agents"
          value={counts ? counts.activeAgents : '-'}
          change="—"
          trend="neutral"
          comparison="ready to run"
          icon={<Bot className="h-4 w-4" />}
          onClick={() => navigate('/agents')}
        />
        <StatCard
          label="Drafts Created"
          value={counts ? counts.drafts : '-'}
          change="—"
          trend="neutral"
          comparison="in Content Studio"
          icon={<FileText className="h-4 w-4" />}
          onClick={() => navigate('/content-studio')}
        />
        <StatCard
          label="Pending Approvals"
          value={counts ? counts.pendingApprovals : '-'}
          change="—"
          trend="neutral"
          comparison="waiting for review"
          icon={<CheckSquare className="h-4 w-4" />}
          onClick={() => navigate('/approvals')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#111827]">Activity (Last 7 Days)</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Drafts created and AI agent runs completed across all clients.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start sm:self-auto">
              {(['drafts', 'runs'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setChartMetric(m)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    chartMetric === m
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#64748B] hover:text-[#111827]'
                  }`}
                >
                  {m === 'drafts' ? 'Drafts' : 'Agent Runs'}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data?.activity7d ?? []}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="overviewAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#635BFF" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#635BFF" stopOpacity={0.01} />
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
                  allowDecimals={false}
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
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  name={chartMetric === 'drafts' ? 'Drafts created' : 'Agent runs'}
                  stroke="#635BFF"
                  strokeWidth={2.25}
                  fill="url(#overviewAreaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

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
            {data && data.recentActivity.length === 0 && (
              <p className="text-sm text-[#64748B] py-6 text-center">
                No activity yet. Generate your first draft in Content Studio.
              </p>
            )}
            {(data?.recentActivity ?? []).slice(0, 6).map((item, i) => (
              <div
                key={`${item.happenedAt}-${i}`}
                onClick={() => navigate(`/clients/${item.clientId}`)}
                className="py-3 first:pt-1 last:pb-0 flex items-start gap-3 cursor-pointer hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="h-8 w-8 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center shrink-0 mt-0.5">
                  {activityIcon(item.category)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#111827] leading-snug line-clamp-2">
                      {item.title}
                    </p>
                    <span className="text-[11px] text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                      {timeAgo(item.happenedAt)}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">Recent Clients</h2>
            <p className="text-xs text-[#64748B] mt-0.5">Your newest client accounts.</p>
          </div>
          <Link
            to="/clients"
            className="text-xs font-semibold text-[#635BFF] hover:text-[#5248E5] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>View All{counts ? ` (${counts.clients})` : ''}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs font-semibold text-[#64748B]">
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Industry</th>
                <th className="px-5 py-3 text-right">Drafts</th>
                <th className="px-5 py-3 text-right">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-sm">
              {(data?.recentClients ?? []).map((client) => (
                <tr
                  key={client.id}
                  onClick={() => navigate(`/clients/${client.id}`)}
                  className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={client.name} accentColor="#635BFF" size="sm" />
                      <p className="font-medium text-[#111827]">{client.name}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#475569]">{client.industry || '-'}</td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#111827]">
                    {client.drafts}
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs text-[#64748B] tabular-nums">
                    {timeAgo(client.lastActivityAt)}
                  </td>
                </tr>
              ))}
              {data && data.recentClients.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-sm text-[#64748B]">
                    No clients yet. Add your first client to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
