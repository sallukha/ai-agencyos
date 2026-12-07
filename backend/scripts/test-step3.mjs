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
async function upload(token, agencyId, { clientId, name, bytes, category }) {
  const form = new FormData();
  if (clientId) form.append('clientId', clientId);
  if (category) form.append('category', category);
  if (name) form.append('file', new Blob([bytes]), name);
  const res = await fetch(`${BASE}/agencies/${agencyId}/documents`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
}
async function download(token, agencyId, documentId) {
  const res = await fetch(`${BASE}/agencies/${agencyId}/documents/${documentId}/download`, {
    headers: { authorization: `Bearer ${token}` },
  });
  return { status: res.status, headers: res.headers, buffer: Buffer.from(await res.arrayBuffer()) };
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

const agencyA = check('agency A', await call('POST', '/agencies', { name: 'Agency A' }, owner.accessToken), 201).data.agency;
const agencyB = check('agency B (outsider ki)', await call('POST', '/agencies', { name: 'Agency B' }, outsider.accessToken), 201).data.agency;
check('viewer ko member banao', await call('POST', `/agencies/${agencyA.id}/members`, { email: viewer.user.email, role: 'VIEWER' }, owner.accessToken), 201);
const clientA = check('client A', await call('POST', `/agencies/${agencyA.id}/clients`, { name: 'Spice Cafe' }, owner.accessToken), 201).data.client;
const clientB = check('client B', await call('POST', `/agencies/${agencyB.id}/clients`, { name: 'Other Client' }, outsider.accessToken), 201).data.client;

const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
const txtBytes = Buffer.from('Brand voice: warm and friendly.\n');

// Upload
const pdf = check('owner PDF upload', await upload(owner.accessToken, agencyA.id,
  { clientId: clientA.id, name: 'Brand Book.pdf', bytes: pdfBytes, category: 'Brand' }), 201).data?.document;
const txt = check('owner TXT upload', await upload(owner.accessToken, agencyA.id,
  { clientId: clientA.id, name: 'notes.txt', bytes: txtBytes }), 201).data?.document;
assert('response mein naam, status aur size sahi', pdf?.fileName === 'Brand Book.pdf' && pdf?.status === 'UPLOADED' && pdf?.fileSizeBytes === pdfBytes.length);
assert('response mein storageKey nahi', pdf && !('storageKey' in pdf));
check('viewer upload nahi kar sakta', await upload(viewer.accessToken, agencyA.id, { clientId: clientA.id, name: 'v.txt', bytes: txtBytes }), 403);
check('outsider upload nahi kar sakta', await upload(outsider.accessToken, agencyA.id, { clientId: clientA.id, name: 'o.txt', bytes: txtBytes }), 404);
check('file ke bina block', await upload(owner.accessToken, agencyA.id, { clientId: clientA.id }), 400);
check('clientId ke bina block', await upload(owner.accessToken, agencyA.id, { name: 'a.txt', bytes: txtBytes }), 400);
check('galat type (.exe) block', await upload(owner.accessToken, agencyA.id, { clientId: clientA.id, name: 'virus.exe', bytes: Buffer.from('MZ') }), 400);
check('naqli PDF block', await upload(owner.accessToken, agencyA.id, { clientId: clientA.id, name: 'fake.pdf', bytes: Buffer.from('just text') }), 400);
check('binary wali .txt block', await upload(owner.accessToken, agencyA.id, { clientId: clientA.id, name: 'bin.txt', bytes: Buffer.from([65, 0, 66]) }), 400);
check('khali file block', await upload(owner.accessToken, agencyA.id, { clientId: clientA.id, name: 'empty.txt', bytes: Buffer.alloc(0) }), 400);
check('doosri agency ke client par upload block', await upload(owner.accessToken, agencyA.id, { clientId: clientB.id, name: 'x.txt', bytes: txtBytes }), 404);
const temp = check('temp client', await call('POST', `/agencies/${agencyA.id}/clients`, { name: 'Temp' }, owner.accessToken), 201).data.client;
check('temp client archive', await call('DELETE', `/agencies/${agencyA.id}/clients/${temp.id}`, undefined, owner.accessToken), 200);
check('archived client par upload block', await upload(owner.accessToken, agencyA.id, { clientId: temp.id, name: 'x.txt', bytes: txtBytes }), 404);
check('11 MB file block (limit 10 MB)', await upload(owner.accessToken, agencyA.id, { clientId: clientA.id, name: 'huge.txt', bytes: Buffer.alloc(11 * 1024 * 1024, 'a') }), 413);

// List
const listA = check('owner list', await call('GET', `/agencies/${agencyA.id}/documents`, undefined, owner.accessToken), 200);
assert('list mein 2 documents', listA.data.documents.length === 2);
assert('list mein storageKey nahi', listA.data.documents.every((d) => !('storageKey' in d)));
const byClient = await call('GET', `/agencies/${agencyA.id}/documents?clientId=${clientA.id}`, undefined, owner.accessToken);
assert('client filter kaam karta hai', byClient.data.documents.length === 2);
const byOther = await call('GET', `/agencies/${agencyA.id}/documents?clientId=${clientB.id}`, undefined, owner.accessToken);
assert('doosre client ka filter khali', byOther.data.documents.length === 0);
check('viewer list dekh sakta', await call('GET', `/agencies/${agencyA.id}/documents`, undefined, viewer.accessToken), 200);
check('outsider A ki list nahi dekh sakta', await call('GET', `/agencies/${agencyA.id}/documents`, undefined, outsider.accessToken), 404);
const listB = await call('GET', `/agencies/${agencyB.id}/documents`, undefined, outsider.accessToken);
assert('agency B ki list khali', listB.data.documents.length === 0);

// Download
const dl = await download(owner.accessToken, agencyA.id, pdf.id);
assert('owner download (200)', dl.status === 200);
assert('download ki file bilkul wahi hai', Buffer.compare(dl.buffer, pdfBytes) === 0);
assert('Content-Type application/pdf', dl.headers.get('content-type')?.startsWith('application/pdf'));
assert('attachment header', /attachment/.test(dl.headers.get('content-disposition') ?? ''));
assert('nosniff header', dl.headers.get('x-content-type-options') === 'nosniff');
assert('viewer download kar sakta', (await download(viewer.accessToken, agencyA.id, pdf.id)).status === 200);
assert('outsider A ke URL se download nahi (404)', (await download(outsider.accessToken, agencyA.id, pdf.id)).status === 404);
assert('outsider B ke URL se A ki file nahi (404)', (await download(outsider.accessToken, agencyB.id, pdf.id)).status === 404);

// Delete
check('viewer delete nahi kar sakta', await call('DELETE', `/agencies/${agencyA.id}/documents/${pdf.id}`, undefined, viewer.accessToken), 403);
check('outsider B ke URL se delete nahi', await call('DELETE', `/agencies/${agencyB.id}/documents/${pdf.id}`, undefined, outsider.accessToken), 404);
check('owner PDF delete', await call('DELETE', `/agencies/${agencyA.id}/documents/${pdf.id}`, undefined, owner.accessToken), 200);
check('owner TXT delete', await call('DELETE', `/agencies/${agencyA.id}/documents/${txt.id}`, undefined, owner.accessToken), 200);
assert('delete ke baad download 404', (await download(owner.accessToken, agencyA.id, pdf.id)).status === 404);
const after = await call('GET', `/agencies/${agencyA.id}/documents`, undefined, owner.accessToken);
assert('delete ke baad list khali', after.data.documents.length === 0);
check('dobara delete 404', await call('DELETE', `/agencies/${agencyA.id}/documents/${pdf.id}`, undefined, owner.accessToken), 404);

// 2 MB upload (nginx ki limit check)
const big = await upload(owner.accessToken, agencyA.id, { clientId: clientA.id, name: 'two-mb.txt', bytes: Buffer.alloc(2 * 1024 * 1024, 'a') });
check('2 MB file upload (nginx limit)', big, 201);
if (big.data?.document) await call('DELETE', `/agencies/${agencyA.id}/documents/${big.data.document.id}`, undefined, owner.accessToken);

console.log(failed ? `${failed} test FAIL` : 'Sab tests PASS');
process.exitCode = failed ? 1 : 0;