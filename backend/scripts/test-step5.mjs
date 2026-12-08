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
const signup = async (who) =>
  check(`signup ${who}`, await call('POST', '/auth/signup',
    { name: `Test ${who}`, email: `${who}-${stamp}@example.test`, password: `Pw-${stamp}-x` }), 201).data;

const owner = await signup('owner');
const viewer = await signup('viewer');
const outsider = await signup('outsider');

const agencyA = check('agency A', await call('POST', '/agencies', { name: 'Agency A' }, owner.accessToken), 201).data.agency;
const agencyB = check('agency B (outsider ki)', await call('POST', '/agencies', { name: 'Agency B' }, outsider.accessToken), 201).data.agency;

const clientA = check('client A', await call('POST', `/agencies/${agencyA.id}/clients`, { name: 'Client A' }, owner.accessToken), 201).data.client;
const clientB = check('client B (agency B ka)', await call('POST', `/agencies/${agencyB.id}/clients`, { name: 'Client B' }, outsider.accessToken), 201).data.client;

const added = await call('POST', `/agencies/${agencyA.id}/members`, { email: `viewer-${stamp}@example.test`, role: 'VIEWER' }, owner.accessToken);
console.log(`INFO  viewer ko agency A mein jodna -> ${added.status}`);

const A = `/agencies/${agencyA.id}/content`;
const B = `/agencies/${agencyB.id}/content`;
const gen = (token, path, body) => call('POST', `${path}/generate`, body, token);

console.log('\n--- validation ---');
check('generate: khaali body', await gen(owner.accessToken, A, {}), 400);
check('generate: brief bahut chhota', await gen(owner.accessToken, A, { clientId: clientA.id, brief: 'hi' }), 400);
check('generate: galat contentType', await gen(owner.accessToken, A, { clientId: clientA.id, brief: 'Write something nice', contentType: 'POEM' }), 400);
check('generate: bina login', await gen(undefined, A, { clientId: clientA.id, brief: 'Write something nice' }), 401);

console.log('\n--- tenant isolation (generate) ---');
check('outsider, agency A ke path par generate', await gen(outsider.accessToken, A, { clientId: clientA.id, brief: 'Write a welcome post' }), 404);
check('owner A, agency B ka client use kare', await gen(owner.accessToken, A, { clientId: clientB.id, brief: 'Write a welcome post' }), 404);

console.log('\n--- roles ---');
check('viewer: list kar sakta hai', await call('GET', A, undefined, viewer.accessToken), 200);
check('viewer: generate nahi kar sakta', await gen(viewer.accessToken, A, { clientId: clientA.id, brief: 'Write a welcome post' }), 403);

console.log('\n--- generate (asli Gemini call) ---');
const g = check('owner: generate', await gen(owner.accessToken, A, {
  clientId: clientA.id,
  brief: 'Write a short welcome email for new customers',
  contentType: 'EMAIL',
}), 201);
const draft = g.data?.draft;
assert('draft ki body khaali nahi', typeof draft?.body === 'string' && draft.body.length > 20);
assert('status DRAFT', draft?.status === 'DRAFT');
assert('version 1', draft?.version === 1);
assert('contentType EMAIL', draft?.contentType === 'EMAIL');
assert('tokens saved', draft?.inputTokens > 0 && draft?.outputTokens > 0);
assert('is client ke koi document nahi: sources khaali', Array.isArray(draft?.sources) && draft.sources.length === 0);
assert('usedKnowledge false', g.data?.usedKnowledge === false);

if (!draft) {
  console.log('\nDraft nahi bana, baaki tests rok diye.');
  process.exit(1);
}

console.log('\n--- list / get ---');
const list = check('owner: list', await call('GET', A, undefined, owner.accessToken), 200);
assert('list mein 1 draft', list.data?.drafts?.length === 1);
const filtered = check('owner: galat clientId filter', await call('GET', `${A}?clientId=${clientB.id}`, undefined, owner.accessToken), 200);
assert('filter par 0 draft', filtered.data?.drafts?.length === 0);
check('get draft', await call('GET', `${A}/${draft.id}`, undefined, owner.accessToken), 200);
check('get: anjaan id', await call('GET', `${A}/00000000-0000-0000-0000-000000000000`, undefined, owner.accessToken), 404);

console.log('\n--- tenant isolation (read/write) ---');
check('outsider: list (agency A path)', await call('GET', A, undefined, outsider.accessToken), 404);
check('outsider: get', await call('GET', `${A}/${draft.id}`, undefined, outsider.accessToken), 404);
check('outsider: patch', await call('PATCH', `${A}/${draft.id}`, { title: 'hacked' }, outsider.accessToken), 404);
check('outsider: delete', await call('DELETE', `${A}/${draft.id}`, undefined, outsider.accessToken), 404);
check('agency B ke path par agency A ka draft', await call('GET', `${B}/${draft.id}`, undefined, outsider.accessToken), 404);

console.log('\n--- edit ---');
check('viewer: patch nahi kar sakta', await call('PATCH', `${A}/${draft.id}`, { title: 'x' }, viewer.accessToken), 403);
check('patch: khaali body {}', await call('PATCH', `${A}/${draft.id}`, {}, owner.accessToken), 400);
const patched = check('owner: title badlo', await call('PATCH', `${A}/${draft.id}`, { title: 'Welcome email v2' }, owner.accessToken), 200);
assert('title badla', patched.data?.draft?.title === 'Welcome email v2');
assert('version 2 hua', patched.data?.draft?.version === 2);
assert('body nahi badli', patched.data?.draft?.body === draft.body);

console.log('\n--- meta + naye types ---');
const withMeta = check(
  'patch: meta save',
  await call('PATCH', `${A}/${draft.id}`, { meta: { seoTitle: 'My SEO title', targetKeyword: 'welcome email' } }, owner.accessToken),
  200
);
assert('meta save hua', withMeta.data?.draft?.meta?.seoTitle === 'My SEO title');
check(
  'patch: anjaan meta key',
  await call('PATCH', `${A}/${draft.id}`, { meta: { hack: 'x' } }, owner.accessToken),
  400
);
const g2 = check('generate: BLOG_OUTLINE + options', await gen(owner.accessToken, A, {
  clientId: clientA.id,
  brief: 'Outline a post about choosing a marketing agency',
  contentType: 'BLOG_OUTLINE',
  options: { language: 'Hinglish', length: 'Short (~400 words)', targetKeyword: 'marketing agency' },
}), 201);
assert('options meta mein saved', g2.data?.draft?.meta?.language === 'Hinglish');
assert('contentType BLOG_OUTLINE', g2.data?.draft?.contentType === 'BLOG_OUTLINE');
if (g2.data?.draft?.id) {
  check('dusra draft archive', await call('DELETE', `${A}/${g2.data.draft.id}`, undefined, owner.accessToken), 200);
}

console.log('\n--- archive ---');
check('viewer: delete nahi kar sakta', await call('DELETE', `${A}/${draft.id}`, undefined, viewer.accessToken), 403);
check('owner: archive', await call('DELETE', `${A}/${draft.id}`, undefined, owner.accessToken), 200);
check('archive ke baad get', await call('GET', `${A}/${draft.id}`, undefined, owner.accessToken), 404);
const after = check('archive ke baad list', await call('GET', A, undefined, owner.accessToken), 200);
assert('list khaali', after.data?.drafts?.length === 0);
check('archive ke baad patch', await call('PATCH', `${A}/${draft.id}`, { title: 'again' }, owner.accessToken), 404);
check('dobara archive', await call('DELETE', `${A}/${draft.id}`, undefined, owner.accessToken), 404);

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);