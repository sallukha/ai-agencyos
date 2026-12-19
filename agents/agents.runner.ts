import { AgentModelError, generateStep, toolResponses, userText, type ModelContent } from '../../integrations/gemini/generateWithTools.js';
import { TEXT_MODEL } from '../../integrations/gemini/generate.js';
import { findAgent } from './agents.model.js';
import { addStep, claimRun, finishRun } from './agents.runs.model.js';
import { runTool, TOOL_DECLARATIONS, type ToolContext } from './agents.tools.js';
import { TOOL_NAMES } from './agents.templates.js';

const MAX_STEPS = 6;
const RUN_TIMEOUT_MS = 120_000;
const MAX_PARALLEL_RUNS = 2;

class RunFailure extends Error {}

function userMessage(error: unknown): string {
  if (error instanceof RunFailure) return error.message;
  if (error instanceof AgentModelError) {
    if (error.code === 'NOT_CONFIGURED') return 'AI is not configured on the server.';
    if (error.code === 'BLOCKED') return 'The AI service declined this request.';
    return 'The AI service is temporarily unavailable. Please try again.';
  }
  return 'The agent failed unexpectedly.';
}

export async function executeRun(runId: string, agencyId: string): Promise<void> {
  const run = await claimRun(agencyId, runId);
  if (!run) return;

  let model = TEXT_MODEL;
  const ctx: ToolContext = {
    agencyId,
    clientId: run.clientId,
    userId: run.triggeredByUserId,
    task: run.task,
    model,
    usage: { inputTokens: 0, outputTokens: 0 },
    draftId: null,
  };
  let stepIndex = 0;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RUN_TIMEOUT_MS);
  const deadline = Date.now() + RUN_TIMEOUT_MS;

  try {
    const agent = await findAgent(agencyId, run.agentId);
    if (!agent || agent.status !== 'ACTIVE') throw new RunFailure('The agent is no longer active.');

    model = agent.model ?? TEXT_MODEL;
    ctx.model = model;
    const declarations = TOOL_NAMES
      .filter((name) => agent.tools.includes(name))
      .map((name) => TOOL_DECLARATIONS[name]);
    const system = `${agent.systemPrompt}\n\nToday's date: ${new Date().toISOString().slice(0, 10)}.`;
    const contents: ModelContent[] = [userText(`Task from the agency team:\n${run.task}`)];

    for (let turn = 0; turn < MAX_STEPS; turn++) {
      if (controller.signal.aborted || Date.now() >= deadline) {
        throw new RunFailure('The run took too long and was stopped.');
      }

      let out;
      try {
        out = await generateStep({
          system,
          contents,
          tools: declarations,
          temperature: agent.temperature,
          maxOutputTokens: 8192,
          model,
          signal: controller.signal,
        });
      } catch (error) {
        if (controller.signal.aborted) throw new RunFailure('The run took too long and was stopped.');
        throw error;
      }
      ctx.usage.inputTokens += out.inputTokens;
      ctx.usage.outputTokens += out.outputTokens;
      contents.push(out.modelContent);

      await addStep(agencyId, runId, {
        stepIndex: stepIndex++,
        type: 'MODEL',
        content: out.text,
        inputTokens: out.inputTokens,
        outputTokens: out.outputTokens,
      });

      if (out.toolCalls.length === 0) {
        if (!out.text && !ctx.draftId) throw new RunFailure('The agent finished without producing any output.');
        await finishRun(agencyId, runId, {
          status: 'SUCCEEDED',
          output: out.text || 'Draft created.',
          error: null,
          draftId: ctx.draftId,
          model,
          inputTokens: ctx.usage.inputTokens,
          outputTokens: ctx.usage.outputTokens,
          stepCount: stepIndex,
        });
        return;
      }

      const results: Array<{ name: string; response: Record<string, unknown> }> = [];
      for (const call of out.toolCalls) {
        if (controller.signal.aborted || Date.now() >= deadline) {
          throw new RunFailure('The run took too long and was stopped.');
        }
        const result = await runTool(call.name, call.args, ctx, agent.tools);
        await addStep(agencyId, runId, {
          stepIndex: stepIndex++,
          type: 'TOOL',
          toolName: call.name,
          args: call.args,
          content: JSON.stringify(result),
        });
        results.push({ name: call.name, response: { result } });
      }
      contents.push(toolResponses(results));
    }

    if (ctx.draftId) {
      await finishRun(agencyId, runId, {
        status: 'SUCCEEDED',
        output: 'Draft created. The agent did not send a final summary.',
        error: null,
        draftId: ctx.draftId,
        model,
        inputTokens: ctx.usage.inputTokens,
        outputTokens: ctx.usage.outputTokens,
        stepCount: stepIndex,
      });
      return;
    }
    throw new RunFailure(`The agent did not finish within ${MAX_STEPS} steps.`);
  } catch (error) {
    if (!(error instanceof RunFailure)) console.error('Agent run failed', runId, error);
    const message = userMessage(error);
    try {
      await addStep(agencyId, runId, { stepIndex: stepIndex++, type: 'ERROR', content: message });
    } catch (stepError) {
      console.error('Could not save agent run error step', runId, stepError);
    }
    await finishRun(agencyId, runId, {
      status: 'FAILED',
      output: null,
      error: message,
      draftId: ctx.draftId,
      model,
      inputTokens: ctx.usage.inputTokens,
      outputTokens: ctx.usage.outputTokens,
      stepCount: stepIndex,
    });
  } finally {
    clearTimeout(timeout);
  }
}

const queue: Array<{ runId: string; agencyId: string }> = [];
let active = 0;

function pump() {
  while (active < MAX_PARALLEL_RUNS && queue.length > 0) {
    const job = queue.shift();
    if (!job) break;
    active++;
    executeRun(job.runId, job.agencyId)
      .catch((error) => console.error('Agent run crashed', error))
      .finally(() => {
        active--;
        pump();
      });
  }
}

export function enqueueRun(runId: string, agencyId: string) {
  queue.push({ runId, agencyId });
  pump();
}
