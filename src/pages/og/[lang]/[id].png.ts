// Social preview images (1200×630), drawn at build time: one per node and language, plus one for the site.
import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { allNodes, fields, shelfOf, shelves, topicCount, topLevel, type Lang } from '../../../lib/data';
import { t, typeLabels, formatDate, ui } from '../../../lib/i18n';

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFileSync(require.resolve(`${pkg}/files/${file}`));
const gentium = (file: string) => font('@fontsource/gentium-book-plus', `gentium-book-plus-${file}.woff`);
const atkinson = (file: string) => font('@fontsource/atkinson-hyperlegible-next', `atkinson-hyperlegible-next-${file}.woff`);
// the latin-ext files carry ş, ğ, ı, İ and friends; they are listed as fallbacks
const fonts = [
  { name: 'Gentium', weight: 400 as const, data: gentium('latin-400-normal') },
  { name: 'Gentium Ext', weight: 400 as const, data: gentium('latin-ext-400-normal') },
  { name: 'Atkinson', weight: 400 as const, data: atkinson('latin-400-normal') },
  { name: 'Atkinson Ext', weight: 400 as const, data: atkinson('latin-ext-400-normal') },
];
const READ = 'Gentium, "Gentium Ext"';
const UI = 'Atkinson, "Atkinson Ext"';

// the light palette of src/styles/global.css
const C = { paper: '#f6f6f3', ink: '#1c1d1f', ink2: '#474b50', ink3: '#62676c', onCloth: '#ffffff' };
const CLOTH: Record<string, string> = { doga: '#4e5726', teknik: '#1d4f5a', insan: '#6b4a1f', dusunce: '#6e2436' };
const cloth = (shelf?: string): string => CLOTH[shelf ?? ''] ?? '#4a4d50';

type El = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): El => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
});

/** Normalize non-Latin-Ext glyphs (Greek, transliteration dots, minus) so Satori never drops/garbles glyphs. */
const safeOgText = (s: string) =>
  s
    .replace(/\u039B/g, 'Lambda')
    .replace(/\u2212/g, '-')
    .replace(/[\u02BF\u02BE]/g, "'")
    .replace(/([\u0041-\u024F])\u0323/g, '$1')
    .normalize('NFC')
    .replace(/[\u1E00-\u1EFF]/g, (ch) => ch.normalize('NFD').replace(/[\u0300-\u036F]/g, ''))
    .replace(/[^\u0000-\u024F\u2000-\u206F\u2190-\u21FF]/g, '');

const clip = (s: string, n: number) => {
  const clean = safeOgText(s);
  return clean.length > n ? clean.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : clean;
};

/** The sign of the shelf on the left, the topic on the right. */
function card(o: { title: string; text: string; meta: string; signs: { color: string; name: string }[] }): El {
  const size = o.title.length > 54 ? 58 : o.title.length > 34 ? 68 : 82;
  return h(
    'div',
    { width: 1200, height: 630, display: 'flex', background: C.paper, color: C.ink },
    h(
      'div',
      { width: 320, height: 630, display: 'flex', flexDirection: 'column' },
      ...o.signs.map((s) =>
        h(
          'div',
          {
            boxSizing: 'border-box', // satori counts padding outside the width unless told otherwise
            flexGrow: 1,
            flexBasis: 0,
            width: 320,
            display: 'flex',
            padding: o.signs.length > 1 ? '26px 32px' : '56px 36px',
            background: s.color,
            color: C.onCloth,
            fontFamily: READ,
            fontSize: o.signs.length > 1 ? 32 : 44,
            lineHeight: 1.15,
          },
          safeOgText(s.name),
        ),
      ),
    ),
    h(
      'div',
      { boxSizing: 'border-box', width: 880, height: 630, display: 'flex', flexDirection: 'column', padding: '52px 64px 48px 56px' },
      h('div', { display: 'flex', fontFamily: READ, fontSize: size, lineHeight: 1.08, letterSpacing: -1, textWrap: 'balance' }, safeOgText(o.title)),
      h('div', { display: 'flex', marginTop: 24, fontFamily: UI, fontSize: 28, lineHeight: 1.4, color: C.ink2 }, safeOgText(o.text)),
      h(
        'div',
        { display: 'flex', marginTop: 'auto', alignItems: 'flex-end', justifyContent: 'space-between' },
        h('div', { display: 'flex', fontFamily: READ, fontSize: 44, lineHeight: 1 }, 'Athena'),
        h('div', { display: 'flex', fontFamily: UI, fontSize: 24, color: C.ink3 }, safeOgText(o.meta)),
      ),
    ),
  );
}

async function png(el: El): Promise<Uint8Array> {
  const svg = await satori(el as never, { width: 1200, height: 630, fonts });
  // satori has already turned the text into paths, so there is no need to scan the system fonts
  // (on Windows that scan takes seconds per image)
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 }, font: { loadSystemFonts: false } }).render().asPng();
}

export function getStaticPaths() {
  const langs: Lang[] = ['tr', 'en'];
  return langs.flatMap((lang) => [
    { params: { lang, id: 'athena' } },
    ...allNodes.map((n) => ({ params: { lang, id: n.id } })),
  ]);
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang;
  let el: El;
  if (params.id === 'athena') {
    el = card({
      title:
        lang === 'tr'
          ? `${fields.length} alanda ${topicCount} konu, her iddia kaynağıyla`
          : `${topicCount} topics in ${fields.length} fields, every claim with its source`,
      text:
        lang === 'tr'
          ? 'Destekleyen ve karşı çıkan kanıtlar yan yana durur. Athena hüküm vermez, kararı siz verirsiniz.'
          : 'Supporting and challenging evidence stand side by side. Athena gives no verdict; you decide.',
      meta: 'latifkedi.github.io/athena',
      signs: shelves.map((s) => ({ color: cloth(s.id), name: t(s.title, lang) })),
    });
  } else {
    const n = allNodes.find((x) => x.id === params.id)!;
    const shelf = shelfOf(n.id);
    const title = t(n.title, lang);
    el = card({
      title,
      // a long title takes the room of the text
      text: clip(t(n.summary, lang), title.length > 54 ? 120 : 190),
      meta: [t(typeLabels[n.type], lang), n.date ? formatDate(n.date, lang) : ''].filter(Boolean).join(', '),
      signs: [{ color: cloth(shelf?.id), name: t(n.depth > 1 ? topLevel(n.id)!.title : (shelf?.title ?? n.title), lang) }],
    });
  }
  return new Response(await png(el), { headers: { 'Content-Type': 'image/png' } });
};
