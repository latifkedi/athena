#!/usr/bin/env node
// Matches the month's new papers (content/feed/latest.json) with the existing nodes of their branch
// and writes review.md: a list for editors of papers that may add evidence, a position or an update
// to a node. The monthly workflow opens it as a GitHub issue. Nothing is changed automatically.
//
//   node scripts/review-queue.mjs
// Papers already cited are left out. Nodes can list extra match words in an optional `keywords:` field;
// one of those (or a person's surname) is enough for a match, otherwise two words are needed.
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';
import { citedWorks, matchPapers } from './lib/review.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITE = 'https://latifkedi.github.io/athena';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith('.yaml')) out.push(p);
  }
  return out;
}

const nodes = new Map();
for (const f of walk(join(ROOT, 'content/nodes'))) {
  const n = yaml.load(readFileSync(f, 'utf8'));
  if (n?.id) nodes.set(n.id, n);
}
const yamlSources = (file, pick) => {
  const p = join(ROOT, file);
  return existsSync(p) ? pick(yaml.load(readFileSync(p, 'utf8')) ?? {}) : {};
};
const cited = citedWorks([
  ...[...nodes.values()].map((n) => n.sources),
  yamlSources('content/shared-sources.yaml', (d) => d),
  yamlSources('content/dashboard.yaml', (d) => d.sources),
]);

const feed = JSON.parse(readFileSync(join(ROOT, 'content/feed/latest.json'), 'utf8'));
const matches = matchPapers(nodes, feed.branches, cited);

const month = (feed.generated ?? new Date().toISOString()).slice(0, 7);
if (!matches.size) {
  writeFileSync(join(ROOT, 'review.md'), '');
  console.log('No papers matched existing nodes this month');
} else {
  const lines = [
    `# Aylık inceleme listesi / Monthly review list (${month})`,
    '',
    'Bu ayki yeni makalelerden bazıları mevcut düğümlerle ilgili görünüyor. Her biri için şunlara bakın: yeni bir kanıt',
    '(destekleyen ya da karşı çıkan), yeni bir görüş ya da güncellenmesi gereken bir bilgi var mı? Eşleştirme kelime',
    'benzerliğine dayanır; yanlış eşleşmeler olabilir. Hiçbir şey otomatik olarak değiştirilmez.',
    '',
    'Some of this month\'s new papers look related to existing nodes. For each, check whether it adds evidence (supporting',
    'or challenging), a new position, or an update. Matching is by shared words, so some matches will be wrong.',
    '',
  ];
  const sorted = [...matches.entries()].sort((a, b) => b[1].length - a[1].length);
  for (const [id, papers] of sorted) {
    const n = nodes.get(id);
    lines.push(`## [${n.title.tr}](${SITE}/d/${id}/) · \`content/nodes/…/${id}.yaml\``, '');
    for (const p of papers)
      lines.push(
        `- [ ] [${p.title}](${p.url}) — ${[p.authors, p.date, p.source, p.kind === 'journal' ? 'hakemli' : 'ön baskı'].filter(Boolean).join(' · ')} _(ortak: ${p.shared.join(', ')})_`,
      );
    lines.push('');
  }
  lines.push('---', '_Bu liste aylık iş akışı tarafından oluşturuldu (scripts/review-queue.mjs)._');
  writeFileSync(join(ROOT, 'review.md'), lines.join('\n') + '\n');
  console.log(`${[...matches.values()].flat().length} papers matched ${matches.size} nodes; wrote review.md`);
}
