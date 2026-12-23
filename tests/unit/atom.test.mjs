import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAtom, shortAuthors, untex } from '../../scripts/lib/atom.mjs';

const API = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>arXiv Query</title>
<entry><id>http://arxiv.org/abs/2612.00001v1</id><title>Knots &amp;
  links</title><updated>2026-12-02T00:00:00Z</updated><published>2026-12-01T10:00:00Z</published>
<link href="http://arxiv.org/abs/2612.00001v1" rel="alternate" type="text/html"/>
<author><name>Ada Lovelace</name></author><author><name>Kurt Gödel</name></author></entry></feed>`;

const LISTING = `<feed xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns="http://www.w3.org/2005/Atom">
<title>math updates</title><link href="http://rss.arxiv.org/atom/math" rel="self"/>
<entry><id>oai:arXiv.org:2612.00002v1</id><title>The surreals</title><updated>2026-12-21T05:46:13+00:00</updated>
<link href="https://arxiv.org/abs/2612.00002"/><published>2026-12-21T00:00:00-05:00</published>
<dc:rights>x</dc:rights><dc:creator>Jos\\'e Pelayo, Paul Erd\\H{o}s (E\\"otv\\"os University, Budapest), C. Three, D. Four</dc:creator></entry></feed>`;

test('the arXiv API form: authors in <name>', () => {
  assert.deepEqual(parseAtom(API, 'arXiv', 'math'), [
    {
      title: 'Knots & links',
      authors: 'Ada Lovelace, Kurt Gödel',
      date: '2026-12-01',
      url: 'https://arxiv.org/abs/2612.00001v1',
      source: 'arXiv',
      category: 'math',
    },
  ]);
});

test('the daily listing form: authors in <dc:creator>, with TeX accents and affiliations', () => {
  const [p] = parseAtom(LISTING, 'arXiv', 'math');
  assert.equal(p.authors, 'José Pelayo, Paul Erdős, C. Three et al.');
  assert.equal(p.date, '2026-12-21');
  assert.equal(p.url, 'https://arxiv.org/abs/2612.00002');
});

test('an error that arXiv sends as an entry is a failure, not a paper', () => {
  const error = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>http://arxiv.org/api/errors#max_results_must_be_an_integer</id>
<title>Error</title><summary>max_results must be an integer</summary><author><name>arXiv api core</name></author></entry></feed>`;
  assert.throws(() => parseAtom(error, 'arXiv', 'math'), /max_results must be an integer/);
});

test('the page of the paper is found in any order of links and attributes', () => {
  const entry = (links) => parseAtom(`<feed><entry><id>http://arxiv.org/abs/9</id>${links}</entry></feed>`, 'arXiv', '')[0].url;
  const pdf = '<link title="pdf" href="http://arxiv.org/pdf/1" rel="related" type="application/pdf"/>';
  assert.equal(entry(`${pdf}<link href="http://arxiv.org/abs/1" rel="alternate"/>`), 'https://arxiv.org/abs/1');
  assert.equal(entry(`${pdf}<link rel="alternate" href="http://arxiv.org/abs/1?a=1&amp;b=2"/>`), 'https://arxiv.org/abs/1?a=1&b=2');
  assert.equal(entry(pdf), 'https://arxiv.org/abs/9');
});

test('character references and nested affiliations', () => {
  const e = `<feed><entry><title>Bell&apos;s &#x3B1; &#945; &amp;#39;</title>
<dc:creator>Ann Author (University of California (UCLA), Los Angeles), Bo Two</dc:creator></entry></feed>`;
  const [p] = parseAtom(e, 'arXiv', '');
  assert.equal(p.title, "Bell's α α &#39;");
  assert.equal(p.authors, 'Ann Author, Bo Two');
});

test('an entry without authors gives an empty string, an empty feed gives nothing', () => {
  assert.equal(parseAtom('<feed><entry><title>T</title></entry></feed>', 'arXiv', '')[0].authors, '');
  assert.deepEqual(parseAtom('<feed></feed>', 'arXiv', ''), []);
});

test('shortAuthors and untex', () => {
  assert.equal(shortAuthors([' A  B ', '', 'C']), 'A B, C');
  assert.equal(untex("\\L{}ukasz \\v{S}ime J\\'{\\i}n S\\o ren Men\\dj u\\v{s}i\\'c"), 'Łukasz Šime Jín Søren Menđušić');
  assert.equal(untex('Plain Name'), 'Plain Name');
});
