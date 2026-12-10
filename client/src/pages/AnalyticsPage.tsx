import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { FileText, CheckCircle2, Clock, Cpu } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { StatCard } from '../components/ui/StatCard';
import {
  fetchAnalytics,
  formatTokens,
  formatHours,
  typeLabel,
  statusLabel,
  type AnalyticsData,
} from '../utils/analyticsApi';

type Range = 7 | 30 | 90;

function BarList({
  rows,
  emptyText,
}: {
  rows: { label: string; value: number; hint?: string }[];
  emptyText: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) {
    return <p className="text-sm text-[#64748B] py-4">{emptyText}</p>;
  }
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-[#111827] truncate">{r.label}</span>
            <span className="text-xs text-[#64748B] tabular-nums shrink-0">
              {r.hint ? `${r.hint} · ` : ''}
              <strong className="text-[#111827]">{r.value}</strong>
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-[#F1F5F9]">
            <div
              className="h-1.5 rounded-full bg-[#635BFF]"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-[#E5E7EB] p-5 sm:p-6">
      <h2 className="text-base font-semibold text-[#111827] mb-4">{title}</h2>
      {children}
    </section>
  );
}

export function AnalyticsPage() {
  const [range, setRange] = useState<Range>(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');
    fetchAnalytics(range)
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load analytics');
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  const t = data?.totals;
  const approvalRate =
    t && t.approvalsSubmitted > 0
      ? `${Math.round((t.approvalsApproved / t.approvalsSubmitted) * 100)}% approved`
      : 'no approvals yet';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#111827]">
            Analytics
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Content, approvals and AI usage across your agency.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg self-start sm:self-auto">
          {([7, 30, 90] as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                range === r
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#64748B] hover:text-[#111827]'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Drafts Created"
          value={t ? t.draftsCreated : '-'}
          change="—"
          trend="neutral"
          comparison={`last ${range} days`}
          icon={<FileText className="h-4 w-4" />}
        />
        <StatCard
          label="Approved"
          value={t ? t.approvalsApproved : '-'}
          change="—"
          trend="neutral"
          comparison={approvalRate}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Avg Approval Time"
          value={t ? formatHours(t.avgTurnaroundHours) : '-'}
          change="—"
          trend="neutral"
          comparison="submit to decision"
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="AI Tokens Used"
          value={t ? formatTokens(t.tokensUsed) : '-'}
          change="—"
          trend="neutral"
          comparison={t ? `${t.runsSucceeded} of ${t.runsTotal} agent runs succeeded` : ''}
          icon={<Cpu className="h-4 w-4" />}
        />
      </div>

      <Panel title="Daily activity">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data?.byDay ?? []}
              margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 12 }}
                interval="preserveStartEnd"
                minTickGap={24}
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
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="monotone"
                dataKey="drafts"
                name="Drafts created"
                stroke="#635BFF"
                strokeWidth={2}
                fill="#635BFF"
                fillOpacity={0.12}
              />
              <Area
                type="monotone"
                dataKey="approved"
                name="Approved"
                stroke="#14B8A6"
                strokeWidth={2}
                fill="#14B8A6"
                fillOpacity={0.12}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Drafts by content type">
          <BarList
            emptyText="No drafts in this period."
            rows={(data?.draftsByType ?? []).map((r) => ({
              label: typeLabel(r.type),
              value: r.count,
            }))}
          />
        </Panel>

        <Panel title="Approvals by status">
          <BarList
            emptyText="No approvals in this period."
            rows={(data?.approvalsByStatus ?? []).map((r) => ({
              label: statusLabel(r.status),
              value: r.count,
            }))}
          />
        </Panel>

        <Panel title="Top clients by drafts">
          <BarList
            emptyText="No clients yet."
            rows={(data?.topClients ?? []).map((r) => ({
              label: r.name,
              value: r.drafts,
              hint: `${r.approved} approved`,
            }))}
          />
        </Panel>

        <Panel title="AI agents">
          <BarList
            emptyText="No agents yet."
            rows={(data?.agents ?? []).map((r) => ({
              label: r.name,
              value: r.runs,
              hint: `${r.succeeded} ok · ${formatTokens(r.tokens)} tokens`,
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
