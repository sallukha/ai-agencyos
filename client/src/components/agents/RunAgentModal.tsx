import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileText, Loader2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AIAgent } from '../../types';
import { Modal } from '../ui/Modal';
import {
  fetchRun,
  startRunApi,
  type AgentRunItem,
  type AgentRunStepItem,
} from '../../utils/agentsApi';

interface RunAgentModalProps {
  open: boolean;
  agent: AIAgent | null;
  initialRunId: string | null;
  onClose: () => void;
  onFinished: () => void;
}

const TERMINAL = ['SUCCEEDED', 'FAILED', 'CANCELLED'];
const POLL_MS = 2000;
const POLL_LIMIT_MS = 5 * 60 * 1000;

function describeStep(step: AgentRunStepItem): string | null {
  if (step.type === 'ERROR') return step.content ?? 'The run failed.';
  if (step.type !== 'TOOL') return null;

  const args = (step.args ?? {}) as Record<string, unknown>;
  if (step.toolName === 'get_client_profile') return 'Read the client profile';
  if (step.toolName === 'search_knowledge') {
    const query = typeof args.query === 'string' ? args.query : '';
    let count: number | null = null;
    try {
      const parsed = JSON.parse(step.content ?? '{}') as { excerpts?: unknown[] };
      if (Array.isArray(parsed.excerpts)) count = parsed.excerpts.length;
    } catch {
      count = null;
    }
    const found = count === null ? '' : ` · ${count} excerpt${count === 1 ? '' : 's'} found`;
    return `Searched the knowledge base${query ? ` for "${query}"` : ''}${found}`;
  }
  if (step.toolName === 'create_draft') {
    const title = typeof args.title === 'string' ? args.title : '';
    return title ? `Saved draft "${title}"` : 'Saved a draft';
  }
  return `Used ${step.toolName ?? 'a tool'}`;
}

