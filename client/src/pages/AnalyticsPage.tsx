import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { ANALYTICS_DATASETS } from '../data/mockData';
import { StatCard } from '../components/ui/StatCard';
import { formatNumber } from '../utils/helpers';

type DateRangeKey = '7d' | '30d' | '90d';

export function AnalyticsPage() {
  const [range, setRange] = useState<DateRangeKey>('30d');
  const dataset = ANALYTICS_DATASETS[range];
  const successRate = ((dataset.successful / dataset.totalTasks) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header + Date Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Analytics &amp; Performance
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Monitor AI task throughput, execution reliability, credit consumption, and client output.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg self-start sm:self-auto">
          {(
            [
              { key: '7d', label: 'Last 7 Days' },
              { key: '30d', label: 'Last 30 Days' },
              { key: '90d', label: 'Last 90 Days' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setRange(item.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                range === item.key
                  ? 'bg-[#635BFF] text-white'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total AI Tasks"
          value={formatNumber(dataset.totalTasks)}
          change="+22.4%"
          trend="up"
          comparison="vs prior period"
          icon={<Activity className="h-4 w-4" />}
        />
        <StatCard
          label="Successful Executions"
          value={formatNumber(dataset.successful)}
          change={`${successRate}%`}
          trend="up"
          comparison="completion rate"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Failed Executions"
          value={formatNumber(dataset.failed)}
          change="-14.0%"
          trend="up"
          comparison="fewer retries"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <StatCard
          label="AI Credits Used"
          value={formatNumber(dataset.creditsUsed)}
          change="+11.8%"
          trend="neutral"
          comparison="within plan quota"
          icon={<Cpu className="h-4 w-4" />}
        />
        <StatCard
          label="Estimated Time Saved"
          value={`${dataset.timeSavedHours} hrs`}
          change="+26.1%"
          trend="up"
          comparison="agency capacity"
          icon={<Clock className="h-4 w-4" />}
        />
      </div>

      {/* Row 1 Charts: AI Usage Over Time + Task Execution by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#111827]">AI Usage Over Time</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Total agent runs executed across selected timeframe.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataset.usageOverTime} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="analyticsUsageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#635BFF" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#635BFF" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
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
                  dataKey="tasks"
                  name="AI Tasks"
                  stroke="#635BFF"
                  strokeWidth={2.25}
                  fill="url(#analyticsUsageGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#111827]">Task Execution by Category</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Distribution of completed marketing deliverables.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dataset.byCategory}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={126}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#334155', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="tasks" name="Tasks" radius={[0, 6, 6, 0]} barSize={20}>
                  {dataset.byCategory.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Row 2 Charts: Client Activity + Successful vs Failed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#111827]">Client Activity</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              AI tasks run and deliverables approved across top client accounts.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataset.clientActivity} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="client" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="tasks" name="AI Tasks" fill="#635BFF" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="approvals" name="Approved Assets" fill="#14B8A6" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#111827]">
              Successful vs Failed Executions
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Execution reliability tracking across agents and scheduled workflows.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataset.usageOverTime} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="success" stackId="a" name="Successful" fill="#14B8A6" radius={[0, 0, 4, 4]} barSize={24} />
                <Bar dataKey="failed" stackId="a" name="Failed" fill="#EF4444" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
