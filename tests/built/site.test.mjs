// Checks the files of the built site (npm run build first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const SITE = 'https://latifkedi.github.io';
const BASE = '/athena';
const pages = readdirSync(DIST, { recursive: true })
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.html') && !f.startsWith('pagefind/'));
const html = new Map(pages.map((f) => [f, readFileSync(join(DIST, f), 'utf8')]));
// addresses that moved: each is a page that leads on to the new one
const MOVED = new Map([
  ['ara/index.html', '/liste/'],
  ['en/search/index.html', '/en/list/'],
]);
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&#38;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const ids = new Map();
const idsOf = (f) => {
  if (!ids.has(f)) ids.set(f, new Set([...html.get(f).matchAll(/\sid="([^"]+)"/g)].map((m) => unescape(m[1]))));
  return ids.get(f);
};
const fileOf = (path) => (path === '' || path.endsWith('/') ? `${path}index.html` : path);

test('internal links, images and anchors lead somewhere', () => {
  assert.ok(pages.length > 1000, 'the site is built');
  const broken = new Set();
  let checked = 0;
  for (const [f, text] of html)
    // the code inside <script>…</script> is left out, for addresses are data there; the tag itself stays
    for (const [, raw] of text.replace(/(<script[^>]*>)[\s\S]*?<\/script>/g, '$1').matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      let to = unescape(raw);
      if (to.startsWith(SITE + BASE)) to = to.slice(SITE.length);
      if (to.startsWith('#')) to = `${BASE}/${f.replace(/index\.html$/, '')}${to}`;
      if (/^(?:[a-z]+:|\/\/)/i.test(to)) continue;
      checked++;
      const [, path, hash] = to.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/);
      if (!path.startsWith(`${BASE}/`)) {
        broken.add(`${f} → ${to} (outside ${BASE})`);
        continue;
      }
      const file = fileOf(decodeURIComponent(path.slice(BASE.length + 1)));
      if (!existsSync(join(DIST, file))) broken.add(`${f} → ${to}`);
      else if (hash && html.has(file) && !idsOf(file).has(hash) && !idsOf(file).has(decodeURIComponent(hash)))
        broken.add(`${f} → ${to} (no such anchor)`);
    }
  assert.ok(checked > 10000, `${checked} links`);
  assert.deepEqual([...broken].slice(0, 20), []);
});

test('every page names itself and both language versions, and they agree', () => {
  const alternates = new Map();
  for (const [f, text] of html) {
    if (f === '404.html' || MOVED.has(f)) continue;
    const self = `${SITE}${BASE}/${f.replace(/index\.html$/, '')}`;
    assert.equal(text.match(/rel="canonical" href="([^"]+)"/)?.[1], self, f);
    const alt = Object.fromEntries([...text.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
    assert.deepEqual(Object.keys(alt).sort(), ['en', 'tr', 'x-default'], f);
    assert.equal(alt[f.startsWith('en/') ? 'en' : 'tr'], self, f);
    alternates.set(self, JSON.stringify(alt));
  }
  for (const [self, alt] of alternates) for (const other of Object.values(JSON.parse(alt))) assert.equal(alternates.get(other), alt, `${self} ↔ ${other}`);
  const map = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
  const listed = new Map(
    [...map.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([, url, rest]) => [
      url,
      Object.fromEntries(
        [...rest.matchAll(/<xhtml:link\s([^>]*)>/g)].map(([, a]) => [a.match(/hreflang="([^"]+)"/)?.[1], a.match(/href="([^"]+)"/)?.[1]]),
      ),
    ]),
  );
  assert.deepEqual([...alternates.keys()].filter((u) => !listed.has(u)), [], 'pages missing from the sitemap');
  for (const [url, alt] of listed) assert.deepEqual(alt, JSON.parse(alternates.get(url) ?? '{}'), `sitemap: ${url}`);
});

test('descriptions are short and structured data is valid', () => {
  let articles = 0;
  for (const [f, text] of html) {
    if (MOVED.has(f)) continue;
    const desc = unescape(text.match(/<meta name="description" content="([^"]*)"/)[1]);
    assert.ok(desc.length > 0 && desc.length <= 160, `${f}: ${desc.length}`);
    for (const [, json] of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const d = JSON.parse(json);
      assert.equal(d['@context'], 'https://schema.org');
      if (d['@type'] === 'Article') articles++;
    }
  }
  assert.equal(articles, pages.filter((f) => /^(?:en\/)?d\/[^/]+\/index\.html$/.test(f)).length);
});

test('no page offers an archive of an archived copy', () => {
  const twice = [...html].filter(([, text]) => /web\.archive\.org\/web\/[^/"]+\/https?:\/\/web\.archive\.org/.test(text));
  assert.deepEqual(twice.map(([f]) => f), []);
});

test('pages that moved lead on, with a link for readers without scripts, and stay out of search engines', () => {
  const map = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
  for (const [f, to] of MOVED) {
    const text = html.get(f);
    assert.ok(text, f);
    assert.ok(existsSync(join(DIST, fileOf(to.slice(1)))), to);
    assert.match(text, new RegExp(`http-equiv="refresh" content="0; ?url=${BASE}${to}"`), f);
    assert.ok(text.includes(`<a href="${BASE}${to}">`), f);
    assert.ok(text.includes('location.search'), `${f} keeps what was asked`);
    assert.match(text, /name="robots" content="noindex"/);
    assert.equal(text.match(/rel="canonical" href="([^"]+)"/)?.[1], `${SITE}${BASE}${to}`);
    assert.ok(!map.includes(`${BASE}/${f.replace(/index\.html$/, '')}<`), `${f} in the sitemap`);
  }
});

test('every topic is on the page of its field and in the list, and every address of the former site exists', () => {
  for (const [file, dir] of [['liste/index.html', 'd'], ['en/list/index.html', 'en/d']]) {
    const topics = readdirSync(join(DIST, dir));
    const missing = topics.filter((id) => !html.get(file).includes(`href="${BASE}/${dir}/${id}/"`));
    assert.deepEqual(missing, [], file);
  }
  for (const path of ['', 'liste/', 'zaman/', 'kisiler/', 'yolculuklar/', 'pano/', 'yeni/', 'yontem/', 'ara/'])
    assert.ok(html.has(`${path}index.html`), path);
  for (const path of ['', 'list/', 'timeline/', 'people/', 'journeys/', 'dashboard/', 'latest/', 'method/', 'search/'])
    assert.ok(html.has(`en/${path}index.html`), path);
});

test('no page glues a word to a link', () => {
  const glued = new Set();
  for (const [f, text] of html)
    for (const [found] of text.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').matchAll(/[\p{L}:,;.]<a\s[^>]*>\p{L}+|<\/a>\p{L}+/gu))
      glued.add(`${f}: ${found.replace(/<[^>]*>/g, '|')}`);
  assert.deepEqual([...glued].slice(0, 10), []);
});
