import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxOf, breakLines, overlap, placeLabels, corners } from '../../src/scripts/labels.ts';

const label = (id, x, y, deg, extra = {}) => ({ id, x, y, angle: (deg * Math.PI) / 180, sign: 1, dx: 10, dy: 0, w: 100, h: 12, line: 12, ...extra });

test('steep parallel names do not overlap although their upright bounding boxes do', () => {
  const a = boxOf(label('a', 0, 0, -60));
  const b = boxOf(label('b', 25, 0, -60));
  assert.equal(overlap(a, b), false);
  assert.equal(overlap(a, b, 15), true, 'the padding counts');
});

test('crossing and containing boxes overlap', () => {
  const a = boxOf(label('a', 0, 0, 0));
  assert.equal(overlap(a, boxOf(label('b', 60, -50, 90))), true);
  assert.equal(overlap(a, boxOf(label('c', 40, 0, 0, { w: 10, h: 4 }))), true);
});

test('text that ends at its node grows the other way', () => {
  const xs = corners(boxOf(label('a', 0, 0, 0, { sign: -1, dx: -10 }))).map(([x]) => x);
  assert.ok(Math.max(...xs) <= -10 + 1e-9 && Math.min(...xs) >= -110 - 1e-9);
});

test('names stay between the edges of the screen', () => {
  // the second name must move along to clear the first; that would take it over the edge
  const at = (id) => ({ id, x: 0, y: 0, angle: 0, sign: 1, dx: 0, dy: 0, w: 100, h: 60, line: 12 });
  const near = { ...at('b'), x: 90 };
  assert.ok(placeLabels([at('a'), near]).get('b'));
  assert.equal(placeLabels([at('a'), near], 0, [0, -30, 195, 30]).get('b'), null);
  assert.deepEqual(placeLabels([at('a')], 0, [0, -30, 100, 30]).get('a'), [0, 0]);
  assert.equal(placeLabels([at('a')], 0, [0, -30, 99, 30]).get('a'), null);
});

test('breakLines keeps the words and balances the lines', () => {
  assert.deepEqual(breakLines('Bilişim ve yapay zekâ', 2), ['Bilişim ve', 'yapay zekâ']);
  assert.deepEqual(breakLines('Computing and artificial intelligence', 3), ['Computing and', 'artificial', 'intelligence']);
  assert.deepEqual(breakLines('Matematik', 3), ['Matematik']);
  assert.deepEqual(breakLines('Fizik ve kimya', 1), ['Fizik ve kimya']);
});

test('placed names never overlap; a name without room is left out', () => {
  const fan = Array.from({ length: 12 }, (_, i) => {
    const deg = -170 + i * 14;
    const r = (deg * Math.PI) / 180;
    return label(`n${i}`, 80 * Math.cos(r), 80 * Math.sin(r), deg);
  });
  const placed = placeLabels(fan, 1);
  const boxes = fan.filter((l) => placed.get(l.id)).map((l) => boxOf(l, ...placed.get(l.id)));
  assert.equal(boxes.length, 12);
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => assert.equal(overlap(a, b), false)));
  const pile = Array.from({ length: 30 }, (_, i) => label(`p${i}`, 0, 0, 0));
  assert.ok([...placeLabels(pile).values()].includes(null));
});
