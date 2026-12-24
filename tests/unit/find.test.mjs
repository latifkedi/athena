// Finding topics by name: src/lib/find.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { find, loose, near, prepare } from '../../src/lib/find.ts';

const tr = prepare(
  [
    { u: '/d/kelam/', t: 'Kelam', k: 'Alan', c: 'f', i: 'kelam' },
    { u: '/d/tehafut/', t: "Gazzâlî'nin Tehâfütü'l-Felâsife'si", k: 'Kelam', w: "Al-Ghazali's Incoherence of the Philosophers", i: 'tehafut' },
    { u: '/kisi/gazzali/', t: 'Gazzâlî', k: 'Kişi', w: 'Al-Ghazālī', c: 'p' },
    { u: '/d/kuantum/', t: 'Kuantum mekaniği', k: 'Fizik', w: 'Quantum mechanics Max Planck', i: 'kuantum' },
    { u: '/d/isik/', t: 'Maxwell denklemleri ve ışık', k: 'Fizik', i: 'isik' },
    { u: '/d/atom/', t: 'Kelam atomculuğu', k: 'Kelam', i: 'atom' },
  ],
  'tr',
);
const titles = (q) => find(tr, q, 'tr').map((e) => e.t);

test('spelling, case, accents and doubled letters do not matter', () => {
  for (const q of ['Gazali', 'gazzali', 'GAZZALİ', 'GAZALI', 'gazzâlî', '  gazali  ', 'ghazali']) assert.equal(titles(q)[0], 'Gazzâlî', q);
  for (const q of ['kuantum', 'KUANTUM', 'quantum', 'planck', 'mekanigi kuantum']) assert.deepEqual(titles(q), ['Kuantum mekaniği'], q);
  for (const q of ['ışık', 'IŞIK', 'isik', 'Işık']) assert.deepEqual(titles(q), ['Maxwell denklemleri ve ışık'], q);
  assert.equal(titles("tehafütü'l felasife")[0], "Gazzâlî'nin Tehâfütü'l-Felâsife'si");
});

test('the closest name comes first', () => {
  assert.deepEqual(titles('kelam'), ['Kelam', 'Kelam atomculuğu']);
  assert.deepEqual(titles('atom'), ['Kelam atomculuğu']);
});

test('nothing is found for nothing, signs or unknown words', () => {
  for (const q of ['', '   ', '!?', '<b>', 'zzzz', 'ab'.repeat(250)]) assert.deepEqual(titles(q), [], q);
});

test('a slip of the finger leads to the word that was meant', () => {
  assert.equal(near(tr, 'kuantun', 'tr')[0]?.t, 'Kuantum mekaniği');
  assert.equal(near(tr, 'klam', 'tr')[0]?.t, 'Kelam');
  assert.deepEqual(near(tr, 'zzzzqqq', 'tr'), []);
  assert.deepEqual(near(tr, 'ab', 'tr'), [], 'two letters are too few to guess');
});

test('the loose form keeps other scripts', () => {
  assert.equal(loose('Ḳur’ân', 'tr'), loose("Kur'an", 'tr'));
  assert.equal(loose('Ψυχή', 'tr').length > 0, true);
});
