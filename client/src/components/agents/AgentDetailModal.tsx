import { Play, Pause } from 'lucide-react';
import { AIAgent } from '../../types';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { getAgentIcon } from './AgentCard';

interface AgentDetailModalProps {
  agent: AIAgent | null;
  clientName: string;
  onClose: () => void;
  onRun: (agent: AIAgent) => void;
  onToggleStatus: (agent: AIAgent) => void;
}

export function AgentDetailModal({
  agent,
  clientName,
  onClose,
  onRun,
  onToggleStatus,
}: AgentDetailModalProps) {
  if (!agent) return null;

  return (
    <Modal
      open={Boolean(agent)}
      onClose={onClose}
      title={agent.name}
      description={`${agent.category} · ${agent.model} · Assigned to ${clientName}`}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={() => onToggleStatus(agent)}
            className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827] inline-flex items-center gap-2"
          >
            {agent.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{agent.status === 'active' ? 'Pause Agent' : 'Activate Agent'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onRun(agent);
              onClose();
            }}
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center gap-2"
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
              <span className="text-xs text-[#64748B]">Last executed {agent.lastExecuted}</span>
            </div>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">{agent.description}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#E5E7EB]">
          <div>
            <p className="text-xs text-[#64748B]">Total Executions</p>
            <p className="text-lg font-bold text-[#111827] mt-1 tabular-nums font-mono">
              {agent.executions}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Success Rate</p>
            <p className="text-lg font-bold text-[#15803D] mt-1 tabular-nums font-mono">
              {agent.successRate}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Avg. Duration</p>
            <p className="text-lg font-bold text-[#111827] mt-1 tabular-nums font-mono">
              {agent.avgDuration}
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-[#111827] mb-2">Agent Instructions</h4>
          <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm text-[#334155] leading-relaxed">
            {agent.instructions}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-[#111827] mb-2">Recent Simulated Output Summary</h4>
          <div className="space-y-2 text-xs text-[#475569]">
            <div className="flex items-center justify-between py-2 border-b border-[#F1F5F9]">
              <span>Completed context retrieval from client Knowledge Base</span>
              <span className="font-mono text-[#64748B] tabular-nums">{agent.lastExecuted}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[#F1F5F9]">
              <span>Verified brand voice alignment and regional formatting (INR / IST)</span>
              <span className="font-mono text-[#15803D]">Passed</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Deliverable indexed for Content Studio &amp; Approvals routing</span>
              <span className="font-mono text-[#64748B]">Ready</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
