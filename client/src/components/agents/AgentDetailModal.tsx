import { useEffect, useMemo, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { AIAgent } from '../../types';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { getAgentIcon } from './AgentCard';
import { fetchRuns, formatRunDate, type AgentRunItem } from '../../utils/agentsApi';

interface AgentDetailModalProps {
  agent: AIAgent | null;
  canManage?: boolean;
  canRun?: boolean;
  onClose: () => void;
  onRun: (agent: AIAgent) => void;
  onOpenRun?: (agent: AIAgent, runId: string) => void;
  onToggleStatus: (agent: AIAgent) => void;
}

const STATUS_LABEL: Record<AgentRunItem['status'], string> = {
  QUEUED: 'Queued',
  RUNNING: 'Running',
  SUCCEEDED: 'Completed',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
};

const STATUS_COLOR: Record<AgentRunItem['status'], string> = {
  QUEUED: 'text-[#64748B]',
  RUNNING: 'text-[#635BFF]',
  SUCCEEDED: 'text-[#15803D]',
  FAILED: 'text-[#DC2626]',
  CANCELLED: 'text-[#64748B]',
};

export function AgentDetailModal({
  agent,
  canManage = true,
  canRun = true,
  onClose,
  onRun,
  onOpenRun,
  onToggleStatus,
}: AgentDetailModalProps) {
  const [runs, setRuns] = useState<AgentRunItem[]>([]);
  const [loading, setLoading] = useState(false);
  const agentId = agent?.id ?? null;

  useEffect(() => {
    if (!agentId) return;
    let cancelled = false;
    setLoading(true);
    fetchRuns(agentId)
      .then((items) => {
        if (!cancelled) setRuns(items);
      })
      .catch(() => {
        if (!cancelled) setRuns([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [agentId]);

  const stats = useMemo(() => {
    const finished = runs.filter((r) => r.status === 'SUCCEEDED' || r.status === 'FAILED');
    const succeeded = runs.filter((r) => r.status === 'SUCCEEDED');
    const rate = finished.length > 0 ? Math.round((succeeded.length / finished.length) * 100) : null;
    const durations = succeeded
      .filter((r) => r.startedAt && r.finishedAt)
      .map((r) => (new Date(r.finishedAt as string).getTime() - new Date(r.startedAt as string).getTime()) / 1000);
    const avg = durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;
    return { rate, avg };
  }, [runs]);

  if (!agent) return null;

  const paused = agent.status === 'paused';

  return (
    <Modal
      open={Boolean(agent)}
      onClose={onClose}
      title={agent.name}
      description={`${agent.category} · ${agent.model} · Works for any client`}
      size="lg"
      footer={
        <>
          {canManage && (
            <button
              type="button"
              onClick={() => onToggleStatus(agent)}
              className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827] inline-flex items-center gap-2"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span>{paused ? 'Activate Agent' : 'Pause Agent'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!canRun || paused}
            onClick={() => onRun(agent)}
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium inline-flex items-center gap-2"
          >
            <Play className="h-4 w-4" />
            <span>Run Agent Now</span>
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-4">
          <div className="h-11 w-11 rounded-lg bg-[#635BFF]/[0.08] text-[#635BFF] flex items-center justify-center shrink-0">
            {getAgentIcon(agent.iconKey)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <StatusBadge status={agent.status} />
              <span className="text-xs text-[#64748B]">Last run {agent.lastExecuted}</span>
            </div>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">{agent.description}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#E5E7EB]">
          <div>
            <p className="text-xs text-[#64748B]">Recent Runs</p>
            <p className="text-lg font-bold text-[#111827] mt-1 tabular-nums font-mono">{runs.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Success Rate</p>
            <p className="text-lg font-bold text-[#15803D] mt-1 tabular-nums font-mono">
              {stats.rate === null ? '-' : `${stats.rate}%`}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Avg. Duration</p>
            <p className="text-lg font-bold text-[#111827] mt-1 tabular-nums font-mono">
              {stats.avg === null ? '-' : `${stats.avg}s`}
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-[#111827] mb-2">Agent Instructions</h4>
          <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm text-[#334155] leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
            {agent.instructions}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-[#111827] mb-2">Recent Runs</h4>
          {loading ? (
            <p className="text-xs text-[#64748B]">Loading runs...</p>
          ) : runs.length === 0 ? (
            <p className="text-xs text-[#64748B]">This agent has not been run yet.</p>
          ) : (
            <div className="space-y-1 max-h-56 overflow-y-auto">
              {runs.slice(0, 8).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onOpenRun?.(agent, r.id)}
                  className="w-full text-left flex items-center justify-between gap-3 py-2 px-2 rounded-lg hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#111827] truncate">{r.task}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                      {r.clientName} · {r.triggeredByName} · {formatRunDate(r.createdAt)}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${STATUS_COLOR[r.status]}`}>
                    {STATUS_LABEL[r.status]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
