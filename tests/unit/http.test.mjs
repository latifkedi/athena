import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { get, jsonOf, Later } from '../../scripts/lib/http.mjs';

test('a server that never answers does not hold up the monthly feed', async () => {
  let asked = 0;
  const server = createServer(() => void asked++); // takes the request and stays silent
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const started = Date.now();
  const url = `http://127.0.0.1:${server.address().port}/`;
  await assert.rejects(get(url, 'text', { timeout: 100, pause: 1 }), { name: 'TimeoutError' });
  await assert.rejects(get(`${url}next`, 'text', { timeout: 100, pause: 1 }), /does not answer/); // and is not asked again
  server.closeAllConnections();
  server.close();
  assert.equal(asked, 3);
  assert.ok(Date.now() - started < 5000);
});

test('get repeats a failed request but not a rejected one', async () => {
  const run = async (...statuses) => {
    let calls = 0;
    const fetchImpl = async () => new Response('{"a":1}', { status: statuses[calls++] });
    const answer = await get('https://x', 'json', { fetchImpl, pause: 1 }).catch((e) => e.message);
    return [calls, answer];
  };
  assert.deepEqual(await run(503, 429, 200), [3, { a: 1 }]);
  assert.deepEqual(await run(500, 500, 500), [3, 'HTTP 500']);
  assert.deepEqual(await run(403), [1, 'HTTP 403']);
});

test('an unreadable answer is a reason to try later, not a crash', async () => {
  assert.deepEqual(await jsonOf(new Response('{"a":1}')), { a: 1 });
  await assert.rejects(jsonOf(new Response('<html>Temporarily offline</html>')), Later);
  await assert.rejects(jsonOf(new Response('')), (e) => e instanceof Later && e.wait > 0);
});
