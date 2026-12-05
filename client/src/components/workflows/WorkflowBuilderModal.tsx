import { useState, useEffect } from 'react';
import {
  Zap,
  Building2,
  Bot,
  CheckSquare,
  Flag,
  Plus,
  Trash2,
  ArrowDown,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Workflow, WorkflowStep } from '../../types';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { generateId } from '../../utils/helpers';

interface WorkflowBuilderModalProps {
  open: boolean;
  workflow: Workflow | null; // null = create mode
  onClose: () => void;
}

const DEFAULT_STEPS: WorkflowStep[] = [
  { id: 'def-1', title: 'Start Trigger', type: 'trigger', description: 'Scheduled weekly trigger every Monday', agentOrTool: 'Cron Scheduler' },
  { id: 'def-2', title: 'Select Client', type: 'client', description: 'Load client domain and Knowledge Base documents', agentOrTool: 'Client Workspace' },
  { id: 'def-3', title: 'Research Website', type: 'ai', description: 'Inspect current rankings and on-page opportunities', agentOrTool: 'SEO Research Agent' },
  { id: 'def-4', title: 'Analyze Competitors', type: 'ai', description: 'Compare top regional rivals and keyword gaps', agentOrTool: 'Competitor Analysis Agent' },
  { id: 'def-5', title: 'Generate SEO Report', type: 'ai', description: 'Compile prioritized action items and blog topics', agentOrTool: 'Content Writer Agent' },
  { id: 'def-6', title: 'Human Approval', type: 'approval', description: 'Queue deliverable for team review in Approvals', agentOrTool: 'Approval Gate' },
  { id: 'def-7', title: 'Complete', type: 'output', description: 'Publish final deliverable to Slack & Drive', agentOrTool: 'Integrations' },
];

const STEP_PRESETS: Array<Omit<WorkflowStep, 'id'>> = [
  { title: 'Research Website', type: 'ai', description: 'Audit target URLs, metadata, and technical SEO health', agentOrTool: 'SEO Research Agent' },
  { title: 'Analyze Competitors', type: 'ai', description: 'Scan rival domains and ad messaging shifts', agentOrTool: 'Competitor Analysis Agent' },
  { title: 'Draft Marketing Copy', type: 'ai', description: 'Generate SEO blog or social campaign assets', agentOrTool: 'Content Writer Agent' },
  { title: 'Human Approval', type: 'approval', description: 'Pause workflow until reviewer approves', agentOrTool: 'Approval Gate' },
  { title: 'Notify Client & Team', type: 'output', description: 'Send report summary via Gmail, Slack, or WhatsApp', agentOrTool: 'Notifications' },
];

export function getStepIcon(type: WorkflowStep['type']) {
  switch (type) {
    case 'trigger':
      return <Zap className="h-4 w-4 text-[#635BFF]" />;
    case 'client':
      return <Building2 className="h-4 w-4 text-[#2563EB]" />;
    case 'ai':
      return <Bot className="h-4 w-4 text-[#14B8A6]" />;
    case 'approval':
      return <CheckSquare className="h-4 w-4 text-[#D97706]" />;
    case 'output':
      return <Flag className="h-4 w-4 text-[#15803D]" />;
  }
}

