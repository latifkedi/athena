import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pair, routes } from '../../src/lib/paths.mjs';
import { archiveHref, clipDescription, fill, scriptJson } from '../../src/lib/text.ts';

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

test('fill takes every value as it is', () => {
  assert.equal(fill('“{q}”: {n}', { q: '$& $1 $$ $`', n: 3 }), '“$& $1 $$ $`”: 3');
  assert.equal(fill('“{q}”: {n}', { q: '{n}', n: 0 }), '“{n}”: 0');
  assert.equal(fill('{other}', { q: 'x' }), '{other}');
});

test('scriptJson cannot close its script element', () => {
  const s = scriptJson({ a: '</script><!-- <b>', b: '\u2028' });
  assert.ok(!s.includes('<'));
  assert.deepEqual(JSON.parse(s), { a: '</script><!-- <b>', b: '\u2028' });
});

test('a source already in the Wayback Machine gets no second archive link', () => {
  const snapshot = 'https://web.archive.org/web/20250524041637/https://example.org/a.pdf';
  assert.equal(archiveHref(snapshot), undefined);
  assert.equal(archiveHref(snapshot, undefined, 'https://web.archive.org/web/2026/x'), undefined);
  assert.equal(archiveHref('https://example.org/a'), 'https://web.archive.org/web/2*/https://example.org/a');
  assert.equal(archiveHref('https://example.org/a', undefined, 'https://kept/1'), 'https://kept/1');
  assert.equal(archiveHref(undefined), undefined);
});
