import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pair, routes } from '../../src/lib/paths.mjs';
import { clipDescription, scriptJson } from '../../src/lib/text.ts';

test('pair finds both addresses from either one', () => {
  const person = { tr: '/kisi/x/', en: '/en/person/x/' };
  assert.deepEqual(pair('/kisi/x/'), person);
  assert.deepEqual(pair('/en/person/x/'), person);
  assert.deepEqual(pair('/en/d/kelam/'), { tr: '/d/kelam/', en: '/en/d/kelam/' });
  for (const r of Object.values(routes)) assert.deepEqual([pair(r.tr), pair(r.en)], [{ ...r }, { ...r }]);
  assert.equal(pair('/404/'), undefined);
});

test('clipDescription keeps whole words and the limit', () => {
  assert.equal(clipDescription('  Kısa\n metin. '), 'Kısa metin.');
  const long = 'kelime '.repeat(60);
  const out = clipDescription(long);
  assert.ok(out.length <= 160 && out.endsWith('kelime…'), out);
  const two = `${'a'.repeat(60)} ${'b'.repeat(50)}. ${'c'.repeat(100)}`;
  assert.ok(clipDescription(two).endsWith('b.'));
  assert.ok(clipDescription('x'.repeat(500)).length <= 160);
});

test('scriptJson cannot close its script element', () => {
  const s = scriptJson({ a: '</script><!-- <b>', b: '\u2028' });
  assert.ok(!s.includes('<'));
  assert.deepEqual(JSON.parse(s), { a: '</script><!-- <b>', b: '\u2028' });
});
