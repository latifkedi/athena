import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yearOf, malformedIdentifiers, isIsbn, missingIdentifier, expectedYear, uncitedMentions, checkDoi } from '../../scripts/lib/sources.mjs';

test('yearOf reads numbers, ranges and years before the common era', () => {
  assert.equal(yearOf(1965), 1965);
  assert.equal(yearOf('1905–1906'), 1905);
  assert.equal(yearOf('MÖ 350'), -350);
  assert.equal(yearOf('c. 350 BCE'), -350);
  assert.equal(yearOf('2. baskı, 1995'), 1995);
  assert.equal(yearOf('MÖ 44'), -44);
  assert.equal(yearOf(undefined), undefined);
  assert.equal(yearOf('t.y.'), undefined);
});

test('works from 1970 on need an identifier, older ones are only counted', () => {
  assert.equal(missingIdentifier({ type: 'book', year: 1970, in: 'A Press' }), 'recent');
  assert.equal(missingIdentifier({ type: 'book', year: 1969, in: 'A Press' }), 'old');
  assert.equal(missingIdentifier({ type: 'book', in: 'A Press' }), 'recent');
  for (const id of [{ doi: '10.1/x' }, { arxiv: '2504.1' }, { isbn: '978' }, { url: 'https://x' }])
    assert.equal(missingIdentifier({ type: 'article', year: 2020, ...id }), null);
  assert.equal(missingIdentifier({ type: 'manuscript', year: 1500 }), null);
});

test('an identifier that would make a dead link is named', () => {
  const wrong = (s) => malformedIdentifiers(s).length;
  for (const s of [{}, { doi: '10.1002/(SICI)1097-0258' }, { arxiv: '2612.01230' }, { arxiv: 'math.AG/0601001v2' }, { url: 'https://x.org/a' }])
    assert.equal(wrong(s), 0, JSON.stringify(s));
  // 2612.1 is what YAML makes of an unquoted 2612.10000
  for (const s of [{ doi: 'https://doi.org/10.1/x' }, { doi: 'doi:10.1000/x' }, { arxiv: 2612.1 }, { arxiv: 'arXiv:2612.01230' }, { url: 'x.org/a' }, { url: 'https://x.org/a b' }])
    assert.equal(wrong(s), 1, JSON.stringify(s));
});

test('isIsbn checks the last digit', () => {
  assert.ok(isIsbn('978-0-306-40615-7'));
  assert.ok(isIsbn('0-306-40615-2'));
  assert.ok(isIsbn('080442957X'));
  assert.ok(isIsbn(9780306406157));
  assert.ok(!isIsbn('978-0-306-40615-8'));
  assert.ok(!isIsbn(306406152)); // unquoted: YAML has dropped the 0 at the beginning
});

test('doi_year replaces year only for the registry check', () => {
  assert.equal(expectedYear({ year: 1942, doi_year: 2011 }), 2011);
  assert.equal(expectedYear({ year: 1942 }), 1942);
});

test('uncitedMentions finds recent works named in the text but missing from the sources', () => {
  const sources = { a: { authors: 'Madhusudhan, N.', title: 'DMS on K2-18 b' }, b: { authors: 'Müller, K.', title: '' } };
  assert.deepEqual(uncitedMentions('Taylor (2025) and Welbanks et al. (2025) disagree with Madhusudhan (2025).', sources), [
    'Taylor (2025)',
    'Welbanks et al. (2025)',
  ]);
  assert.deepEqual(uncitedMentions('Muller (1999) ve Darwin (1859) anılır; Artemis I (2022) uçtu.', sources), []);
  assert.deepEqual(uncitedMentions('Yıldız (2024) gösterdi.', { a: { authors: 'Yildiz, M.' } }), []);
  assert.deepEqual(uncitedMentions(undefined, {}), []);
});

test('a refused or missing answer from doi.org is not the same as an unregistered DOI', async () => {
  // Crossref does not know the DOI, then doi.org answers as given
  const ask = (handle) => checkDoi('10.25646/x', async (url) => (url.includes('crossref') ? { status: 404 } : handle));
  assert.deepEqual(await ask({ status: 200, body: { responseCode: 1 } }), { found: true, title: null });
  assert.deepEqual(await ask({ status: 200, body: { responseCode: 200 } }), { found: false });
  assert.deepEqual(await ask({ status: 404 }), { found: false });
  assert.deepEqual(await ask({ status: 403 }), { error: 'HTTP 403' });
  assert.deepEqual(await ask({ status: 0, error: 'HTTP 429' }), { error: 'HTTP 429' });
});

test('checkDoi reads the Crossref record and does not guess when Crossref refuses', async () => {
  const message = { title: ['A\n      title'], issued: { 'date-parts': [[1971]] } };
  const found = await checkDoi('10.1/x', async () => ({ status: 200, body: { message } }));
  assert.deepEqual(found, { found: true, title: 'A title', year: 1971, container: '' });
  assert.deepEqual(await checkDoi('10.1/x', async () => ({ status: 403 })), { error: 'HTTP 403' });
});
