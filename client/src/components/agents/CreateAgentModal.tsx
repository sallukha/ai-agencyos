import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { AgentCategory, AIAgent } from '../../types';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface CreateAgentModalProps {
  open: boolean;
  onClose: () => void;
}

const SAMPLE_INSTRUCTION =
  "Analyze the client's website and prepare an SEO content strategy with keyword opportunities and recommended blog topics.";

const CATEGORIES: AgentCategory[] = [
  'SEO',
  'Content',
  'Research',
  'Social Media',
  'Reporting',
  'Lead Gen',
];

const MODELS = [
  'AgencyOS Pro 2.5',
  'AgencyOS Reasoning',
  'AgencyOS Fast',
  'AgencyOS Long-Context',
];

const ICON_BY_CATEGORY: Record<AgentCategory, AIAgent['iconKey']> = {
  SEO: 'search',
  Content: 'pen',
  Research: 'radar',
  'Social Media': 'share',
  Reporting: 'chart',
  'Lead Gen': 'users',
};

export function CreateAgentModal({ open, onClose }: CreateAgentModalProps) {
  const { clients, addAgent } = useApp();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AgentCategory>('SEO');
  const [instructions, setInstructions] = useState(SAMPLE_INSTRUCTION);
  const [clientId, setClientId] = useState('all');
  const [model, setModel] = useState(MODELS[0]);
  const [enabled, setEnabled] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addAgent({
      name: name.trim(),
      description:
        description.trim() ||
        `Specialized ${category.toLowerCase()} assistant configured for agency operations.`,
      category,
      instructions: instructions.trim() || SAMPLE_INSTRUCTION,
      clientId,
      model,
      status: enabled ? 'active' : 'paused',
      iconKey: ICON_BY_CATEGORY[category],
    });

    addToast({
      title: 'AI Agent created',
      description: `${name.trim()} has been added to your active roster.`,
      variant: 'success',
    });

    setName('');
    setDescription('');
    setCategory('SEO');
    setInstructions(SAMPLE_INSTRUCTION);
    setClientId('all');
    setModel(MODELS[0]);
    setEnabled(true);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New AI Agent"
      description="Define role instructions, client context, and model routing for your marketing assistant."
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-agent-form"
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium transition-colors"
          >
            Save Agent
          </button>
        </>
      }
    >
      <form id="create-agent-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="agent-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Agent Name *
            </label>
            <input
              id="agent-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Technical SEO Auditor"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label htmlFor="agent-category" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Category
            </label>
            <select
              id="agent-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as AgentCategory)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="agent-desc" className="block text-xs font-semibold text-[#111827] mb-1.5">
            Agent Description
          </label>
          <input
            id="agent-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Briefly summarize what this assistant delivers for your team"
            className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="agent-client" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Select Client
            </label>
            <select
              id="agent-client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              <option value="all">All Clients (Agency-Wide)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="agent-model" className="block text-xs font-semibold text-[#111827] mb-1.5">
              AI Model (Simulated)
            </label>
            <select
              id="agent-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="agent-instructions" className="block text-xs font-semibold text-[#111827]">
              System Instructions
            </label>
            <button
              type="button"
              onClick={() => setInstructions(SAMPLE_INSTRUCTION)}
              className="text-xs font-medium text-[#635BFF] hover:text-[#5248E5]"
            >
              Use sample prompt
            </button>
          </div>
          <textarea
            id="agent-instructions"
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] leading-relaxed focus:outline-none focus:border-[#635BFF]"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            <p className="text-sm font-medium text-[#111827]">Enable agent immediately</p>
            <p className="text-xs text-[#64748B]">
              Active agents can be triggered manually or attached to automated workflows.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((prev) => !prev)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${
              enabled ? 'bg-[#635BFF]' : 'bg-[#CBD5E1]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </form>
    </Modal>
  );
}
