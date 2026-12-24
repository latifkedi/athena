// Filters the list of topics and searches the full texts (src/views/ListView.astro).
import { find, near, type Prepared } from '../lib/find';
import { hasWords, turkishTerm } from '../lib/norm';
import { fill } from '../lib/text';
import { loadIndex } from './finder';

const lang = document.documentElement.lang;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = el<HTMLFormElement>('filters');
const box = el<HTMLInputElement>('topic-search');
const field = el<HTMLSelectElement>('f-field');
const type = el<HTMLSelectElement>('f-type');
const root = el('topics');
const others = el('others');
const texts = el('texts');
const textCount = el('text-count');
const textHits = el('text-hits');
const more = el<HTMLButtonElement>('more');
const unfilter = el<HTMLButtonElement>('unfilter');
const strings = JSON.parse(root.dataset.strings!) as Record<string, string>;
const base = root.dataset.base!;
const sections = [...root.querySelectorAll<HTMLElement>('section')];
const rows = [...root.querySelectorAll<HTMLElement>('li')];
const rowOf = new Map(rows.map((r) => [r.dataset.id!, r]));
const PER_PAGE = 8;

const fits = (row: HTMLElement) =>
  (!type.value || row.dataset.type === type.value) &&
  (!field.value || row.closest('section')!.dataset.field === field.value);

function links(label: string, entries: Prepared[]) {
  if (!entries.length) return;
  others.append(label);
  for (const e of entries) {
    const a = document.createElement('a');
    a.href = base + e.u;
    a.textContent = e.t;
    others.append(' ', a);
  }
}

let turn = 0;
async function apply() {
  const mine = ++turn;
  const q = box.value.trim();
  let index: Prepared[] = [];
  let failed = false;
  if (q)
    try {
      index = await loadIndex(root.dataset.index!);
    } catch {
      failed = true;
    }
  if (mine !== turn) return;
  const hits = q && !failed ? find(index, q, lang) : [];
  const ids = new Set(hits.map((e) => e.i));
  let shown = 0;
  for (const s of sections) {
    // a field found by its name brings all its topics
    const whole = ids.has(s.dataset.field);
    let here = 0;
    for (const r of s.querySelectorAll<HTMLElement>('li')) {
      r.hidden = !fits(r) || (!!q && !failed && !whole && !ids.has(r.dataset.id));
      if (!r.hidden) here++;
    }
    s.hidden = !here;
    shown += here;
  }
  const chosen = !!(q || field.value || type.value);
  form.classList.toggle('chosen', chosen);
  el('outcome').hidden = !chosen;
  // the page above all fields is a topic too, but stands on no shelf
  const above = field.value || type.value ? [] : hits.filter((e) => e.i && !rowOf.has(e.i) && e.c !== 'f');
  // without the index of names the list is filtered by field and type only, so a number would not answer the search
  el('count').textContent = failed ? strings.noIndex : shown ? fill(strings.count, { n: shown }) : above.length ? '' : strings.none;
  others.replaceChildren();
  if (q) {
    links(strings.above, above);
    links(strings.people, hits.filter((e) => e.c === 'p' || e.c === 'j').slice(0, 6));
    if (!hits.length && !failed) links(strings.near, near(index, q, lang));
  }
  // a topic that is not among the rows shown but exists need not be suggested
  el('propose').hidden = !q || failed || shown > 0 || hits.some((e) => e.i);
  searchTexts(q, mine);
}

interface Hit {
  url: string;
  excerpt: string;
  content: string;
  meta: Record<string, string>;
}
type Pagefind = {
  options(o: object): Promise<void>;
  init(): Promise<void>;
  search(q: string): Promise<{ results: { data(): Promise<Hit> }[] }>;
};
let pagefind: Promise<[Pagefind, string[]]> | undefined;
/** The full-text index and, for Turkish, the words that tell whether a capital I means ı or i. */
function loadPagefind() {
  pagefind ??= Promise.all([
    (import(/* @vite-ignore */ root.dataset.pagefind!) as Promise<Pagefind>).then(async (p) => {
      await p.options({ excerptLength: 24 });
      await p.init();
      return p;
    }),
    root.dataset.words
      ? fetch(root.dataset.words).then(
          async (r) => (r.ok ? (await r.text()).split('\n') : []),
          () => [], // without the words a capital I is read as ı
        )
      : [],
  ]).catch((e) => {
    pagefind = undefined;
    throw e;
  }) as Promise<[Pagefind, string[]]>;
  return pagefind;
}

let timer = 0;
let rest: Hit[] = [];
function searchTexts(q: string, mine: number) {
  clearTimeout(timer);
  texts.hidden = q.length < 2;
  if (texts.hidden) return;
  textCount.textContent = strings.searching;
  unfilter.hidden = more.hidden = true;
  rest = []; // what is left of the search before must not be added to this one
  delete textCount.dataset.total;
  timer = window.setTimeout(async () => {
    try {
      const [p, words] = await loadPagefind();
      const term = lang === 'tr' ? turkishTerm(q, words) : q;
      const { results } = await p.search(term);
      if (mine !== turn) return;
      let hits = (await Promise.all(results.map((r) => r.data()))).filter((h) => hasWords(`${h.meta.title} ${h.content}`, term, lang));
      if (mine !== turn) return;
      const found = hits.length;
      if (field.value || type.value)
        hits = hits.filter((h) => {
          const id = h.url.match(/\/d\/([^/]+)\/$/)?.[1];
          const row = id && rowOf.get(id);
          return row ? fits(row) : !type.value && id === field.value;
        });
      textHits.replaceChildren();
      rest = [...hits]; // showMore takes from it
      showMore();
      unfilter.hidden = !found || hits.length > 0;
      textCount.textContent = fill(hits.length ? strings.hits : found ? strings.hidden : strings.noHits, { q, n: hits.length || found });
      textCount.dataset.total = String(hits.length);
    } catch {
      if (mine !== turn) return;
      textHits.replaceChildren();
      more.hidden = true;
      textCount.textContent = strings.failed;
    }
  }, 200);
}
function showMore() {
  for (const h of rest.splice(0, PER_PAGE)) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'name';
    a.href = h.url;
    a.textContent = h.meta.title;
    const p = document.createElement('p');
    p.className = 'about';
    p.innerHTML = h.excerpt; // escaped by Pagefind, apart from its <mark>
    li.append(a, p);
    textHits.append(li);
  }
  more.hidden = !rest.length;
}
more.addEventListener('click', () => {
  const from = textHits.children.length;
  showMore();
  textHits.children[from]?.querySelector('a')?.focus();
});
unfilter.addEventListener('click', () => {
  field.value = type.value = '';
  changed();
  textCount.focus(); // the button goes away
});

function changed() {
  apply();
  // the address keeps the choice, so a filtered list can be shared
  const p = new URLSearchParams();
  for (const c of [box, field, type]) if (c.value.trim()) p.set(c.name, c.value.trim());
  history.replaceState(null, '', location.pathname + (p.size ? `?${p}` : ''));
}
form.addEventListener('input', changed);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  box.blur(); // puts the keyboard of a phone away
});
form.addEventListener('reset', () => setTimeout(() => (changed(), box.focus())));

const asked = new URLSearchParams(location.search);
box.value = asked.get('q') ?? '';
for (const s of [field, type]) {
  const v = asked.get(s.name) ?? '';
  s.value = [...s.options].some((o) => o.value === v) ? v : '';
}
form.hidden = false;
if (box.value || field.value || type.value) apply();
