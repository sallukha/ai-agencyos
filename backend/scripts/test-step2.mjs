const BASE = process.env.API_URL ?? 'http://localhost:3000/api/v1';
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
function assert(label, ok) {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
}
const stamp = Date.now();
const signup = async (who) => check(`signup ${who}`, await call('POST', '/auth/signup',
  { name: `Test ${who}`, email: `${who}-${stamp}@example.test`, password: `Pw-${stamp}-x` }), 201).data;

const owner = await signup('owner');
const viewer = await signup('viewer');
const outsider = await signup('outsider');

const agency = check('agency A', await call('POST', '/agencies', { name: 'Agency A' }, owner.accessToken), 201).data.agency;
const agencyB = check('agency B (outsider ki)', await call('POST', '/agencies', { name: 'Agency B' }, outsider.accessToken), 201).data.agency;
check('viewer ko member banao', await call('POST', `/agencies/${agency.id}/members`, { email: viewer.user.email, role: 'VIEWER' }, owner.accessToken), 201);

const A = `/agencies/${agency.id}/clients`;
const client = check('owner client banaye', await call('POST', A, { name: 'Spice Cafe', industry: 'Restaurant', website: 'https://spice.example.com', services: ['SEO', 'Social'] }, owner.accessToken), 201).data.client;
check('galat website block', await call('POST', A, { name: 'Bad', website: 'javascript:alert(1)' }, owner.accessToken), 400);
check('chhota naam block', await call('POST', A, { name: 'x' }, owner.accessToken), 400);
check('viewer client nahi bana sakta', await call('POST', A, { name: 'Viewer Client' }, viewer.accessToken), 403);
check('viewer list dekh sakta', await call('GET', A, undefined, viewer.accessToken), 200);
check('viewer ek client dekh sakta', await call('GET', `${A}/${client.id}`, undefined, viewer.accessToken), 200);
check('viewer edit nahi kar sakta', await call('PATCH', `${A}/${client.id}`, { name: 'Hacked' }, viewer.accessToken), 403);
check('viewer archive nahi kar sakta', await call('DELETE', `${A}/${client.id}`, undefined, viewer.accessToken), 403);
check('bina token block', await call('GET', A), 401);
check('bahar wala agency A ki list nahi dekh sakta', await call('GET', A, undefined, outsider.accessToken), 404);
check('bahar wala apni agency B se A ka client nahi dekh sakta', await call('GET', `/agencies/${agencyB.id}/clients/${client.id}`, undefined, outsider.accessToken), 404);
check('bahar wala B se A ka client edit nahi kar sakta', await call('PATCH', `/agencies/${agencyB.id}/clients/${client.id}`, { name: 'Hacked' }, outsider.accessToken), 404);
check('bahar wala B se A ka client archive nahi kar sakta', await call('DELETE', `/agencies/${agencyB.id}/clients/${client.id}`, undefined, outsider.accessToken), 404);
const bList = check('agency B ki list', await call('GET', `/agencies/${agencyB.id}/clients`, undefined, outsider.accessToken), 200);
assert('agency B ki list khali hai', bList.data.clients.length === 0);
const edited = check('owner edit', await call('PATCH', `${A}/${client.id}`, { brandVoice: 'Warm and friendly' }, owner.accessToken), 200);
assert('edit save hua, naam waisa hi', edited.data.client.brandVoice === 'Warm and friendly' && edited.data.client.name === 'Spice Cafe');
check('owner archive', await call('DELETE', `${A}/${client.id}`, undefined, owner.accessToken), 200);
const afterList = check('archive ke baad list', await call('GET', A, undefined, owner.accessToken), 200);
assert('archived client list mein nahi', afterList.data.clients.length === 0);
const withArchived = await call('GET', `${A}?includeArchived=true`, undefined, owner.accessToken);
assert('includeArchived=true mein dikhta hai', withArchived.data.clients.length === 1);
check('archived client edit nahi hota', await call('PATCH', `${A}/${client.id}`, { name: 'Again' }, owner.accessToken), 404);

const c2 = check('location aur status ke saath client', await call('POST', A, { name: 'Gym One', location: 'Pune, MH', status: 'ONBOARDING' }, owner.accessToken), 201).data.client;
assert('location aur status save hue', c2.location === 'Pune, MH' && c2.status === 'ONBOARDING');
check('status PAUSED karo', await call('PATCH', `${A}/${c2.id}`, { status: 'PAUSED' }, owner.accessToken), 200);
const l2 = await call('GET', A, undefined, owner.accessToken);
assert('paused client list mein dikhta hai', l2.data.clients.some((c) => c.id === c2.id && c.status === 'PAUSED'));
check('ARCHIVED status se client nahi ban sakta', await call('POST', A, { name: 'Bad Client', status: 'ARCHIVED' }, owner.accessToken), 400);
check('galat status block', await call('PATCH', `${A}/${c2.id}`, { status: 'DELETED' }, owner.accessToken), 400);

console.log(failed ? `${failed} test FAIL` : 'Sab tests PASS');
process.exitCode = failed ? 1 : 0;