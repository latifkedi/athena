// Matches new papers with existing nodes by the words of their titles. Kept apart from review-queue.mjs
// so it can be tested.
const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/ı/g, 'i');
const STOP = new Set(
  (
    'the and for with from into over under about between among through during without within their there these those ' +
    'this that what which when where while were have been being than then also only more most such very using based ' +
    'study studies analysis new novel approach approaches effect effects case evidence review role model models data ' +
    'results result high low large small first second two three toward towards across after before via its our can ' +
    've ile bir bu için olan olarak gibi daha çok üzerine üzerinde ilk yeni açık soru görüşler kuramı kuram'
  )
    .split(/\s+/)
    .map(norm), // compared with words that have lost their accents: "için" is "icin" there
);
// "-ing" and "-ed" are endings only when a word is left without them ("Turing" stays whole)
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '').replace(/(\w{4,})(ing|ed)$/, '$1');
export const tokens = (s) =>
  norm(s)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOP.has(w))
    .map(stem);

/** "10.1000/ABC" or "arxiv:2612.00001" for a DOI or arXiv id, bare or inside a link; '' for anything else. */
export function workId(s) {
  const t = String(s ?? '').trim().toLowerCase();
  const doi = t.match(/(?:^|doi\.org\/|doi:\s*|\/content\/)(10\.\d{4,9}\/[^\s?#]+)/);
  if (doi) {
    const id = doi[1].replace(/^(10\.(?:1101|64898)\/.+?)v\d+$/, '$1'); // bioRxiv and medRxiv links carry a version
    const viaDoi = id.match(/^10\.48550\/arxiv\.(.+)$/);
    return viaDoi ? `arxiv:${viaDoi[1]}` : id;
  }
  const arxiv = t.match(/^(?:https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/|arxiv:)?(\d{4}\.\d{4,5}|[a-z-]+(?:\.[a-z]{2})?\/\d{7})(?:v\d+)?(?:\.pdf)?$/);
  return arxiv ? `arxiv:${arxiv[1]}` : '';
}

/** Ids of every work already cited in these source lists. */
export function citedWorks(sourceLists) {
  const out = new Set();
  for (const sources of sourceLists)
    for (const s of Object.values(sources ?? {}))
      for (const id of [workId(s?.doi), workId(s?.arxiv), workId(s?.url)]) if (id) out.add(id);
  return out;
}

// "Gazzâlî / al-Ghazālī (d. 1111)" → the last word of each form
const surnames = (p) =>
  p
    .split(' / ')
    .flatMap((form) => tokens(form.replace(/\(.*?\)/g, '').trim().split(/\s+/).pop()));

/**
 * Papers per node: Map(node id → papers with the words they share). A paper goes to the best node of its own
 * branch. Two shared words are needed, at least one of them rare among the nodes; a single word is enough only
 * when it is the name of a person on the node or one of the node's `keywords`. Works already cited are left out.
 */
export function matchPapers(nodes, branches, cited = new Set()) {
  const children = new Map();
  for (const n of nodes.values()) if (n.parent) children.set(n.parent, [...(children.get(n.parent) ?? []), n.id]);
  const descendants = (id) => (children.get(id) ?? []).flatMap((c) => [c, ...descendants(c)]);

  // how distinctive a word is among node titles: rare words make a match meaningful
  const words = new Map();
  const names = new Map();
  const df = new Map();
  for (const n of nodes.values()) {
    const own = new Set([...(n.people ?? []).flatMap(surnames), ...(n.keywords ?? []).flatMap(tokens)]);
    const all = new Set([...tokens(n.title?.en), ...tokens(n.title?.tr), ...own]);
    names.set(n.id, own);
    words.set(n.id, all);
    for (const w of all) df.set(w, (df.get(w) ?? 0) + 1);
  }

  const matches = new Map();
  for (const [branch, papers] of Object.entries(branches ?? {})) {
    const pool = [branch, ...descendants(branch)].filter(
      (id) => nodes.has(id) && (nodes.get(id).type !== 'field' || id !== branch),
    );
    for (const p of papers) {
      if (cited.has(workId(p.url))) continue;
      const pw = new Set(tokens(p.title));
      let best = null;
      for (const id of pool) {
        const shared = [...words.get(id)].filter((w) => pw.has(w));
        const strong = shared.filter((w) => df.get(w) <= 3 && w.length >= 5);
        const named = shared.filter((w) => names.get(id).has(w));
        if (!(named.length || (strong.length && shared.length >= 2))) continue;
        const score = (strong.length + named.length) * 2 + shared.length;
        if (!best || score > best.score) best = { id, score, shared };
      }
      if (best) matches.set(best.id, [...(matches.get(best.id) ?? []), { ...p, shared: best.shared }]);
    }
  }
  return matches;
}
