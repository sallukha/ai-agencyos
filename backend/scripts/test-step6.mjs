const BASE = process.env.API_URL ?? 'http://localhost:3000/api/v1';
let failed = 0;

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
}
function check(label, result, status) {
  const ok = result.status === status;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label} (${result.status})`);
  return result;
}
function assert(label, ok) {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
}

const stamp = Date.now();
const emailOf = (who) => `${who}-${stamp}@example.test`;
const signup = async (who) =>
  check(`signup ${who}`, await call('POST', '/auth/signup',
    { name: `Test ${who}`, email: emailOf(who), password: `Pw-${stamp}-x` }), 201).data;

const owner = await signup('owner');
const editor = await signup('editor');
const approver = await signup('approver');
const viewer = await signup('viewer');
const admin = await signup('admin');
const outsider = await signup('outsider');

const agencyA = check('agency A', await call('POST', '/agencies', { name: 'Agency A' }, owner.accessToken), 201).data.agency;
const agencyB = check('agency B (outsider ki)', await call('POST', '/agencies', { name: 'Agency B' }, outsider.accessToken), 201).data.agency;
const clientA = check('client A', await call('POST', `/agencies/${agencyA.id}/clients`, { name: 'Client A' }, owner.accessToken), 201).data.client;

for (const [who, role] of [['editor', 'EDITOR'], ['approver', 'APPROVER'], ['viewer', 'VIEWER'], ['admin', 'ADMIN']]) {
  const r = await call('POST', `/agencies/${agencyA.id}/members`, { email: emailOf(who), role }, owner.accessToken);
  console.log(`INFO  ${who} ko ${role} banaya -> ${r.status}`);
}

const A = `/agencies/${agencyA.id}/approvals`;
const B = `/agencies/${agencyB.id}/approvals`;
const submit = (token, path, body) => call('POST', path, body, token);

const g = check('owner: draft banao (asli Gemini call)', await call('POST', `/agencies/${agencyA.id}/content/generate`, {
  clientId: clientA.id,
  brief: 'Write a short welcome email for new customers',
  contentType: 'EMAIL',
}, owner.accessToken), 201);
const draft = g.data?.draft;
if (!draft) {
  console.log('\nDraft nahi bana, baaki tests rok diye.');
  process.exit(1);
}

console.log('\n--- validation ---');
check('submit: khaali body', await submit(owner.accessToken, A, {}), 400);
check('submit: anjaan draft', await submit(owner.accessToken, A, { draftId: '00000000-0000-0000-0000-000000000000' }), 404);
check('submit: bina login', await submit(undefined, A, { draftId: draft.id }), 401);

console.log('\n--- roles ---');
check('viewer submit nahi kar sakta', await submit(viewer.accessToken, A, { draftId: draft.id }), 403);
check('approver submit nahi kar sakta', await submit(approver.accessToken, A, { draftId: draft.id }), 403);

console.log('\n--- tenant isolation ---');
check('outsider, agency A ke path par submit', await submit(outsider.accessToken, A, { draftId: draft.id }), 404);
check('outsider, apni agency B mein A ka draft', await submit(outsider.accessToken, B, { draftId: draft.id }), 404);

console.log('\n--- submit ---');
const sub = check('editor: submit', await submit(editor.accessToken, A, { draftId: draft.id }), 201);
const approval = sub.data?.approval;
assert('status PENDING', approval?.status === 'PENDING');
assert('snapshot: title wahi', approval?.title === draft.title);
assert('snapshot: body wahi', approval?.body === draft.body);
assert('draftVersion 1', approval?.draftVersion === 1);
assert('selfApproved false', approval?.selfApproved === false);
assert('decidedAt khaali', approval?.decidedAt == null);
assert('bhejne wale ka naam aaya', approval?.submittedByName === 'Test editor');

if (!approval) {
  console.log('\nApproval nahi bana, baaki tests rok diye.');
  process.exit(1);
}

console.log('\n--- draft lock ---');
check('draft edit nahi ho sakta', await call('PATCH', `/agencies/${agencyA.id}/content/${draft.id}`, { title: 'x' }, owner.accessToken), 409);
check('draft archive nahi ho sakta', await call('DELETE', `/agencies/${agencyA.id}/content/${draft.id}`, undefined, owner.accessToken), 404);
check('dobara submit nahi ho sakta', await submit(owner.accessToken, A, { draftId: draft.id }), 409);

console.log('\n--- list ---');
const list = check('owner: list', await call('GET', A, undefined, owner.accessToken), 200);
assert('list mein 1 approval', list.data?.approvals?.length === 1);
const byClient = check('filter clientId', await call('GET', `${A}?clientId=${encodeURIComponent(clientA.id)}`, undefined, owner.accessToken), 200);
assert('client filter mein 1', byClient.data?.approvals?.length === 1);
check('viewer list dekh sakta hai', await call('GET', A, undefined, viewer.accessToken), 200);
const pending = check('filter PENDING', await call('GET', `${A}?status=PENDING`, undefined, owner.accessToken), 200);
assert('PENDING mein 1', pending.data?.approvals?.length === 1);
const approved = check('filter APPROVED', await call('GET', `${A}?status=APPROVED`, undefined, owner.accessToken), 200);
assert('APPROVED mein 0', approved.data?.approvals?.length === 0);
check('galat status filter', await call('GET', `${A}?status=NOPE`, undefined, owner.accessToken), 400);
check('outsider, agency A ki list', await call('GET', A, undefined, outsider.accessToken), 404);
const own = check('outsider, apni agency ki list', await call('GET', B, undefined, outsider.accessToken), 200);
assert('outsider ki list khaali', own.data?.approvals?.length === 0);

console.log('\n--- get ---');
const one = check('owner: get approval', await call('GET', `${A}/${approval.id}`, undefined, owner.accessToken), 200);
assert('history mein 1 event', one.data?.events?.length === 1);
assert('event SUBMITTED', one.data?.events?.[0]?.action === 'SUBMITTED');
assert('event mein naam', one.data?.events?.[0]?.actorName === 'Test editor');
check('get: anjaan id', await call('GET', `${A}/00000000-0000-0000-0000-000000000000`, undefined, owner.accessToken), 404);
check('outsider get (A path)', await call('GET', `${A}/${approval.id}`, undefined, outsider.accessToken), 404);
check('A ka approval B ke path par', await call('GET', `${B}/${approval.id}`, undefined, outsider.accessToken), 404);

const ZERO = '00000000-0000-0000-0000-000000000000';
const D = (id) => `${A}/${id}/decision`;
const decide = (token, id, body) => call('POST', D(id), body, token);
const cancel = (token, id) => call('POST', `${A}/${id}/cancel`, {}, token);
const contentPath = (id) => `/agencies/${agencyA.id}/content/${id}`;
const makeDraft = async (label) =>
  check(label, await call('POST', `/agencies/${agencyA.id}/content/generate`, {
    clientId: clientA.id,
    brief: 'Write a short welcome email for new customers',
    contentType: 'EMAIL',
  }, owner.accessToken), 201).data?.draft;

console.log('\n--- 6C: decision (roles + validation) ---');
check('editor review nahi kar sakta', await decide(editor.accessToken, approval.id, { action: 'APPROVE' }), 403);
check('viewer review nahi kar sakta', await decide(viewer.accessToken, approval.id, { action: 'APPROVE' }), 403);
check('outsider review (A path)', await decide(outsider.accessToken, approval.id, { action: 'APPROVE' }), 404);
check('outsider, B path par A ka approval', await call('POST', `${B}/${approval.id}/decision`, { action: 'APPROVE' }, outsider.accessToken), 404);
check('galat action', await decide(approver.accessToken, approval.id, { action: 'MAYBE' }), 400);
check('changes bina comment', await decide(approver.accessToken, approval.id, { action: 'REQUEST_CHANGES' }), 400);
check('reject, bahut chhota comment', await decide(approver.accessToken, approval.id, { action: 'REJECT', comment: 'x' }), 400);
check('anjaan approval', await decide(approver.accessToken, ZERO, { action: 'APPROVE' }), 404);

console.log('\n--- 6C: round 1 -> changes requested -> round 2 -> approve ---');
const ch = check('approver: request changes', await decide(approver.accessToken, approval.id, { action: 'REQUEST_CHANGES', comment: 'Please add a call to action.' }), 200);
assert('status CHANGES_REQUESTED', ch.data?.approval?.status === 'CHANGES_REQUESTED');
assert('decidedBy ka naam', ch.data?.approval?.decidedByName === 'Test approver');
assert('comment save hua', ch.data?.approval?.decisionComment === 'Please add a call to action.');
assert('history mein 2 events', ch.data?.events?.length === 2);
assert('2nd event CHANGES_REQUESTED', ch.data?.events?.[1]?.action === 'CHANGES_REQUESTED');
check('dobara faisla nahi ho sakta', await decide(approver.accessToken, approval.id, { action: 'APPROVE' }), 409);
check('draft ab edit ho sakta hai', await call('PATCH', contentPath(draft.id), { body: `${draft.body}\n\nCall us today!` }, editor.accessToken), 200);
const re = check('editor: dobara submit (round 2)', await submit(editor.accessToken, A, { draftId: draft.id }), 201);
const ap2 = re.data?.approval;
assert('round 2 alag approval', ap2?.id !== approval.id);
assert('round 2 draftVersion 2', ap2?.draftVersion === 2);
assert('round 2 snapshot mein naya text', ap2?.body?.includes('Call us today!'));
const ok2 = check('approver: approve', await decide(approver.accessToken, ap2.id, { action: 'APPROVE' }), 200);
assert('status APPROVED', ok2.data?.approval?.status === 'APPROVED');
assert('selfApproved false', ok2.data?.approval?.selfApproved === false);
check('approved draft edit nahi ho sakta', await call('PATCH', contentPath(draft.id), { title: 'x' }, owner.accessToken), 409);

console.log('\n--- 6C: cancel, own-submission rule, reject (2nd Gemini call) ---');
const draft2 = await makeDraft('owner: 2nd draft');
if (!draft2) process.exit(1);
const s2 = check('admin: draft2 submit', await submit(admin.accessToken, A, { draftId: draft2.id }), 201);
const ap3 = s2.data?.approval;
check('admin apni submission review nahi kar sakta', await decide(admin.accessToken, ap3.id, { action: 'APPROVE' }), 403);
check('editor doosre ka cancel nahi kar sakta', await cancel(editor.accessToken, ap3.id), 403);
check('approver cancel nahi kar sakta (role)', await cancel(approver.accessToken, ap3.id), 403);
check('viewer cancel nahi kar sakta (role)', await cancel(viewer.accessToken, ap3.id), 403);
const cn = check('admin: apna cancel', await cancel(admin.accessToken, ap3.id), 200);
assert('status CANCELLED', cn.data?.approval?.status === 'CANCELLED');
check('cancel ke baad faisla nahi', await decide(approver.accessToken, ap3.id, { action: 'APPROVE' }), 409);
check('draft2 wapas edit ho sakta hai', await call('PATCH', contentPath(draft2.id), { title: 'Welcome v2' }, owner.accessToken), 200);
const s2b = check('editor: draft2 submit', await submit(editor.accessToken, A, { draftId: draft2.id }), 201);
const rej = check('approver: reject', await decide(approver.accessToken, s2b.data.approval.id, { action: 'REJECT', comment: 'Not on brand.' }), 200);
assert('status REJECTED', rej.data?.approval?.status === 'REJECTED');
check('rejected draft edit nahi ho sakta', await call('PATCH', contentPath(draft2.id), { title: 'x' }, owner.accessToken), 409);
check('rejected draft archive ho sakta hai', await call('DELETE', contentPath(draft2.id), undefined, owner.accessToken), 200);

console.log('\n--- 6C: owner self-approval (3rd Gemini call) ---');
const draft3 = await makeDraft('owner: 3rd draft');
if (!draft3) process.exit(1);
const s3 = check('owner: draft3 submit', await submit(owner.accessToken, A, { draftId: draft3.id }), 201);
const self = check('owner: apna khud approve', await decide(owner.accessToken, s3.data.approval.id, { action: 'APPROVE', comment: 'Solo agency.' }), 200);
assert('status APPROVED', self.data?.approval?.status === 'APPROVED');
assert('selfApproved TRUE', self.data?.approval?.selfApproved === true);

console.log('\n--- 6C: ant mein list ---');
const countOf = async (status) => (await call('GET', `${A}?status=${status}`, undefined, owner.accessToken)).data?.approvals?.length;
assert('PENDING 0', (await countOf('PENDING')) === 0);
assert('APPROVED 2', (await countOf('APPROVED')) === 2);
assert('CHANGES_REQUESTED 1', (await countOf('CHANGES_REQUESTED')) === 1);
assert('REJECTED 1', (await countOf('REJECTED')) === 1);
assert('CANCELLED 1', (await countOf('CANCELLED')) === 1);

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
