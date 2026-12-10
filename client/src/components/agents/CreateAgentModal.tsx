import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { AIAgent } from '../../types';
import { useToast } from '../../context/ToastContext';
import { createAgentFromTemplate, fetchTemplates, type AgentTemplateItem } from '../../utils/agentsApi';

interface CreateAgentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (agent: AIAgent) => void;
}

export function CreateAgentModal({ open, onClose, onCreated }: CreateAgentModalProps) {
  const { addToast } = useToast();

  const [templates, setTemplates] = useState<AgentTemplateItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedKey, setSelectedKey] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || templates.length > 0) return;
    setLoading(true);
    fetchTemplates()
      .then((items) => {
        setTemplates(items);
        if (items[0]) setSelectedKey(items[0].key);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not load templates.'))
      .finally(() => setLoading(false));
  }, [open, templates.length]);

  const selected = templates.find((t) => t.key === selectedKey);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError('');
    try {
      const agent = await createAgentFromTemplate(selected.key, name);
      onCreated(agent);
      addToast({
        title: 'AI Agent created',
        description: `${agent.name} is ready. You can run it for any client.`,
        variant: 'success',
      });
      setName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New AI Agent"
      description="Pick a ready-made template. The agent reads your client's profile and documents, then saves a draft."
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
            disabled={!selected || submitting}
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-60 text-white text-sm font-medium transition-colors inline-flex items-center gap-2"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Create Agent</span>
          </button>
        </>
      }
    >
      <form id="create-agent-form" onSubmit={handleSubmit} className="space-y-4">
        {loading ? (
          <p className="text-sm text-[#64748B]">Loading templates...</p>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {templates.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setSelectedKey(t.key)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  selectedKey === t.key
                    ? 'border-[#635BFF] bg-[#635BFF]/[0.04]'
                    : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <p className="text-sm font-semibold text-[#111827]">{t.name}</p>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{t.description}</p>
              </button>
            ))}
          </div>
        )}

        <div>
          <label htmlFor="agent-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
            Agent Name (optional)
          </label>
          <input
            id="agent-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={selected ? selected.name : 'Agent name'}
            className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          />
          <p className="text-xs text-[#64748B] mt-1.5">
            Leave empty to use the template name. Names must be unique within your agency.
          </p>
        </div>

        {selected && (
          <div>
            <h4 className="text-xs font-semibold text-[#111827] mb-2">Instructions this agent follows</h4>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#475569] leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
              {selected.systemPrompt}
            </div>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
