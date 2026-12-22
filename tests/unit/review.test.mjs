import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchPapers, citedWorks, workId } from '../../scripts/lib/review.mjs';

const node = (id, parent, en, extra = {}) => [id, { id, parent, type: 'idea', title: { en, tr: '' }, ...extra }];
const nodes = new Map([
  node('bilisim', 'insanlik', 'Computing', { type: 'field' }),
  node('turing', 'bilisim', 'The Turing machine and computability', { people: ['Alan Turing'] }),
  node('bohr', 'bilisim', 'The atom', { people: ['Niels Bohr'] }),
  node('kelam', 'insanlik', 'Kalam', { type: 'field' }),
  node('gazali', 'kelam', 'The Incoherence', { people: ['Gazzâlî / al-Ghazālī (Algazel)'] }),
  node('felasife', 'kelam', 'Peripatetic thought', { keywords: ['felâsife'] }),
  node('yakin-olum', 'kelam', 'Near-death experiences'),
]);
const match = (branch, title, url = 'https://x.org/1', cited) =>
  [...matchPapers(nodes, { [branch]: [{ title, url }] }, cited).keys()][0];

test('one ordinary shared word is not a match', () => {
  assert.equal(match('bilisim', 'Machine psychology for language models'), undefined);
});
test('two shared words are', () => {
  assert.equal(match('kelam', "Children's near-death experiences: a review"), 'yakin-olum');
});
test('a surname in either language or a keyword is enough', () => {
  assert.equal(match('bilisim', 'What Turing did not say'), 'turing');
  assert.equal(match('kelam', 'Reading Ghazali today'), 'gazali');
  assert.equal(match('kelam', 'Gazzâlî’de bilgi'), 'gazali');
  assert.equal(match('kelam', 'Felâsife’nin Kelâm Algısı'), 'felasife');
});
test('papers are matched within their own branch only', () => {
  assert.equal(match('bilisim', 'Near-death experiences'), undefined);
});
test('works already cited are left out, whatever form the id takes', () => {
  const cited = citedWorks([{ a: { doi: '10.1000/ABC' }, b: { arxiv: '2612.00001' }, c: { url: 'https://doi.org/10.2/x' }, d: null }, undefined]);
  assert.equal(match('kelam', 'Near-death experiences', 'https://doi.org/10.1000/abc', cited), undefined);
  assert.equal(match('kelam', 'Near-death experiences', 'https://arxiv.org/abs/2612.00001v2', cited), undefined);
  assert.equal(match('kelam', 'Near-death experiences', 'https://doi.org/10.1000/other', cited), 'yakin-olum');
});
test('workId', () => {
  assert.equal(workId('https://doi.org/10.48550/arXiv.2504.15916'), 'arxiv:2504.15916');
  assert.equal(workId('hep-th/9711200'), 'arxiv:hep-th/9711200');
  assert.equal(workId('https://www.biorxiv.org/content/10.1101/2026.11.01.123v2'), '10.1101/2026.11.01.123');
  assert.equal(workId('https://example.org/page'), '');
  assert.equal(workId(undefined), '');
});
