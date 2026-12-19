// Proves task privacy: run with the backend up via `npm run test:privacy`.
const API = process.env.API_URL || 'http://localhost:5001/api';
let passed = 0;
let failed = 0;

const check = (label, ok) => {
  ok ? passed++ : failed++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}`);
};

async function call(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

(async () => {
  const stamp = Date.now();
  const pw = 'Test@1234';
  console.log(`Testing against ${API}\n`);

  const a = await call('POST', '/auth/register', null, { name: 'User A', email: `a_${stamp}@test.com`, password: pw });
  const b = await call('POST', '/auth/register', null, { name: 'User B', email: `b_${stamp}@test.com`, password: pw });
  if (a.status !== 201 || b.status !== 201) {
    console.error('Could not register test users. Is the backend + MongoDB running?', a.data, b.data);
    process.exit(1);
  }
  const [tokenA, tokenB] = [a.data.token, b.data.token];

  console.log('Authentication');
  check('No token is rejected (401)', (await call('GET', '/tasks')).status === 401);
  check('Invalid token is rejected (401)', (await call('GET', '/tasks', 'bad-token')).status === 401);

  console.log('\nUser A creates a task');
  const created = await call('POST', '/tasks', tokenA, {
    title: 'A private task',
    priority: 'high',
    dueDate: new Date(Date.now() + 86400000).toISOString(),
  });
  check('Task created (201)', created.status === 201);
  const id = created.data.task?._id;

  console.log("\nUser B tries to access User A's task");
  check('B cannot view it (404)', (await call('GET', `/tasks/${id}`, tokenB)).status === 404);
  check('B cannot edit it (404)', (await call('PUT', `/tasks/${id}`, tokenB, { title: 'hacked' })).status === 404);
  check('B cannot complete it (404)', (await call('PATCH', `/tasks/${id}/toggle`, tokenB)).status === 404);
  check('B cannot delete it (404)', (await call('DELETE', `/tasks/${id}`, tokenB)).status === 404);
  const listB = await call('GET', '/tasks', tokenB);
  check("B's task list is empty", listB.status === 200 && listB.data.tasks.length === 0);
  check("B's stats count 0 tasks", (await call('GET', '/tasks/stats', tokenB)).data.stats?.total === 0);

  console.log('\nA `user` field in the request body is ignored');
  const spoof = await call('POST', '/tasks', tokenB, { title: 'spoof', user: a.data.user.id });
  const listA = await call('GET', '/tasks', tokenA);
  check("Spoofed task is not in A's list", !listA.data.tasks.some((t) => t.title === 'spoof'));
  check('Spoofed task belongs to B', spoof.status === 201 && (await call('GET', '/tasks', tokenB)).data.tasks.some((t) => t.title === 'spoof'));

  console.log('\nUser A keeps full access');
  const getA = await call('GET', `/tasks/${id}`, tokenA);
  check('A can view it', getA.status === 200 && getA.data.task.title === 'A private task');
  check('A can complete it', (await call('PATCH', `/tasks/${id}/toggle`, tokenA)).data.task?.completed === true);
  check('A can reopen it', (await call('PATCH', `/tasks/${id}/toggle`, tokenA)).data.task?.completed === false);
  check('A can edit it', (await call('PUT', `/tasks/${id}`, tokenA, { title: 'A edited' })).data.task?.title === 'A edited');
  check('A can delete it', (await call('DELETE', `/tasks/${id}`, tokenA)).status === 200);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