export function WorkflowBuilderModal({ open, workflow, onClose }: WorkflowBuilderModalProps) {
  const { clients, addWorkflow, updateWorkflow } = useApp();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [schedule, setSchedule] = useState('Every Monday · 09:00 IST');
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [steps, setSteps] = useState<WorkflowStep[]>(DEFAULT_STEPS);
  const [customStepTitle, setCustomStepTitle] = useState('');
  const [customStepType, setCustomStepType] = useState<WorkflowStep['type']>('ai');

  useEffect(() => {
    if (!open) return;
    if (workflow) {
      setName(workflow.name);
      setDescription(workflow.description);
      setSchedule(workflow.schedule);
      setClientId(workflow.clientId);
      setSteps(workflow.steps);
    } else {
      setName('');
      setDescription('');
      setSchedule('Every Monday · 09:00 IST');
      setClientId(clients[0]?.id || '');
      setSteps(DEFAULT_STEPS.map((s) => ({ ...s, id: generateId('stp') })));
    }
    setCustomStepTitle('');
  }, [clients, open, workflow]);

  const handleAddPreset = (preset: Omit<WorkflowStep, 'id'>) => {
    setSteps((prev) => {
      const insertIdx = Math.max(1, prev.length - 1);
      const next = [...prev];
      next.splice(insertIdx, 0, { ...preset, id: generateId('stp') });
      return next;
    });
  };

  const handleAddCustomStep = () => {
    if (!customStepTitle.trim()) return;
    handleAddPreset({
      title: customStepTitle.trim(),
      type: customStepType,
      description: 'Custom automation step configured in visual builder',
      agentOrTool: customStepType === 'ai' ? 'AI Agent' : customStepType === 'approval' ? 'Approval Gate' : 'Workspace Tool',
    });
    setCustomStepTitle('');
  };

  const handleRemoveStep = (id: string) => {
    if (steps.length <= 2) return;
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (workflow) {
      updateWorkflow({
        ...workflow,
        name: name.trim(),
        description: description.trim() || workflow.description,
        schedule,
        clientId,
        steps,
      });
      addToast({
        title: 'Workflow updated',
        description: `${name.trim()} saved with ${steps.length} connected steps.`,
        variant: 'success',
      });
    } else {
      addWorkflow({
        name: name.trim(),
        description:
          description.trim() ||
          `Automated ${steps.length}-step marketing workflow for recurring agency delivery.`,
        status: 'active',
        schedule,
        clientId,
        steps,
      });
      addToast({
        title: 'Workflow created',
        description: `${name.trim()} is now active in Automation Workflows.`,
        variant: 'success',
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={workflow ? `Edit Workflow — ${workflow.name}` : 'Create Automation Workflow'}
      description="Design a multi-step marketing automation flow with connected triggers, AI agents, and human approvals."
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="workflow-builder-form"
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium"
          >
            {workflow ? 'Save Changes' : 'Save Workflow'}
          </button>
        </>
      }
    >
      <form id="workflow-builder-form" onSubmit={handleSave} className="space-y-6">
        {/* Metadata Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="wf-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Workflow Name *
            </label>
            <input
              id="wf-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Weekly SEO Sprint"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label htmlFor="wf-client" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Default Client
            </label>
            <select
              id="wf-client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wf-sched" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Schedule / Trigger
            </label>
            <input
              id="wf-sched"
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="wf-desc" className="block text-xs font-semibold text-[#111827] mb-1.5">
            Description
          </label>
          <input
            id="wf-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the end-to-end outcome of this workflow..."
            className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          />
        </div>

        {/* Visual Step Builder */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-[#E5E7EB]">
          {/* Connected Step Canvas */}
          <div className="lg:col-span-7 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB] p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-[#111827]">
                Visual Flow Canvas ({steps.length} Steps)
              </h3>
              <span className="text-[11px] text-[#64748B]">Sequential execution</span>
            </div>

            <div className="flex flex-col items-center">
              {steps.map((step, index) => (
                <div key={step.id} className="w-full flex flex-col items-center">
                  <div className="w-full bg-white rounded-lg border border-[#E5E7EB] px-4 py-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center shrink-0 mt-0.5">
                        {getStepIcon(step.type)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                            0{index + 1}
                          </span>
                          <p className="text-sm font-semibold text-[#111827] truncate">
                            {step.title}
                          </p>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">{step.description}</p>
                        {step.agentOrTool && (
                          <p className="text-[11px] font-medium text-[#635BFF] mt-1">
                            {step.agentOrTool}
                          </p>
                        )}
                      </div>
                    </div>

                    {steps.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStep(step.id)}
                        aria-label={`Remove ${step.title} step`}
                        className="h-7 w-7 rounded-md text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {index < steps.length - 1 && (
                    <div className="py-1.5 flex flex-col items-center text-[#94A3B8]">
                      <div className="w-px h-3 bg-[#CBD5E1]" />
                      <ArrowDown className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step Library & Custom Step Adder */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <h4 className="text-xs font-semibold text-[#111827] mb-2.5">Quick-Add Step Blocks</h4>
              <div className="space-y-2">
                {STEP_PRESETS.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => handleAddPreset(preset)}
                    className="w-full p-2.5 rounded-lg border border-[#E5E7EB] hover:border-[#635BFF]/40 hover:bg-[#F8FAFC] text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {getStepIcon(preset.type)}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111827] truncate">
                          {preset.title}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">{preset.agentOrTool}</p>
                      </div>
                    </div>
                    <Plus className="h-4 w-4 text-[#635BFF] shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 space-y-3">
              <h4 className="text-xs font-semibold text-[#111827]">Add Custom Step</h4>
              <input
                type="text"
                value={customStepTitle}
                onChange={(e) => setCustomStepTitle(e.target.value)}
                placeholder="e.g., Translate to Hinglish"
                className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] text-xs text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
              <select
                aria-label="Custom step category"
                value={customStepType}
                onChange={(e) => setCustomStepType(e.target.value as WorkflowStep['type'])}
                className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#635BFF]"
              >
                <option value="ai">AI Agent Step</option>
                <option value="approval">Human Approval Gate</option>
                <option value="client">Client Context Step</option>
                <option value="output">Delivery / Output Step</option>
              </select>
              <button
                type="button"
                onClick={handleAddCustomStep}
                className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] hover:border-[#635BFF]/40 text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Insert Into Flow</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
