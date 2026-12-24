// Addresses of the pages in both languages, without the site base. Plain JavaScript because
// astro.config.mjs needs them for the sitemap; pages use them through i18n.ts.

export const routes = /** @type {const} */ ({
  home: { tr: '/', en: '/en/' },
  list: { tr: '/liste/', en: '/en/list/' },
  timeline: { tr: '/zaman/', en: '/en/timeline/' },
  dashboard: { tr: '/pano/', en: '/en/dashboard/' },
  latest: { tr: '/yeni/', en: '/en/latest/' },
  method: { tr: '/yontem/', en: '/en/method/' },
  journeys: { tr: '/yolculuklar/', en: '/en/journeys/' },
  people: { tr: '/kisiler/', en: '/en/people/' },
});

/** Former pages that only lead on to another one: kept out of the site map. */
export const moved = ['/ara/', '/en/search/'];

/** Pages made from an id: the part before the id. */
export const prefixes = /** @type {const} */ ({
  node: { tr: '/d/', en: '/en/d/' },
  journey: { tr: '/yolculuk/', en: '/en/journey/' },
  person: { tr: '/kisi/', en: '/en/person/' },
  compare: { tr: '/karsilastir/', en: '/en/compare/' },
});

/**
 * Both addresses of a page, given either of them; undefined for a page that exists once (404).
 * @param {string} path
 * @returns {{ tr: string, en: string } | undefined}
 */
export function pair(path) {
  for (const r of Object.values(routes)) if (path === r.tr || path === r.en) return { ...r };
  for (const p of Object.values(prefixes))
    for (const from of [p.en, p.tr])
      if (path.startsWith(from)) {
        const rest = path.slice(from.length);
        return { tr: p.tr + rest, en: p.en + rest };
      }
  return undefined;
}

/** The version offered to readers of any other language. */
export const DEFAULT_LANG = 'en';
