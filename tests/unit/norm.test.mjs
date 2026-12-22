import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, dotlessPrefixes, turkishTerm } from '../../src/lib/norm.ts';

test('fold ignores case, accents and the dotless ı in both languages', () => {
  for (const s of ['Hârezmî', 'HAREZMİ', 'harezmi']) assert.equal(fold(s, 'tr'), 'harezmi');
  assert.equal(fold('Gazzâlî / al-Ghazālī', 'tr'), 'gazzali / al-ghazali');
  assert.equal(fold('İbn Sînâ', 'tr'), 'ibn sina');
  assert.equal(fold('İbn Sînâ', 'en'), 'ibn sina');
  assert.equal(fold('IŞIK', 'tr'), fold('ışık', 'tr'));
  assert.equal(fold('ʿIlm', 'en'), 'ilm');
});

test('a capital I in a Turkish search becomes ı only when the site has such a word', () => {
  const p = dotlessPrefixes('Işık, ısı ve kararlılık; kadınların katkısı. LIGO dedektörü, Einstein, yapay zekâ');
  const term = (s) => turkishTerm(s, p);
  assert.equal(term('IŞIK'), 'ışık');
  assert.equal(term('ISI'), 'ısı');
  assert.equal(term('KARARLILIK'), 'kararlılık');
  assert.equal(term('KADINLAR'), 'kadınlar');
  assert.equal(term('LIGO'), 'ligo');
  assert.equal(term('EINSTEIN AI'), 'einstein ai');
  assert.equal(term('İBN SİNA'), 'ibn sina');
  assert.equal(term('EVRİM'), 'evrim');
  assert.equal(term('kuantum'), 'kuantum');
});
