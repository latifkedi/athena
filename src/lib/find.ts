// Finds topics, people and journeys by name while the reader types. The page loads one small index
// (src/pages/dizin/[lang].json.ts); this file ranks it. No DOM here, so the tests can run it.
import { fold } from './norm.ts';

export interface Entry {
  /** address without the site base */
  u: string;
  /** title */
  t: string;
  /** what it is: "Fizik", "Kişi" … */
  k: string;
  /** other words that should find it: people, the title in the other language, keywords */
  w?: string;
  /** node id, only for topics and fields */
  i?: string;
  /** 'f' field, 'p' person, 'j' journey; topics have none */
  c?: 'f' | 'p' | 'j';
}

export interface Prepared extends Entry {
  title: string;
  all: string;
}

/**
 * Forgiving form of a text: case, accents, punctuation and doubled letters do not matter, so "Gazali", "GAZZALİ"
 * and "Gazzâlî" are the same.
 */
export function loose(s: string, lang: string): string {
  return fold(s, lang)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/(\p{L})\1+/gu, '$1')
    .trim();
}

export const prepare = (entries: Entry[], lang: string): Prepared[] =>
  entries.map((e) => {
    const title = loose(e.t, lang);
    return { ...e, title, all: `${title} ${loose(e.w ?? '', lang)}`.trim() };
  });

const starts = (text: string, word: string): boolean => text.startsWith(word) || text.includes(` ${word}`);

/** 0 when the entry does not match; q is already in its loose form. */
export function score(e: Prepared, q: string): number {
  if (!q) return 0;
  const words = q.split(' ');
  let s = 0;
  if (e.title === q) s = 100;
  else if (e.title.startsWith(q)) s = 80;
  else if (starts(e.title, q)) s = 65;
  else if (words.every((w) => starts(e.title, w))) s = 50;
  else if (words.every((w) => starts(e.all, w))) s = 30;
  else if (words.every((w) => w.length > 2 && e.title.includes(w))) s = 12;
  if (!s) return 0;
  if (e.c === 'f') s += 8;
  if (e.c === 'p') s += 4;
  return s - Math.min(e.title.length, 90) / 100; // of two equal matches the shorter title is the closer one
}

export function find(entries: Prepared[], query: string, lang: string): Prepared[] {
  const q = loose(query, lang);
  return entries
    .map((e) => ({ e, s: score(e, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e);
}

/** Number of single-letter changes between two words, given up at `max` + 1. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** For a search without results: entries with a word spelled almost the same. */
export function near(entries: Prepared[], query: string, lang: string, count = 3): Prepared[] {
  const q = loose(query, lang);
  if (q.length < 4) return [];
  const max = q.length < 8 ? 1 : 2;
  const best = (e: Prepared) =>
    Math.min(...[e.title, ...e.all.split(' ')].flatMap((w) => [distance(q, w, max), distance(q, w.slice(0, q.length), max)]));
  return entries
    .map((e) => ({ e, d: best(e) }))
    .filter((x) => x.d <= max)
    .sort((a, b) => a.d - b.d || a.e.title.length - b.e.title.length)
    .slice(0, count)
    .map((x) => x.e);
}
