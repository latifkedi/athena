// Reads the two Atom feeds arXiv offers: the API (authors in <author><name>) and the daily listing
// at rss.arxiv.org (all authors in one <dc:creator>, accents written the TeX way).
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

export const shortAuthors = (list) => {
  const a = list.map(clean).filter(Boolean);
  return a.length > 3 ? `${a.slice(0, 3).join(', ')} et al.` : a.join(', ');
};

export const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(?:x([0-9a-f]+)|(\d+));/gi, (all, hex, dec) => {
      const code = hex ? parseInt(hex, 16) : Number(dec);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    })
    .replace(/&amp;/g, '&');

const ACCENTS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030C', H: '\u030B', c: '\u0327', k: '\u0328', r: '\u030A' };
const LETTERS = { ss: 'ß', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', ae: 'æ', AE: 'Æ', aa: 'å', AA: 'Å', dj: 'đ', DJ: 'Đ', i: 'i', j: 'j' };

/** Jos\'e → José, Erd\H{o}s → Erdős, \L{}ukasz → Łukasz */
export const untex = (s) =>
  s
    .replace(/\\(['`^"~=.])\s*\{?\\?([A-Za-z])\}?/g, (_, a, ch) => ch + ACCENTS[a])
    .replace(/\\([uvHckr])(?:\s*\{\\?([A-Za-z])\}|\s+([A-Za-z]))/g, (_, a, x, y) => (x ?? y) + ACCENTS[a])
    .replace(/\\(ss|ae|AE|aa|AA|dj|DJ|[oOlLij])(?![A-Za-z])(?:\{\}|\s)?/g, (_, l) => LETTERS[l])
    .replace(/[{}]/g, '')
    .normalize('NFC');

/** "A. Author, B. Author (Some University, City)" → names only */
const splitCreators = (s) => {
  let names = untex(s);
  // from the inside out: "(University of California (UCLA), Los Angeles)"
  for (let before = ''; before !== names; ) {
    before = names;
    names = names.replace(/\([^()]*\)/g, '');
  }
  return names.split(/,|\s+and\s+/);
};

/** The address of the abstract page; the attributes of <link> come in any order. */
function pageOf(entry) {
  const links = [...entry.matchAll(/<link\s([^>]*)>/g)].map((m) => ({
    rel: m[1].match(/rel="([^"]*)"/)?.[1] ?? 'alternate', // the default in Atom
    href: decode(m[1].match(/href="([^"]*)"/)?.[1] ?? ''),
  }));
  return links.find((l) => l.rel === 'alternate' && l.href)?.href;
}

/** Throws when arXiv reports a failure: it does so with HTTP 200 and an entry named "Error". */
export function parseAtom(xml, source, category) {
  const entries = xml.split(/<entry[\s>]/).slice(1);
  return entries.map((e) => {
    const pick = (re) => decode(clean((e.match(re) || [])[1]));
    if (/arxiv\.org\/api\/errors/.test(pick(/<id>([\s\S]*?)<\/id>/)))
      throw new Error(`arXiv: ${pick(/<summary[^>]*>([\s\S]*?)<\/summary>/) || 'error'}`);
    let authors = [...e.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => decode(m[1]));
    if (!authors.length)
      authors = [...e.matchAll(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/g)].flatMap((m) => splitCreators(decode(m[1])));
    const link = pageOf(e) || pick(/<id>([\s\S]*?)<\/id>/);
    return {
      title: pick(/<title[^>]*>([\s\S]*?)<\/title>/),
      authors: shortAuthors(authors),
      date: (pick(/<published>([\s\S]*?)<\/published>/) || pick(/<updated>([\s\S]*?)<\/updated>/)).slice(0, 10),
      url: link.replace(/^http:/, 'https:'),
      source,
      category,
    };
  });
}
