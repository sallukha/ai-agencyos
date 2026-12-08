// Chalao: $env:API_URL="http://localhost:3000/api/v1"; node backend\scripts\test-step8b.mjs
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
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label} (${result.status})`);
  return result;
}
function expect(label, condition) {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
}

const stamp = Date.now();
const signup = async (who) =>
  check(`signup ${who}`, await call('POST', '/auth/signup',
    { name: `Test ${who}`, email: `${who}-${stamp}@example.test`, password: `Pw-${stamp}-x` }), 201).data;

const owner = await signup('owner');
const admin = await signup('admin');
const editor = await signup('editor');
const viewer = await signup('viewer');
const outsider = await signup('outsider');

const agency = check('agency banana', await call('POST', '/agencies', { name: 'Agents Test Agency' }, owner.accessToken), 201).data.agency;
const base = `/agencies/${agency.id}/agents`;
for (const [u, role] of [[admin, 'ADMIN'], [editor, 'EDITOR'], [viewer, 'VIEWER']]) {
  check(`member jodna ${role}`, await call('POST', `/agencies/${agency.id}/members`, { email: u.user.email, role }, owner.accessToken), 201);
}

// Templates
const tpl = check('templates list (viewer)', await call('GET', `${base}/templates`, undefined, viewer.accessToken), 200).data.templates;
expect('3 templates mile', Array.isArray(tpl) && tpl.length === 3);
check('bina token block', await call('GET', base), 401);
check('bahar wala agents nahi dekh sakta', await call('GET', base, undefined, outsider.accessToken), 404);

// Create
const custom = {
  name: 'My Custom Agent',
  description: 'Test agent',
  systemPrompt: 'You are a helpful marketing assistant for an agency.',
  tools: ['search_knowledge', 'search_knowledge', 'create_draft'],
  temperature: 0.6,
};
const created = check('owner agent banaye', await call('POST', base, custom, owner.accessToken), 201).data.agent;
expect('tools dedupe hue', created.tools.length === 2);
expect('temperature number hai', created.temperature === 0.6);
expect('status ACTIVE', created.status === 'ACTIVE');
check('duplicate naam 409', await call('POST', base, custom, owner.accessToken), 409);
check('DUPLICATE (alag case) 409', await call('POST', base, { ...custom, name: 'my custom agent' }, owner.accessToken), 409);
check('editor agent nahi bana sakta', await call('POST', base, { ...custom, name: 'Editor Agent' }, editor.accessToken), 403);
check('viewer agent nahi bana sakta', await call('POST', base, { ...custom, name: 'Viewer Agent' }, viewer.accessToken), 403);
check('admin agent bana sakta', await call('POST', base, { ...custom, name: 'Admin Agent' }, admin.accessToken), 201);
check('galat tool naam 400', await call('POST', base, { ...custom, name: 'Bad Tool', tools: ['delete_everything'] }, owner.accessToken), 400);
check('extra field 400', await call('POST', base, { ...custom, name: 'Extra', agencyId: 'x' }, owner.accessToken), 400);
check('chhota prompt 400', await call('POST', base, { ...custom, name: 'Short', systemPrompt: 'hi' }, owner.accessToken), 400);

// From template
const fromTpl = check('template se agent', await call('POST', `${base}/from-template`, { templateKey: 'seo-blog-writer' }, owner.accessToken), 201).data.agent;
expect('templateKey save hua', fromTpl.templateKey === 'seo-blog-writer');
expect('template ke 3 tools', fromTpl.tools.length === 3);
check('same template dobara (naam same) 409', await call('POST', `${base}/from-template`, { templateKey: 'seo-blog-writer' }, owner.accessToken), 409);
check('same template alag naam 201', await call('POST', `${base}/from-template`, { templateKey: 'seo-blog-writer', name: 'SEO Writer 2' }, owner.accessToken), 201);
check('unknown template 400', await call('POST', `${base}/from-template`, { templateKey: 'nope' }, owner.accessToken), 400);

// List / get
const list = check('list (viewer)', await call('GET', base, undefined, viewer.accessToken), 200).data.agents;
expect('list mein 4 agents', list.length === 4);
check('get one', await call('GET', `${base}/${created.id}`, undefined, viewer.accessToken), 200);
check('get galat id', await call('GET', `${base}/does-not-exist`, undefined, owner.accessToken), 404);

// Update
const patched = check('owner update', await call('PATCH', `${base}/${created.id}`, { description: 'Updated', temperature: 0.3 }, owner.accessToken), 200).data.agent;
expect('description badla', patched.description === 'Updated' && patched.temperature === 0.3);
check('khaali patch 400', await call('PATCH', `${base}/${created.id}`, {}, owner.accessToken), 400);
check('status ARCHIVED patch se nahi', await call('PATCH', `${base}/${created.id}`, { status: 'ARCHIVED' }, owner.accessToken), 400);
check('editor update nahi kar sakta', await call('PATCH', `${base}/${created.id}`, { description: 'x' }, editor.accessToken), 403);
const paused = check('pause', await call('PATCH', `${base}/${created.id}`, { status: 'PAUSED' }, owner.accessToken), 200).data.agent;
expect('status PAUSED', paused.status === 'PAUSED');
check('rename duplicate 409', await call('PATCH', `${base}/${created.id}`, { name: 'Admin Agent' }, owner.accessToken), 409);

// Tenant isolation
const agencyB = check('doosri agency', await call('POST', '/agencies', { name: 'Other Agency' }, outsider.accessToken), 201).data.agency;
const baseB = `/agencies/${agencyB.id}/agents`;
const agentB = check('outsider apni agency mein agent', await call('POST', baseB, custom, outsider.accessToken), 201).data.agent;
check('owner doosri agency ka agent nahi dekh sakta (URL)', await call('GET', `${baseB}/${agentB.id}`, undefined, owner.accessToken), 404);
check('agency A ke URL se B ka agent nahi', await call('GET', `${base}/${agentB.id}`, undefined, owner.accessToken), 404);
check('agency A ke URL se B ka agent update nahi', await call('PATCH', `${base}/${agentB.id}`, { description: 'hack' }, owner.accessToken), 404);
check('agency A ke URL se B ka agent archive nahi', await call('DELETE', `${base}/${agentB.id}`, undefined, owner.accessToken), 404);
const stillB = check('B ka agent safe', await call('GET', `${baseB}/${agentB.id}`, undefined, outsider.accessToken), 200).data.agent;
expect('B ka agent badla nahi', stillB.description === 'Test agent');

// Archive
check('editor archive nahi kar sakta', await call('DELETE', `${base}/${created.id}`, undefined, editor.accessToken), 403);
check('owner archive', await call('DELETE', `${base}/${created.id}`, undefined, owner.accessToken), 200);
check('archived get 404', await call('GET', `${base}/${created.id}`, undefined, owner.accessToken), 404);
check('archived dobara archive 404', await call('DELETE', `${base}/${created.id}`, undefined, owner.accessToken), 404);
const afterArchive = check('list archive ke baad', await call('GET', base, undefined, owner.accessToken), 200).data.agents;
expect('archived list mein nahi', !afterArchive.some((agent) => agent.id === created.id));
check('archived ka naam dobara use ho sakta', await call('POST', base, custom, owner.accessToken), 201);

console.log(failed ? `\n${failed} test FAIL` : '\nSTEP 8B: ALL PASSED');
process.exitCode = failed ? 1 : 0;
