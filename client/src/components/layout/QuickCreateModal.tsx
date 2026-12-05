import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, FilePenLine, Building2, Bot, Upload, GitBranch } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface QuickCreateModalProps {
  open: boolean;
  onClose: () => void;
}

export function QuickCreateModal({ open, onClose }: QuickCreateModalProps) {
  const navigate = useNavigate();
  const { clients, agents, runAgent } = useApp();
  const { addToast } = useToast();

  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || '');
  const [selectedAgentId, setSelectedAgentId] = useState(agents[0]?.id || '');
  const [taskBrief, setTaskBrief] = useState(
    'Generate keyword opportunity list and 5 high-converting blog titles for Q1 campaign.'
  );

  const handleRunTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgentId) return;
    runAgent(selectedAgentId, selectedClientId);
    const agent = agents.find((a) => a.id === selectedAgentId);
    const client = clients.find((c) => c.id === selectedClientId);
    addToast({
      title: 'AI Task executed',
      description: `${agent?.name ?? 'Agent'} completed task for ${client?.name ?? 'client'}.`,
      variant: 'success',
    });
    onClose();
  };

  const quickRoutes = [
    { label: 'Write in Content Studio', desc: 'Generate SEO blogs, briefs, or captions', icon: FilePenLine, to: '/content-studio' },
    { label: 'Onboard New Client', desc: 'Add brand profile & target audience', icon: Building2, to: '/clients' },
    { label: 'Configure AI Agent', desc: 'Create a custom marketing assistant', icon: Bot, to: '/agents' },
    { label: 'Upload Knowledge Doc', desc: 'Add PDFs or brand guidelines', icon: Upload, to: '/knowledge-base' },
    { label: 'Build Workflow', desc: 'Automate recurring weekly ops', icon: GitBranch, to: '/workflows' },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create AI Task"
      description="Dispatch an AI agent immediately or jump into a workspace module."
      size="lg"
    >
      <form onSubmit={handleRunTask} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="qc-client" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Select Client
            </label>
            <select
              id="qc-client"
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.industry})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="qc-agent" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Select AI Agent
            </label>
            <select
              id="qc-agent"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.category})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="qc-brief" className="block text-xs font-semibold text-[#111827] mb-1.5">
            Task Objective
          </label>
          <textarea
            id="qc-brief"
            rows={3}
            value={taskBrief}
            onChange={(e) => setTaskBrief(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            placeholder="Describe what the AI agent should produce..."
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run AI Task Now</span>
          </button>
        </div>
      </form>

      <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
        <p className="text-xs font-semibold text-[#64748B] mb-3">Quick Shortcuts</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {quickRoutes.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(item.to);
                }}
                className="flex items-center gap-3 p-3 rounded-lg border border-[#E5E7EB] hover:border-[#635BFF]/40 hover:bg-[#F8FAFC] text-left transition-colors"
              >
                <div className="h-8 w-8 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#635BFF] shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#111827] truncate">{item.label}</p>
                  <p className="text-xs text-[#64748B] truncate">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
