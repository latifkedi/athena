import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { pair, moved, DEFAULT_LANG } from './src/lib/paths.mjs';

// GitHub Pages: https://latifkedi.github.io/athena/
const site = 'https://latifkedi.github.io';
const base = '/athena';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (page) => !moved.some((path) => page === site + base + path),
      // the Turkish and English address of a page often differ (/kisi/ and /en/person/), so pair them here
      serialize(item) {
        const pages = pair(item.url.slice((site + base).length));
        if (pages) {
          const at = (lang) => ({ lang, url: site + base + pages[lang] });
          item.links = [at('tr'), at('en'), { ...at(DEFAULT_LANG), lang: 'x-default' }];
        }
        return item;
      },
    }),
  ],
});
