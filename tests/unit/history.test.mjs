import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLog, datesOf } from '../../src/lib/history.ts';

test('the first date is the last change, the last one the creation', () => {
  const log = '\0' + '2026-12-22\n\nM\ta.yaml\n' + '\0' + '2026-12-01\n\nM\ta.yaml\nA\tb.yaml\n' + '\0' + '2026-09-27\n\nA\ta.yaml\n';
  const dates = parseLog(log);
  assert.deepEqual(dates.get('a.yaml'), { created: '2026-09-27', changed: '2026-12-22' });
  assert.deepEqual(dates.get('b.yaml'), { created: '2026-12-01', changed: '2026-12-01' });
  assert.equal(parseLog('').size, 0);
});

test('a topic moved to another field keeps the day it was added', () => {
  const log = '\0' + '2027-02-03\n\nR099\tx/a.yaml\ty/a.yaml\n' + '\0' + '2027-01-02\n\nR100\ta.yaml\tx/a.yaml\n' + '\0' + '2026-09-27\n\nA\ta.yaml\n';
  assert.deepEqual(parseLog(log).get('y/a.yaml'), { created: '2026-09-27', changed: '2027-02-03' });
});

test('git answers in the form that is read', () => {
  assert.match(datesOf('content/nodes/insanlik.yaml')?.created ?? '', /^\d{4}-\d\d-\d\d$/);
});
