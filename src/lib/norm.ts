// Text matching for the search boxes. No imports, so it runs in the browser, at build time and in tests.

/** Case, accents and the dotless ı do not matter: "Hârezmî", "HAREZMİ" and "harezmi" are the same. */
export function fold(s: string, lang: string): string {
  return s
    .toLocaleLowerCase(lang)
    .normalize('NFD')
    .replace(/[\u0300-\u036F\u02BE\u02BF\u2018\u2019']/g, '')
    .replace(/ı/g, 'i');
}

/**
 * Whether a text really has the words of a search. For a word it does not know Pagefind returns the pages of a shortened
 * form ("zzzz" finds "z"), so the first half of every word has to be there; endings may differ (kitaplar, kitap).
 */
export function hasWords(text: string, search: string, lang: string): boolean {
  const body = fold(text, lang);
  return (fold(search, lang).match(/[\p{L}\p{N}]+/gu) ?? []).every((w) => body.includes(w.slice(0, Math.max(3, Math.ceil(w.length / 2)))));
}

/** Lower case without accents, but with ı and i kept apart: the form in which words are compared below. */
const plain = (w: string): string =>
  w
    .replace(/İ/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '');

/** The words of a text for turkishTerm: sorted, each once. Endings after an apostrophe or a hyphen are left out. */
export function wordList(text: string): string[] {
  const out = new Set<string>();
  // only words with an i or ı matter: the list answers which of the two a capital I stands for
  for (const [w] of text.matchAll(/(?<![\p{L}\p{M}\p{N})"”]['’-]?)\p{L}[\p{L}\p{M}]*/gu)) if (/[ıi]/i.test(plain(w))) out.add(plain(w));
  return [...out].sort();
}

/** How many letters the word shares with the beginning of some word in the list; Infinity when the list has the word itself. */
function known(word: string, words: string[]): number {
  let lo = 0;
  let hi = words.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid] < word) lo = mid + 1;
    else hi = mid;
  }
  if (words[lo] === word) return Infinity;
  let most = 0;
  // in a sorted list the longest shared beginning is next to the place of the word
  for (const near of [words[lo - 1], words[lo]]) {
    let n = 0;
    while (near && n < word.length && near[n] === word[n]) n++;
    most = Math.max(most, n);
  }
  return most;
}

/** What is left of a word without accents, dots and doubled letters. */
const skeleton = (w: string): string => fold(w, 'tr').replace(/(\p{L})\1+/gu, '$1');

/** Every way to read the capital I's of a word, the Turkish one (all ı) first. */
function readings(w: string): string[] {
  const n = w.split('I').length - 1;
  const all = 2 ** n - 1;
  const masks = n > 5 ? [all, 0] : Array.from({ length: all + 1 }, (_, i) => all - i);
  const dotless = (m: number) => m.toString(2).replaceAll('0', '').length;
  return masks
    .sort((a, b) => dotless(b) - dotless(a))
    .map((m) => {
      let i = 0;
      return w.replace(/I/g, () => ((m >> i++) & 1 ? 'ı' : 'i')).replace(/İ/g, 'i').toLowerCase();
    });
}

/**
 * Lower-cases a Turkish search term. A capital I is ı in "IŞIK" but i in "LIGO" or "ARTEMIS I", and only the words of
 * the site can tell which: of all readings the one that is a word there is taken, else the one that shares the
 * longest beginning with a word there. (Searching for every reading would not do: for a word it does not have,
 * Pagefind returns the pages of a shortened form.)
 * A word the site spells with other letters ("isik" for ışık, "gazali" for Gazzâlî) is replaced by the word of the site.
 */
export function turkishTerm(term: string, words: string[]): string {
  return term.replace(/\p{L}+/gu, (w, at: number) => {
    const ending = at > 1 && /['’]/.test(term[at - 1]);
    if (ending || !words.length) return w.toLocaleLowerCase('tr');
    let best = '';
    let most = -1;
    for (const r of readings(w)) {
      const n = known(plain(r), words);
      if (n > most) [best, most] = [r, n];
    }
    const bare = skeleton(w);
    if (most === Infinity || bare.length < 3) return best;
    // the last one has the most ı: a word that begins with I is in the list with an i as well (isık, ısık)
    return words.filter((x) => skeleton(x) === bare).at(-1) ?? best;
  });
}
