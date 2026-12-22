// Text matching for the search boxes. No imports, so it runs in the browser, at build time and in tests.

/** Case, accents and the dotless ı do not matter: "Hârezmî", "HAREZMİ" and "harezmi" are the same. */
export function fold(s: string, lang: string): string {
  return s
    .toLocaleLowerCase(lang)
    .normalize('NFD')
    .replace(/[\u0300-\u036F\u02BE\u02BF\u2018\u2019']/g, '')
    .replace(/ı/g, 'i');
}

/** The beginning of a lower-cased word, at least up to its first ı. */
const start = (low: string): string => low.slice(0, Math.max(5, low.indexOf('ı') + 1));

/** The beginnings of all words with an ı in the given text; see turkishTerm. */
export function dotlessPrefixes(text: string): string[] {
  const out = new Set<string>();
  for (const [w] of text.matchAll(/\p{L}+/gu)) {
    // only a written ı counts: "LIGO" says nothing about its own I
    if (w.includes('ı')) out.add(start(w.toLocaleLowerCase('tr')));
  }
  return [...out].sort();
}

/**
 * Lower-cases a Turkish search term. A capital I is ı in "IŞIK" but i in "LIGO" or "EINSTEIN", and only the
 * words of the site can tell which: the ı form is used when some word on the site begins that way.
 */
export function turkishTerm(term: string, prefixes: string[]): string {
  return term.replace(/\p{L}+/gu, (w) => {
    const tr = w.toLocaleLowerCase('tr');
    if (!w.includes('I') || /[şğ]/.test(tr)) return tr;
    return prefixes.some((p) => p.startsWith(start(tr))) ? tr : w.replace(/İ/g, 'i').toLowerCase();
  });
}
