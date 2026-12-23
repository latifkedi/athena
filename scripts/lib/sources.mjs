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

/** The year the registry should give for the DOI: `doi_year` when the DOI leads to a reprint, else `year`. */
export const expectedYear = (s) => yearOf(s.doi_year ?? s.year);

/**
 * What the answer of the doi.org handle service says about a DOI. Only a clear answer counts: 404 (or a
 * 200 without the handle) is "not registered"; a refusal such as 403 or 429, or no answer, means it could not be checked.
 */
export function handleResult({ status, body, error }) {
  if (status === 200) return body?.responseCode === 1 ? { found: true, title: null } : { found: false };
  if (status === 404) return { found: false };
  return { error: error ?? `HTTP ${status}` };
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
