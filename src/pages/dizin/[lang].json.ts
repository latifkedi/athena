// The index of names behind the search boxes; see src/lib/find.ts. The full text is searched with Pagefind.
import type { APIRoute } from 'astro';
import { allNodes, topLevel, type Lang } from '../../lib/data';
import { allPeople } from '../../lib/people';
import { journeys } from '../../lib/journeys';
import { journeyPath, nodePath, otherLang, personPath, t, ui } from '../../lib/i18n';
import type { Entry } from '../../lib/find';

export const getStaticPaths = () => [{ params: { lang: 'tr' } }, { params: { lang: 'en' } }];

export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Lang;
  const other = otherLang(lang);
  const singular = {
    field: { tr: 'Alan', en: 'Field' },
    person: { tr: 'Kişi', en: 'Person' },
    journey: { tr: 'Yolculuk', en: 'Journey' },
  };
  const entries: Entry[] = [
    ...allNodes.map((n) => ({
      u: nodePath(n.id, lang),
      t: t(n.title, lang),
      k: n.depth > 1 ? t(topLevel(n.id)?.title, lang) : n.depth === 1 ? t(singular.field, lang) : t(ui.topics, lang),
      w: [t(n.title, other), ...n.people].join(' '),
      i: n.id,
      ...(n.depth === 1 && { c: 'f' as const }),
    })),
    ...allPeople.map((p) => ({ u: personPath(p.slug, lang), t: t(p.name, lang), k: t(singular.person, lang), w: t(p.name, other), c: 'p' as const })),
    ...journeys.map((j) => ({ u: journeyPath(j.id, lang), t: t(j.title, lang), k: t(singular.journey, lang), c: 'j' as const })),
  ];
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
};
