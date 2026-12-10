// Chalao: $env:API_URL="http://localhost:3000/api/v1"; node backend\scripts\test-step9.mjs
import { execSync } from 'node:child_process';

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
    console.log(`FAIL  ${label} (${result.status}, want ${status}) ${JSON.stringify(result.error ?? result.data ?? '')}`);
  } else console.log(`PASS  ${label} (${result.status})`);
  return result;
}
function expect(label, condition) {
  if (!condition) failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${label}`);
}
function sql(query) {
  return execSync('docker compose exec -T postgres sh -c "psql -U $POSTGRES_USER -d $POSTGRES_DB"', {
    input: query,
    encoding: 'utf8',
  });
}

const stamp = Date.now();
const signup = async (who) =>
  check(`signup ${who}`, await call('POST', '/auth/signup',
    { name: `Test ${who}`, email: `${who}-${stamp}@example.test`, password: `Pw-${stamp}-x` }), 201).data;

const owner = await signup('owner');
const editor = await signup('editor');
const admin = await signup('admin');
const viewer = await signup('viewer');
const outsider = await signup('outsider');

const agency = check('agency A', await call('POST', '/agencies', { name: 'Temp Role Agency' }, owner.accessToken), 201).data.agency;
const A = `/agencies/${agency.id}`;
for (const [user, role] of [[editor, 'EDITOR'], [admin, 'ADMIN'], [viewer, 'VIEWER']]) {
  check(`member ${role}`, await call('POST', `${A}/members`, { email: user.user.email, role }, owner.accessToken), 201);
}
check('agency B (outsider)', await call('POST', '/agencies', { name: 'Other Agency' }, outsider.accessToken), 201);

const tempUrl = (user) => `${A}/members/${user.user.id}/temp-role`;
const createAgent = (token) =>
  call('POST', `${A}/agents/from-template`, { templateKey: 'social-media-planner' }, token);
// Chhota task: permission ho to 400 (validation), na ho to 403. Gemini nahi lagta.
const tryRun = (token) =>
  call('POST', `${A}/agents/nope/run`, { clientId: 'x', task: 'hi' }, token);

console.log('\n-- Baseline --');
check('editor agent nahi bana sakta', await createAgent(editor.accessToken), 403);
check('viewer run nahi kar sakta', await tryRun(viewer.accessToken), 403);

console.log('\n-- Sirf owner temp role de sakta hai --');
check('admin temp role nahi de sakta', await call('PUT', tempUrl(editor), { role: 'ADMIN', hours: 1 }, admin.accessToken), 403);
check('editor temp role nahi de sakta', await call('PUT', tempUrl(viewer), { role: 'EDITOR', hours: 1 }, editor.accessToken), 403);
check('bahar wala (doosri agency) 404', await call('PUT', tempUrl(editor), { role: 'ADMIN', hours: 1 }, outsider.accessToken), 404);

console.log('\n-- Validation --');
check('owner ko temp role nahi', await call('PUT', tempUrl(owner), { role: 'ADMIN', hours: 1 }, owner.accessToken), 400);
check('apne jaisi hi role nahi', await call('PUT', tempUrl(editor), { role: 'EDITOR', hours: 1 }, owner.accessToken), 400);
check('OWNER role nahi di ja sakti', await call('PUT', tempUrl(editor), { role: 'OWNER', hours: 1 }, owner.accessToken), 400);
check('hours 0 -> 400', await call('PUT', tempUrl(editor), { role: 'ADMIN', hours: 0 }, owner.accessToken), 400);
check('hours 721 -> 400', await call('PUT', tempUrl(editor), { role: 'ADMIN', hours: 721 }, owner.accessToken), 400);

console.log('\n-- Editor ko temp ADMIN --');
const granted = check('owner temp ADMIN deta hai', await call('PUT', tempUrl(editor), { role: 'ADMIN', hours: 1 }, owner.accessToken), 200);
expect('expiresAt wapas aaya', Boolean(granted.data?.expiresAt));
check('ab editor agent bana sakta hai', await createAgent(editor.accessToken), 201);
const stillRuns = await tryRun(editor.accessToken);
expect('editor ki purani permission bhi hai (run 403 nahi)', stillRuns.status !== 403);

const list1 = await call('GET', `${A}/members`, undefined, owner.accessToken);
const editorRow = list1.data.members.find((m) => m.userId === editor.user.id);
expect('members list mein tempRole ADMIN', editorRow?.tempRole === 'ADMIN' && Boolean(editorRow?.tempRoleExpiresAt));
expect('editor ka asli role EDITOR hi hai', editorRow?.role === 'EDITOR');

const me = await call('GET', '/me', undefined, editor.accessToken);
const meAgency = me.data.agencies.find((a) => a.id === agency.id);
expect('/me mein tempRole ADMIN', meAgency?.tempRole === 'ADMIN' && meAgency?.role === 'EDITOR');

console.log('\n-- Revoke --');
check('owner revoke karta hai', await call('DELETE', tempUrl(editor), undefined, owner.accessToken), 200);
check('revoke ke baad agent create 403', await createAgent(editor.accessToken), 403);
check('dobara revoke 404', await call('DELETE', tempUrl(editor), undefined, owner.accessToken), 404);

console.log('\n-- Expiry --');
check('viewer ko temp EDITOR', await call('PUT', tempUrl(viewer), { role: 'EDITOR', hours: 1 }, owner.accessToken), 200);
expect('temp EDITOR ke saath run 403 nahi', (await tryRun(viewer.accessToken)).status !== 403);
sql(`UPDATE "AgencyMember" SET "tempRoleExpiresAt" = NOW() - interval '1 minute'
     WHERE "agencyId" = '${agency.id}' AND "userId" = '${viewer.user.id}';`);
check('expiry ke baad run wapas 403', await tryRun(viewer.accessToken), 403);
const list2 = await call('GET', `${A}/members`, undefined, owner.accessToken);
const viewerRow = list2.data.members.find((m) => m.userId === viewer.user.id);
expect('expired temp role list mein nahi dikhta', !viewerRow?.tempRole);

console.log('\n-- Role badalne par temp role hat jati hai --');
check('viewer ko temp APPROVER', await call('PUT', tempUrl(viewer), { role: 'APPROVER', hours: 2 }, owner.accessToken), 200);
check('owner viewer ka role EDITOR karta hai', await call('PATCH', `${A}/members/${viewer.user.id}`, { role: 'EDITOR' }, owner.accessToken), 200);
const list3 = await call('GET', `${A}/members`, undefined, owner.accessToken);
const viewerRow2 = list3.data.members.find((m) => m.userId === viewer.user.id);
expect('role badalne par temp role saaf', !viewerRow2?.tempRole);

console.log('\n-- Audit log --');
const logs = sql(`SELECT action, role FROM "MemberRoleGrant" WHERE "agencyId" = '${agency.id}' ORDER BY "createdAt";`);
expect('grant aur revoke dono log hue', logs.includes('GRANTED') && logs.includes('REVOKED'));

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
