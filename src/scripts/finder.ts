// Instant results under the search boxes (src/components/Finder.astro).
import { find, near, prepare, type Entry, type Prepared } from '../lib/find';
import { fill } from '../lib/text';

const lang = document.documentElement.lang;
let index: Promise<Prepared[]> | undefined;

/** The index of names, fetched once per page; a failed attempt may be repeated. */
export function loadIndex(address: string): Promise<Prepared[]> {
  index ??= fetch(address)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Entry[]>;
    })
    .then((entries) => prepare(entries, lang))
    .catch((e) => {
      index = undefined;
      throw e;
    });
  return index;
}

const SHOWN = 8;

function setUp(form: HTMLFormElement) {
  const box = form.querySelector<HTMLInputElement>('input')!;
  const panel = form.querySelector<HTMLElement>('.results')!;
  const note = form.querySelector<HTMLElement>('[data-note]')!;
  const list = form.querySelector<HTMLElement>('[role=listbox]')!;
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const { index: address = '', base = '' } = form.dataset;
  const strings = JSON.parse(form.dataset.strings!) as Record<'all' | 'none' | 'near' | 'count' | 'failed', string>;
  let active = -1; // -1: the box itself

  const options = () => [...list.children] as HTMLAnchorElement[];
  function select(i: number) {
    const all = options();
    active = i;
    all.forEach((o, n) => o.setAttribute('aria-selected', String(n === active)));
    if (active < 0) return box.removeAttribute('aria-activedescendant');
    box.setAttribute('aria-activedescendant', all[active].id);
    all[active].scrollIntoView({ block: 'nearest' });
  }
  /** One step down or up; past either end the arrow leads back to the box. */
  function step(by: 1 | -1) {
    const n = options().length + 1;
    select(((active + 1 + by + n) % n) - 1);
  }
  function close() {
    panel.hidden = true;
    box.setAttribute('aria-expanded', 'false');
    select(-1);
  }
  function option(href: string, title: string, kind = '') {
    const a = document.createElement('a');
    a.href = href;
    a.id = `${list.id}-${list.children.length}`;
    a.tabIndex = -1;
    a.setAttribute('role', 'option');
    a.setAttribute('aria-selected', 'false');
    for (const [cls, text] of [['t', title], ['k', kind]]) {
      if (!text) continue;
      const s = document.createElement('span');
      s.className = cls;
      s.textContent = text;
      a.append(s, ' ');
    }
    list.append(a);
    return a;
  }
  async function show() {
    const q = box.value.trim();
    if (!q) return close();
    let entries: Prepared[] = [];
    let failed = false;
    try {
      entries = await loadIndex(address);
    } catch {
      failed = true;
    }
    if (box.value.trim() !== q) return; // the reader has typed on
    if (document.activeElement !== box) return; // or has left the box while the index was loading
    const hits = find(entries, q, lang);
    const alike = hits.length || failed ? [] : near(entries, q, lang);
    list.replaceChildren();
    for (const e of hits.length ? hits.slice(0, SHOWN) : alike) option(base + e.u, e.t, e.k);
    option(`${form.action}?q=${encodeURIComponent(q)}`, fill(strings.all, { q })).classList.add('all');
    note.textContent = failed
      ? strings.failed
      : hits.length
        ? ''
        : fill(strings.none, { q }) + (alike.length ? ` ${strings.near}` : '');
    note.hidden = !note.textContent;
    status.textContent = note.textContent || fill(strings.count, { n: hits.length });
    select(-1);
    panel.hidden = false;
    box.setAttribute('aria-expanded', 'true');
  }

  box.addEventListener('focus', () => {
    loadIndex(address).catch(() => {});
    if (box.value.trim() && panel.hidden) show();
  });
  box.addEventListener('input', show);
  box.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const by = e.key === 'ArrowDown' ? 1 : -1;
      if (panel.hidden) show().then(() => panel.hidden || step(by));
      else step(by);
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      options()[active].click();
    } else if (e.key === 'Escape') {
      // first the results close, then the text goes
      if (!panel.hidden) close();
      else if (box.value) box.value = '';
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
  });
  form.addEventListener('submit', (e) => {
    if (box.value.trim()) return;
    e.preventDefault();
    box.focus();
  });
  form.addEventListener('focusout', (e) => {
    if (!form.contains(e.relatedTarget as Node | null)) close();
  });
  panel.addEventListener('mousedown', (e) => e.preventDefault()); // a click must not take the focus from the box
}

document.querySelectorAll<HTMLFormElement>('form[data-finder]').forEach(setUp);

// "/" goes to the search box
document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
  const boxes = document.querySelectorAll<HTMLInputElement>('form[data-finder] input, #topic-search');
  const box = [...boxes].find((b) => b.offsetParent !== null);
  if (!box) return;
  e.preventDefault();
  box.focus();
});
