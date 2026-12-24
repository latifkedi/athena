// Rules about the sources of a node, shared by check-content.mjs and verify-sources.mjs.

/** The first year written in a source: 1965, "1905–1906" → 1905, "MÖ 350" and "c. 350 BCE" → -350. */
export function yearOf(value) {
  if (typeof value === 'number') return value;
  // "2. baskı, 1995" is 1995; a shorter number counts only when there is no other ("MÖ 44")
  const m = String(value ?? '').match(/\d{3,4}/) ?? String(value ?? '').match(/\d{1,2}/);
  if (!m) return undefined;
  return /MÖ|BCE|\bBC\b/i.test(String(value)) ? -Number(m[0]) : Number(m[0]);
}

/** ISBNs became common around 1970 and DOIs cover most later articles, so newer works should carry an identifier. */
export const ID_SINCE = 1970;
const NEEDS_ID = ['book', 'article', 'report', 'preprint'];
export const hasIdentifier = (s) => Boolean(s.doi || s.arxiv || s.isbn || s.url);

/** 'recent' (should have an identifier), 'old' (often has none) or null (has one, or the type needs none). */
export function missingIdentifier(s) {
  if (!NEEDS_ID.includes(s.type) || hasIdentifier(s)) return null;
  const y = yearOf(s.year);
  return y !== undefined && y < ID_SINCE ? 'old' : 'recent';
}

/**
 * What is wrong with the way the identifiers of a source are written; such a link would lead nowhere. An unquoted
 * arXiv id is a number to YAML, which drops a zero at its end (2612.10000 → 2612.1).
 */
export function malformedIdentifiers(s) {
  const out = [];
  if (s.doi !== undefined && !/^10\.\d{4,9}\/\S+$/.test(s.doi)) out.push(`doi "${s.doi}" must be bare (10.xxxx/...)`);
  if (s.arxiv !== undefined && !/^(\d{4}\.\d{4,5}|[a-z-]+(\.[A-Z]{2})?\/\d{7})(v\d+)?$/.test(s.arxiv))
    out.push(`arxiv "${s.arxiv}" must be an id in quotes ("2612.01230")`);
  if (s.url !== undefined && !(/^https?:\/\/\S+$/.test(s.url) && URL.canParse(s.url))) out.push(`url "${s.url}" is not a web address`);
  return out;
}

/** Whether the check digit of an ISBN fits; a mistyped digit or a zero lost at the beginning is found this way. */
export function isIsbn(value) {
  const d = String(value).replace(/[-\s]/g, '').toUpperCase();
  const sum = (weight) => [...d].reduce((n, c, i) => n + (c === 'X' ? 10 : Number(c)) * weight(i), 0);
  if (/^\d{13}$/.test(d)) return sum((i) => (i % 2 ? 3 : 1)) % 10 === 0;
  return /^\d{9}[\dX]$/.test(d) && sum((i) => 10 - i) % 11 === 0;
}

/** The year the registry should give for the DOI: `doi_year` when the DOI leads to a reprint, else `year`. */
export const expectedYear = (s) => yearOf(s.doi_year ?? s.year);

/**
 * What the answer of the doi.org handle service says about a DOI. Only a clear answer counts: 404 (or a
 * 200 without the handle) is "not registered"; a refusal such as 403 or 429, or no answer, means it could not be checked.
 */
function handleResult({ status, body, error }) {
  if (status === 200) return body?.responseCode === 1 ? { found: true, title: null } : { found: false };
  if (status === 404) return { found: false };
  return { error: error ?? `HTTP ${status}` };
}

/** Looks a DOI up at Crossref and, for other registries, at doi.org. `get(url)` returns { status, body?, error? }. */
export async function checkDoi(doi, get) {
  const r = await get(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  if (r.status === 200) {
    const m = r.body.message ?? {};
    const year = m.issued?.['date-parts']?.[0]?.[0] ?? m.published?.['date-parts']?.[0]?.[0];
    const title = String(m.title?.[0] ?? '').replace(/\s+/g, ' ').trim(); // a line break would end the row of the report
    return { found: true, title, year, container: m['container-title']?.[0] ?? '' };
  }
  // not a Crossref DOI (DataCite, mEDRA …): check that it resolves at all
  if (r.status === 404) return handleResult(await get(`https://doi.org/api/handles/${encodeURI(doi)}`));
  return { error: r.error ?? `HTTP ${r.status}` };
}

/** Mentions such as "Taylor (2025)" or "Welbanks et al. (2025)" whose name appears in none of the sources. */
export function uncitedMentions(text, sources) {
  const fold = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().replace(/ı/g, 'i');
  const known = fold(Object.values(sources).map((s) => `${s?.authors ?? ''} ${s?.title ?? ''} ${s?.in ?? ''}`).join(' '));
  const re = /(\p{Lu}[\p{L}-]{2,})(?:,? (?:et al\.|vd\.|ve arkadaşları|and colleagues|(?:ve|and|&) \p{Lu}[\p{L}-]+))? \(((?:19|20)\d\d)\)/gu;
  return [...String(text ?? '').matchAll(re)]
    .filter((m) => Number(m[2]) >= ID_SINCE && !known.includes(fold(m[1])))
    .map((m) => m[0]);
}
