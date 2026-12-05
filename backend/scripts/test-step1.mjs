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
const stamp = Date.now();
const signup = async (who) => check(`signup ${who}`, await call('POST', '/auth/signup',
  { name: `Test ${who}`, email: `${who}-${stamp}@example.test`, password: `Pw-${stamp}-x` }), 201).data;

const a = await signup('owner');
const b = await signup('other');
const agency = check('agency banana', await call('POST', '/agencies', { name: 'Test Agency' }, a.accessToken), 201).data.agency;
const url = `/agencies/${agency.id}`;
check('me', await call('GET', '/me', undefined, a.accessToken), 200);
check('bina token block', await call('GET', url), 401);
check('bahar wala nahi dekh sakta', await call('GET', url, undefined, b.accessToken), 404);
check('owner update', await call('PATCH', url, { website: 'https://example.com' }, a.accessToken), 200);
check('member jodna', await call('POST', `${url}/members`, { email: b.user.email, role: 'VIEWER' }, a.accessToken), 201);
check('duplicate member block', await call('POST', `${url}/members`, { email: b.user.email, role: 'VIEWER' }, a.accessToken), 409);
check('viewer list dekh sakta', await call('GET', `${url}/members`, undefined, b.accessToken), 200);
check('viewer update nahi kar sakta', await call('PATCH', url, { name: 'Hacked' }, b.accessToken), 403);
check('owner role badle', await call('PATCH', `${url}/members/${b.user.id}`, { role: 'EDITOR' }, a.accessToken), 200);
check('owner khud remove nahi', await call('DELETE', `${url}/members/${a.user.id}`, undefined, a.accessToken), 404);
check('member remove', await call('DELETE', `${url}/members/${b.user.id}`, undefined, a.accessToken), 200);
check('removed member block', await call('GET', url, undefined, b.accessToken), 404);
console.log(failed ? `${failed} test FAIL` : 'Sab tests PASS');
process.exitCode = failed ? 1 : 0;