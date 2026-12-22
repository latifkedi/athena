import { test } from 'node:test';
import assert from 'node:assert/strict';
import { probe, judge } from '../../scripts/lib/links.mjs';

const server = (answers) => {
  const seen = [];
  const fetchImpl = async (_url, { method }) => {
    seen.push(method);
    const a = answers[method];
    if (a instanceof Error) throw a;
    return { status: a };
  };
  return { fetchImpl, seen };
};
const networkError = (code) => Object.assign(new Error('fetch failed'), { cause: { code } });

test('a good HEAD is enough', async () => {
  const s = server({ HEAD: 200, GET: 500 });
  assert.deepEqual(await probe('https://x', s), { code: 200 });
  assert.deepEqual(s.seen, ['HEAD']);
});

test('HEAD 404 but GET 200 is a working page', async () => {
  const s = server({ HEAD: 404, GET: 200 });
  assert.deepEqual(await probe('https://x', s), { code: 200 });
  assert.equal(judge(await probe('https://x', s), undefined, '2026-12-01'), null);
});

test('HEAD fails on the network, GET decides', async () => {
  assert.deepEqual(await probe('https://x', server({ HEAD: networkError('ECONNRESET'), GET: 200 })), { code: 200 });
  assert.deepEqual(await probe('https://x', server({ HEAD: 200 + 204, GET: networkError('ENOTFOUND') })), {
    code: 'ENOTFOUND',
    network: true,
  });
});

test('a server that slows us down is not asked twice', async () => {
  for (const [answer, code] of [[429, 429], [503, 503], [Object.assign(new Error('slow'), { name: 'TimeoutError' }), 'TimeoutError']]) {
    const s = server({ HEAD: answer, GET: 200 });
    const res = await probe('https://x', s);
    assert.equal(res.code, code);
    assert.deepEqual(s.seen, ['HEAD']);
    assert.equal(judge(res, { count: 5 }, 'd'), null);
  }
  // a host that takes no connection at all, month after month, is reported
  assert.equal(judge({ code: 'UND_ERR_CONNECT_TIMEOUT', network: true }, { count: 1 }, 'd').show, true);
});

test('refusals and slow answers are not reported', () => {
  for (const code of [200, 301, 401, 403, 429, 503]) assert.equal(judge({ code }, { count: 5 }, 'd'), null);
  assert.equal(judge({ code: 'TimeoutError', network: true }, { count: 5 }, 'd'), null);
});

test('a page that is gone is shown at once, other failures after two runs', () => {
  assert.equal(judge({ code: 404 }, undefined, 'd').show, true);
  assert.equal(judge({ code: 'ENOTFOUND', network: true }, undefined, 'd').show, true);
  const first = judge({ code: 502 }, undefined, '2026-11-01');
  assert.deepEqual(first, { code: 502, since: '2026-11-01', seen: '2026-11-01', count: 1, show: false });
  const second = judge({ code: 502 }, first, '2026-12-01');
  assert.deepEqual(second, { code: 502, since: '2026-11-01', seen: '2026-12-01', count: 2, show: true });
});
