import { useState } from 'react';
import {
  Plus,
  Play,
  Pause,
  SlidersHorizontal,
  ArrowDown,
  Trash2,
  GitBranch,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Workflow } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { WorkflowBuilderModal, getStepIcon } from '../components/workflows/WorkflowBuilderModal';

export function WorkflowsPage() {
  const {
    workflows,
    getClientById,
    runWorkflow,
    toggleWorkflowStatus,
    deleteWorkflow,
  } = useApp();
  const { addToast } = useToast();

  const [selectedId, setSelectedId] = useState<string>(workflows[0]?.id ?? '');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);

  const selectedWorkflow = workflows.find((w) => w.id === selectedId) ?? workflows[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Automation Workflows
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Connect tasks and automate repetitive marketing operations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingWorkflow(null);
            setBuilderOpen(true);
          }}
          className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Create Workflow</span>
        </button>
      </div>

      {workflows.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="h-5 w-5" />}
          title="No automation workflows configured"
          description="Connect triggers, AI agents, and human approval checkpoints to automate recurring deliverables."
          actionLabel="Create Workflow"
          onAction={() => {
            setEditingWorkflow(null);
            setBuilderOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Workflow Cards */}
          <div className="xl:col-span-7 space-y-3.5">
            {workflows.map((wf) => {
              const isSelected = selectedWorkflow?.id === wf.id;
              const client = getClientById(wf.clientId);
              return (
                <div
                  key={wf.id}
                  onClick={() => setSelectedId(wf.id)}
                  className={`bg-white rounded-xl border p-5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#635BFF] bg-[#635BFF]/[0.015]'
                      : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-[15px] font-semibold text-[#111827]">{wf.name}</h2>
                        <StatusBadge status={wf.status} />
                      </div>
                      <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
                        {wf.description}
                      </p>
                      <p className="text-xs text-[#64748B] mt-2">
                        Client: <span className="font-medium text-[#111827]">{client?.name ?? 'All Clients'}</span> · {wf.steps.length} steps
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          runWorkflow(wf.id);
                          addToast({
                            title: `Executed "${wf.name}"`,
                            description: `All ${wf.steps.length} steps completed in simulation.`,
                            variant: 'success',
                          });
                        }}
                        className="h-8 px-3 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Play className="h-3 w-3" />
                        <span>Run</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          toggleWorkflowStatus(wf.id);
                          addToast({
                            title: `${wf.name} ${wf.status === 'active' ? 'paused' : 'activated'}`,
                            variant: 'info',
                          });
                        }}
                        aria-label={wf.status === 'active' ? 'Pause workflow' : 'Resume workflow'}
                        className="h-8 w-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569]"
                      >
                        {wf.status === 'active' ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingWorkflow(wf);
                          setBuilderOpen(true);
                        }}
                        aria-label={`Edit ${wf.name}`}
                        className="h-8 w-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] flex items-center justify-center text-[#475569]"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <p className="text-[#64748B]">Last Run</p>
                      <p className="font-medium text-[#111827] mt-0.5 truncate">{wf.lastRun}</p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Next Scheduled</p>
                      <p className="font-medium text-[#111827] mt-0.5 truncate">{wf.nextRun}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#64748B]">Executions</p>
                      <p className="font-mono font-semibold text-[#111827] mt-0.5 tabular-nums">
                        {wf.executions}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Live Visual Workflow Preview & Quick Edit */}
          {selectedWorkflow && (
            <aside className="xl:col-span-5 bg-white rounded-xl border border-[#E5E7EB] p-5 sticky top-24">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-[#111827] truncate">
                    {selectedWorkflow.name}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Visual pipeline · {selectedWorkflow.steps.length} connected steps
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWorkflow(selectedWorkflow);
                      setBuilderOpen(true);
                    }}
                    className="h-8 px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] whitespace-nowrap"
                  >
                    Edit Steps
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const removedName = selectedWorkflow.name;
                      deleteWorkflow(selectedWorkflow.id);
                      addToast({ title: `Deleted "${removedName}"`, variant: 'warning' });
                    }}
                    aria-label="Delete workflow"
                    className="h-8 w-8 rounded-lg border border-[#E5E7EB] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] text-[#64748B] flex items-center justify-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-col items-center">
                {selectedWorkflow.steps.map((step, idx) => (
                  <div key={step.id} className="w-full flex flex-col items-center">
                    <div className="w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/70 px-3.5 py-3 flex items-start gap-3">
                      <div className="h-8 w-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0">
                        {getStepIcon(step.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#111827] truncate">
                            {step.title}
                          </p>
                          <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                          {step.description}
                        </p>
                        {step.agentOrTool && (
                          <p className="text-[11px] font-medium text-[#635BFF] mt-1">
                            {step.agentOrTool}
                          </p>
                        )}
                      </div>
                    </div>

                    {idx < selectedWorkflow.steps.length - 1 && (
                      <div className="py-1 flex flex-col items-center text-[#94A3B8]">
                        <div className="w-px h-2.5 bg-[#CBD5E1]" />
                        <ArrowDown className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </aside>
          )}
        </div>
      )}

      <WorkflowBuilderModal
        open={builderOpen}
        workflow={editingWorkflow}
        onClose={() => setBuilderOpen(false)}
      />
    </div>
  );
}
