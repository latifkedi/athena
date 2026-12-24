#!/usr/bin/env node
// Runs after Pagefind and writes the words of the Turkish pages it has indexed to dist/pagefind/words.tr.txt.
// The search page reads the file to tell whether a capital I in a search means ı or i; see src/lib/norm.ts.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordList } from '../src/lib/norm.ts';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const texts = [];
for (const f of readdirSync(DIST, { recursive: true })) {
  const path = f.replaceAll('\\', '/');
  if (!path.endsWith('.html') || /^(en|pagefind)\//.test(path)) continue;
  const html = readFileSync(join(DIST, f), 'utf8');
  const main = html.match(/<(main|article)[^>]*data-pagefind-body[^>]*>([\s\S]*)<\/\1>/)?.[2];
  if (!main) continue;
  texts.push(
    main
      .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&(#39|#x27|apos|rsquo);/g, "'")
      .replace(/&#?\w+;/g, ' '),
  );
}
const words = wordList(texts.join('\n'));
if (!words.length) throw new Error('no Turkish pages found in dist/');
writeFileSync(join(DIST, 'pagefind/words.tr.txt'), words.join('\n'));
console.log(`${words.length} words of ${texts.length} Turkish pages written for the search`);
