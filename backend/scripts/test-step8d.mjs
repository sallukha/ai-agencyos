// Chalao: $env:API_URL="http://localhost:3000/api/v1"; node backend\scripts\test-step8d.mjs
const BASE = process.env.API_URL ?? 'http://localhost:4000/api/v1';
let failed = 0;

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
function check(label, result, status) {
  const ok = result.status === status;
  if (!ok) {
    failed++;
    console.log(`FAIL  ${label} (${result.status}) ${JSON.stringify(result.error ?? result.data ?? '')}`);
  } else console.log(`PASS  ${label} (${result.status})`);
  return result;
}
function expect(label, condition) {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const stamp = Date.now();
const signup = async (who) =>
  check(`signup ${who}`, await call('POST', '/auth/signup',
    { name: `Test ${who}`, email: `${who}-${stamp}@example.test`, password: `Pw-${stamp}-x` }), 201).data;

const owner = await signup('owner');
const editor = await signup('editor');
const viewer = await signup('viewer');
const outsider = await signup('outsider');

const agency = check('agency A', await call('POST', '/agencies', { name: 'Run Test Agency' }, owner.accessToken), 201).data.agency;
const A = `/agencies/${agency.id}`;
for (const [user, role] of [[editor, 'EDITOR'], [viewer, 'VIEWER']]) {
  check(`member ${role}`, await call('POST', `${A}/members`, { email: user.user.email, role }, owner.accessToken), 201);
}
const agencyB = check('agency B', await call('POST', '/agencies', { name: 'Other Agency' }, outsider.accessToken), 201).data.agency;
const B = `/agencies/${agencyB.id}`;

const mkClient = async (base, token, name) => {
  const result = check(`client ${name}`, await call('POST', `${base}/clients`, { name, industry: 'Kids cricket coaching' }, token), 201);
  return result.data.client?.id ?? result.data.id;
};
const clientA = await mkClient(A, owner.accessToken, 'Run Test Client');
const clientB = await mkClient(B, outsider.accessToken, 'Other Client');

const agent = check(
  'agent (template)',
  await call('POST', `${A}/agents/from-template`, { templateKey: 'social-media-planner' }, owner.accessToken),
  201,
).data.agent;
const runUrl = `${A}/agents/${agent.id}/run`;
const task = 'Write 3 short LinkedIn posts announcing weekend cricket batches for kids aged 6-14. Use placeholders for price.';

// Validation aur permissions (Gemini nahi lagta)
check('viewer run nahi kar sakta', await call('POST', runUrl, { clientId: clientA, task }, viewer.accessToken), 403);
check('bahar wala run nahi kar sakta', await call('POST', runUrl, { clientId: clientA, task }, outsider.accessToken), 404);
check('task chhota 400', await call('POST', runUrl, { clientId: clientA, task: 'hi' }, owner.accessToken), 400);
check('extra field 400', await call('POST', runUrl, { clientId: clientA, task, agencyId: 'x' }, owner.accessToken), 400);
check('doosri agency ka client 404', await call('POST', runUrl, { clientId: clientB, task }, owner.accessToken), 404);
check('galat agent 404', await call('POST', `${A}/agents/nope/run`, { clientId: clientA, task }, owner.accessToken), 404);
check('pause', await call('PATCH', `${A}/agents/${agent.id}`, { status: 'PAUSED' }, owner.accessToken), 200);
check('paused agent run 409', await call('POST', runUrl, { clientId: clientA, task }, owner.accessToken), 409);
check('resume', await call('PATCH', `${A}/agents/${agent.id}`, { status: 'ACTIVE' }, owner.accessToken), 200);

// Asli run (editor chalata hai)
const started = check('editor run start', await call('POST', runUrl, { clientId: clientA, task }, editor.accessToken), 202).data.run;
expect('run QUEUED ya RUNNING', ['QUEUED', 'RUNNING'].includes(started.status));
expect('triggeredBy editor', started.triggeredByName === 'Test editor');

let run = started;
let steps = [];
for (let i = 0; i < 45; i++) {
  await sleep(2000);
  const result = await call('GET', `${A}/agents/runs/${started.id}`, undefined, viewer.accessToken);
  run = result.data.run;
  steps = result.data.steps;
  process.stdout.write('.');
  if (['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(run.status)) break;
}
console.log(`\nRun status: ${run.status}  steps: ${steps.length}  tokens: ${run.inputTokens}/${run.outputTokens}`);
if (run.error) console.log('Run error:', run.error);
for (const step of steps) {
  console.log(`  #${step.stepIndex} ${step.type}${step.toolName ? ` ${step.toolName}` : ''}`);
}

expect('run SUCCEEDED', run.status === 'SUCCEEDED');
expect('output mila', typeof run.output === 'string' && run.output.length > 0);
expect('tokens count hue', run.inputTokens > 0 && run.outputTokens > 0);
expect('steps log hue', steps.length >= 2);
expect('create_draft tool chala', steps.some((step) => step.type === 'TOOL' && step.toolName === 'create_draft'));
expect('draftId run se juda', typeof run.draftId === 'string');
expect('stepIndex 0 se continuous', steps.every((step, index) => step.stepIndex === index));

if (run.draftId) {
  const result = check('draft Content mein mila', await call('GET', `${A}/content/${run.draftId}`, undefined, owner.accessToken), 200);
  const draft = result.data.draft ?? result.data;
  expect('draft status DRAFT', draft.status === 'DRAFT');
  expect('draft body hai', typeof draft.body === 'string' && draft.body.length > 20);
  expect('draft sahi client ka', draft.clientId === clientA);
}

// List aur tenant isolation
const all = check('runs list', await call('GET', `${A}/agents/runs`, undefined, viewer.accessToken), 200).data.runs;
expect('list mein run hai', all.some((item) => item.id === started.id));
const filtered = check('list agent filter', await call('GET', `${A}/agents/runs?agentId=${agent.id}`, undefined, owner.accessToken), 200).data.runs;
expect('filter sahi', filtered.length >= 1 && filtered.every((item) => item.agentId === agent.id));
check('bahar wala runs nahi dekh sakta', await call('GET', `${A}/agents/runs`, undefined, outsider.accessToken), 404);
check('bahar wala run detail nahi dekh sakta', await call('GET', `${A}/agents/runs/${started.id}`, undefined, outsider.accessToken), 404);
const bRuns = check('B ki list', await call('GET', `${B}/agents/runs`, undefined, outsider.accessToken), 200).data.runs;
expect('B ki list mein A ka run nahi', bRuns.length === 0);
check('B ke URL se A ka run nahi', await call('GET', `${B}/agents/runs/${started.id}`, undefined, outsider.accessToken), 404);

console.log(failed ? `\n${failed} test FAIL` : '\nSTEP 8D: ALL PASSED');
process.exitCode = failed ? 1 : 0;