function StatusPill({ status }: { status: AgentRunItem['status'] }) {
  const styles: Record<AgentRunItem['status'], string> = {
    QUEUED: 'bg-slate-100 text-slate-600',
    RUNNING: 'bg-indigo-50 text-brand',
    SUCCEEDED: 'bg-green-50 text-emerald-700 dark:text-emerald-300',
    FAILED: 'bg-red-50 text-red-600 dark:text-red-400',
    CANCELLED: 'bg-slate-100 text-slate-600',
  };
  const labels: Record<AgentRunItem['status'], string> = {
    QUEUED: 'Queued',
    RUNNING: 'Running',
    SUCCEEDED: 'Completed',
    FAILED: 'Failed',
    CANCELLED: 'Cancelled',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${styles[status]}`}>
      {(status === 'RUNNING' || status === 'QUEUED') && <Loader2 className="h-3 w-3 animate-spin" />}
      {labels[status]}
    </span>
  );
}

export function RunAgentModal({ open, agent, initialRunId, onClose, onFinished }: RunAgentModalProps) {
  const navigate = useNavigate();
  const { clients } = useApp();

  const [clientId, setClientId] = useState(clients[0]?.id ?? '');
  const [task, setTask] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [runId, setRunId] = useState<string | null>(initialRunId);
  const [run, setRun] = useState<AgentRunItem | null>(null);
  const [steps, setSteps] = useState<AgentRunStepItem[]>([]);
  const [timedOut, setTimedOut] = useState(false);

  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    if (!open || !runId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    const tick = async () => {
      try {
        const res = await fetchRun(runId);
        if (stopped) return;
        setRun(res.run);
        setSteps(res.steps);
        if (TERMINAL.includes(res.run.status)) {
          onFinishedRef.current();
          return;
        }
      } catch {
        // Retry after the next polling interval if this request fails.
      }
      if (stopped) return;
      if (Date.now() - startedAt > POLL_LIMIT_MS) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(() => void tick(), POLL_MS);
    };

    void tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [open, runId]);

  if (!agent) return null;

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setError('Please choose a client.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const started = await startRunApi(agent.id, clientId, task.trim());
      setRun(started);
      setSteps([]);
      setRunId(started.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const finished = run !== null && TERMINAL.includes(run.status);
  const timeline = steps.map(describeStep).filter((line): line is string => line !== null);
  const showForm = runId === null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={showForm ? `Run ${agent.name}` : agent.name}
      description={
        showForm
          ? 'Choose a client and describe the task. The agent saves its result as a draft.'
          : run
          ? `${run.clientName} · started by ${run.triggeredByName}`
          : 'Loading run...'
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-line bg-surface hover:bg-canvas text-sm font-medium text-ink transition-colors"
          >
            Close
          </button>
          {showForm && (
            <button
              type="submit"
              form="run-agent-form"
              disabled={submitting || clients.length === 0}
              className="h-10 px-4 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-sm font-medium transition-colors inline-flex items-center gap-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Run Agent</span>
            </button>
          )}
          {run?.status === 'SUCCEEDED' && run.draftId && (
            <button
              type="button"
              onClick={() => {
                const target = `/content-studio?client=${encodeURIComponent(run.clientId)}&draft=${encodeURIComponent(run.draftId as string)}`;
                onClose();
                navigate(target);
              }}
              className="h-10 px-4 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              <span>Open in Content Studio</span>
            </button>
          )}
        </>
      }
    >
      {showForm ? (
        <form id="run-agent-form" onSubmit={handleStart} className="space-y-4">
          {clients.length === 0 ? (
            <p className="text-sm text-body">Add a client first, then you can run this agent for them.</p>
          ) : (
            <>
              <div>
                <label htmlFor="run-client" className="block text-xs font-semibold text-ink mb-1.5">
                  Client
                </label>
                <select
                  id="run-client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm text-ink focus:outline-none focus:border-brand"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="run-task" className="block text-xs font-semibold text-ink mb-1.5">
                  Task
                </label>
                <textarea
                  id="run-task"
                  rows={5}
                  required
                  minLength={3}
                  maxLength={4000}
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                  placeholder="e.g. Write a blog post about choosing the right cricket coaching for kids aged 6-14."
                  className="w-full p-3 rounded-lg border border-line text-sm text-ink leading-relaxed focus:outline-none focus:border-brand"
                />
                <p className="text-xs text-muted mt-1.5">
                  The agent only uses this client&apos;s profile and uploaded documents. Missing facts become placeholders.
                </p>
              </div>
            </>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      ) : (
        <div className="space-y-5">
          {run && (
            <div className="flex items-center justify-between gap-3">
              <StatusPill status={run.status} />
              <span className="text-xs text-muted tabular-nums">
                {run.inputTokens + run.outputTokens > 0
                  ? `${(run.inputTokens + run.outputTokens).toLocaleString()} tokens`
                  : ''}
              </span>
            </div>
          )}

          {run && (
            <div>
              <h4 className="text-xs font-semibold text-ink mb-1.5">Task</h4>
              <p className="text-sm text-body leading-relaxed whitespace-pre-wrap">{run.task}</p>
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold text-ink mb-2">What the agent did</h4>
            {timeline.length === 0 ? (
              <p className="text-xs text-muted">
                {finished ? 'No steps were recorded.' : 'Waiting for the agent to start...'}
              </p>
            ) : (
              <ul className="space-y-2">
                {timeline.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-body">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300 mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
                {run && !finished && (
                  <li className="flex items-center gap-2 text-sm text-muted">
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>Working...</span>
                  </li>
                )}
              </ul>
            )}
          </div>

          {run?.status === 'SUCCEEDED' && run.output && (
            <div>
              <h4 className="text-xs font-semibold text-ink mb-1.5">Result</h4>
              <div className="p-3 rounded-lg bg-canvas border border-line text-sm text-body leading-relaxed whitespace-pre-wrap">
                {run.output}
              </div>
              {run.draftId && (
                <p className="text-xs text-muted mt-2">
                  The draft is saved in Content Studio. Review it there and send it for approval.
                </p>
              )}
            </div>
          )}

          {run?.status === 'FAILED' && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 dark:text-red-300">
              <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{run.error ?? 'The run failed.'}</span>
            </div>
          )}

          {timedOut && !finished && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              This run is taking longer than expected. Close this window and check again in a minute.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
