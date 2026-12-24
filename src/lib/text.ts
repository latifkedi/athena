// Small text helpers for page heads and scripts. No imports, so they can be tested.

/** Puts values into a sentence: fill('{n} topics', { n: 3 }). A value is taken as it is, even when it has "$&" or "{n}" in it. */
export function fill(sentence: string, values: Record<string, string | number>): string {
  return sentence.replace(/\{(\w+)\}/g, (all, name) => String(values[name] ?? all));
}

/** Shortens a description for search results: whole words, at most `max` characters, a sentence end if one is near. */
export function clipDescription(s: string, max = 160): string {
  const clean = s.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sentence = cut.match(/^.*\p{Ll}\p{Ll}[.!?](?=\s)/u)?.[0];
  if (sentence && sentence.length >= max * 0.6) return sentence;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[\s,;:(–—-]+$/, '') + '…';
}

/** JSON for a <script> element: "</script>" or "<!--" inside a text must not end or change the element. */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

/** The "archive" address of a source: its own snapshot, else a Wayback one; none when the address is already in the Wayback Machine. */
export function archiveHref(url: string | undefined, own?: string, stored?: string): string | undefined {
  if (own) return own;
  if (!url || /^https?:\/\/web\.archive\.org\//.test(url)) return undefined;
  return stored ?? `https://web.archive.org/web/2*/${url}`;
}
