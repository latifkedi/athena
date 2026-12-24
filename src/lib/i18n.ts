import type { Lang, L10n, NodeDate } from './data';
import { routes, prefixes } from './paths.mjs';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix an internal path with the site base (/athena). */
export function url(path: string): string {
  return BASE + (path.startsWith('/') ? path : '/' + path);
}

export const REPO = 'https://github.com/latifkedi/athena';

export { routes };

export type RouteKey = keyof typeof routes;

export const nodePath = (id: string, lang: Lang): string => `${prefixes.node[lang]}${id}/`;
export const journeyPath = (id: string, lang: Lang): string => `${prefixes.journey[lang]}${id}/`;
export const personPath = (slug: string, lang: Lang): string => `${prefixes.person[lang]}${slug}/`;
export const comparePath = (id: string, lang: Lang): string => `${prefixes.compare[lang]}${id}/`;

export function t(v: L10n | undefined, lang: Lang): string {
  if (!v) return '';
  return v[lang] || v.tr || v.en || '';
}

export const ui = {
  nav: {
    home: { tr: 'Ana sayfa', en: 'Home' },
    list: { tr: 'Konular', en: 'Topics' },
    timeline: { tr: 'Zaman', en: 'Timeline' },
    journeys: { tr: 'Yolculuklar', en: 'Journeys' },
    people: { tr: 'Kişiler', en: 'People' },
    dashboard: { tr: 'İnsanlık nerede?', en: 'Where are we?' },
    latest: { tr: 'Yeni makaleler', en: 'New papers' },
    method: { tr: 'Yöntem', en: 'Method' },
  },
  principle: {
    tr: 'Athena karar vermez: iddiaları, destekleyen ve karşı çıkan kanıtları kaynaklarıyla sunar. Bilimde hiçbir teori mutlak değildir; her bilgi yeni kanıtlarla değişebilir.',
    en: 'Athena does not deliver verdicts: it presents claims together with supporting and challenging evidence, with sources. No theory in science is absolute; all knowledge may change with new evidence.',
  },
  suggest: { tr: 'Düzeltme öner', en: 'Suggest a correction' },
  nodeNote: {
    tr: 'Bu sayfa bir hüküm vermez; iddiaları ve kanıtları kaynaklarıyla sunar. Bilimde hiçbir teori mutlak değildir.',
    en: 'This page delivers no verdict; it presents claims and evidence with their sources. No theory in science is absolute.',
  },
  theme: { tr: 'Tema', en: 'Theme' },
  cite: { tr: 'Bu sayfayı kaynak göster', en: 'Cite this page' },
  copy: { tr: 'Kopyala', en: 'Copy' },
  copied: { tr: 'Kopyalandı', en: 'Copied' },
  lastChanged: { tr: 'Son değişiklik', en: 'Last changed' },
  added: { tr: 'Eklendi', en: 'Added' },
  history: { tr: 'Sayfa geçmişi', en: 'Page history' },
  linkDown: { tr: 'bağlantı yanıt vermiyor; arşiv kopyasına bakın', en: 'link not responding; see the archived copy' },
  rssUpdates: { tr: 'Güncellemeler (RSS)', en: 'Updates (RSS)' },
  rssPapers: { tr: 'Yeni makaleler (RSS)', en: 'New papers (RSS)' },
  forEveryone: { tr: 'Herkes için', en: 'For everyone' },
  forExperts: { tr: 'Uzmanlar için', en: 'For specialists' },
  claims: { tr: 'İddialar', en: 'Claims' },
  evidence: { tr: 'Kanıtlar', en: 'Evidence' },
  evFor: { tr: 'Destekleyen', en: 'Supporting' },
  evAgainst: { tr: 'Karşı çıkan / sorgulayan', en: 'Challenging' },
  positions: { tr: 'Görüşler', en: 'Positions' },
  datings: { tr: 'Tarih hakkındaki görüşler', en: 'Views on dating' },
  datingsNote: {
    tr: 'Bu konunun tarihi kesin olarak belgelenmediği için tek bir tarih verilmez; farklı kaynakların görüşleri listelenir.',
    en: 'No single date is given because the date is not documented with certainty; the views of different sources are listed.',
  },
  open: { tr: 'Açık sorular', en: 'Open questions' },
  sources: { tr: 'Kaynaklar', en: 'Sources' },
  archive: { tr: 'arşiv', en: 'archive' },
  connections: { tr: 'Bağlantılar', en: 'Connections' },
  people: { tr: 'Kişiler', en: 'People' },
  date: { tr: 'Tarih', en: 'Date' },
  journalPapers: { tr: 'Hakemli dergilerde öne çıkanlar', en: 'Notable in peer-reviewed journals' },
  preprintPapers: { tr: 'Ön baskılar (henüz hakemden geçmemiş olabilir)', en: 'Preprints (may not be peer-reviewed yet)' },
  turkishPapers: { tr: 'Türkçe yayınlar (DergiPark ve diğer Türkçe dergiler)', en: 'Turkish-language papers' },
  literature: { tr: 'Literatürde ara', en: 'Search the literature' },
  literatureNote: {
    tr: 'Bu konudaki akademik yayınları başka dizinlerde de arayabilirsiniz:',
    en: 'Look for scholarly work on this topic in other indexes:',
  },
  forkBox: { tr: 'Görüş ayrılığı', en: 'Divergence of views' },
  undatedNote: {
    tr: 'Aşağıdakilerin tarihi tartışmalıdır; her birinin sayfasında farklı görüşler listelenir.',
    en: 'The dates of the following are disputed; each page lists the different views.',
  },
  filterAll: { tr: 'Tümü', en: 'All' },
  type: { tr: 'Tür', en: 'Type' },
  era: { tr: 'Dönem', en: 'Period' },
  lastUpdate: { tr: 'Son güncelleme', en: 'Last updated' },
  stops: { tr: 'durak', en: 'stops' },
  stop: { tr: 'Durak', en: 'Stop' },
  otherJourneys: { tr: 'Diğer yolculuklar', en: 'Other journeys' },
  inJourneys: { tr: 'Bu konu şu yolculuklarda geçer', en: 'This topic is a stop on these journeys' },
  personNodes: { tr: 'Anıldığı konular', en: 'Topics that mention them' },
  companions: { tr: 'Aynı konularda anılanlar', en: 'Named on the same topics' },
  mentions: { tr: 'konu', en: 'topics' },
  compare: { tr: 'Görüşleri yan yana karşılaştır', en: 'Compare the views side by side' },
  compareTitle: { tr: 'Karşılaştırma', en: 'Comparison' },
  compareIntro: {
    tr: 'Bu sorudaki görüşler aynı başlıklar altında yan yana. Tablo bir puanlama değildir: kanıtların sayısı, güçlerini ya da doğruluklarını göstermez. Ayrıntılar ve kaynaklar her görüşün kendi sayfasındadır.',
    en: 'The views on this question, side by side under the same headings. The table is not a score: the number of pieces of evidence says nothing about their strength or truth. Details and sources are on each view’s own page.',
  },
  compareShow: { tr: 'Gösterilen görüşler', en: 'Views shown' },
  siteTagline: {
    tr: 'Kaynaklı konu kütüphanesi: iddialar, kanıtlar ve görüşler',
    en: 'A sourced library of topics: claims, evidence and views',
  },
  forkNote: {
    tr: 'Bu soruda görüşler ayrılıyor. Her görüş aşağıda kendi kaynağıyla yazılı.',
    en: 'Views diverge on this question. Each view is given below with its own source.',
  },
  forkNoteKids: {
    tr: 'Bu soruda görüşler ayrılıyor. Her görüşün kendi iddiaları ve kanıtlarıyla ayrı bir sayfası var.',
    en: 'Views diverge on this question. Each view has a page of its own, with its claims and evidence.',
  },
  children: {
    tr: 'Alt konular',
    en: 'Subtopics',
  },
  related: {
    tr: 'Bağlantılı konular',
    en: 'Connected topics',
  },
  latestInBranch: {
    tr: 'Bu alanda yeni araştırmalar',
    en: 'New research in this field',
  },
  filterPlaceholder: {
    tr: 'Konu, kişi ya da kavram',
    en: 'Topic, person or concept',
  },
  branch: {
    tr: 'Alan',
    en: 'Field',
  },
  peopleIntro: {
    tr: 'Konularda adı geçen kişiler, ekipler ve kurumlar. Her sayfa, o kişinin anıldığı konuları tarih sırasıyla listeler.',
    en: 'People, teams and institutions named in the topics. Each page lists the topics that mention them, in date order.',
  },
  undated: {
    tr: 'Tarihi kesin olmayanlar',
    en: 'Without a certain date',
  },
  journeysIntro: {
    tr: 'Yolculuk, birkaç konuyu belli bir sırayla okutan kısa bir rehberdir. İddialar, kanıtlar ve kaynaklar her durağın kendi sayfasındadır. Son durak bir sonuç değildir.',
    en: 'A journey is a short guide that takes you through several topics in order. The claims, evidence and sources are on the page of each stop. The last stop is not a conclusion.',
  },
  evidenceNote: {
    tr: 'Her kanıtın türü yazılıdır. Kanıtların sayısı ya da sırası bir puan değildir.',
    en: 'Each piece of evidence is labelled with its kind. Neither the number nor the order is a score.',
  },
  noneFor: { tr: 'Bu sayfada kayıtlı destekleyen kanıt yok.', en: 'No supporting evidence is recorded on this page.' },
  noneAgainst: { tr: 'Bu sayfada kayıtlı karşı kanıt yok.', en: 'No challenging evidence is recorded on this page.' },
  suggestSource: { tr: 'Kaynak öner', en: 'Suggest a source' },
  onlyTurkish: { tr: '', en: 'This passage has not been translated yet and is shown in Turkish.' },
  topics: { tr: 'Konular', en: 'Topics' },
  relatedTitle: { tr: 'İlgili konular', en: 'Related topics' },
  sameField: { tr: 'Aynı alandan', en: 'From the same field' },
  sameShelf: { tr: 'Aynı raftaki alanlar', en: 'Fields on the same shelf' },
  previous: { tr: 'Önceki konu', en: 'Previous topic' },
  next: { tr: 'Sonraki konu', en: 'Next topic' },
  onThisPage: { tr: 'Bu sayfada', en: 'On this page' },
  search: { tr: 'Konu, kişi ya da kavram ara', en: 'Search topics, people and concepts' },
  searchButton: { tr: 'Ara', en: 'Search' },
  searchHint: { tr: 'Gazzâlî, kuantum, evrim', en: 'Al-Ghazali, quantum, evolution' },
  allResults: { tr: '“{q}” için tüm sonuçlar', en: 'All results for “{q}”' },
  noQuick: { tr: 'Başlıklarda ve kişilerde “{q}” yok.', en: 'No title or person matches “{q}”.' },
  didYouMean: { tr: 'Yakın yazılışlar:', en: 'Close spellings:' },
  resultCount: { tr: '{n} sonuç', en: '{n} results' },
  indexFailed: {
    tr: 'Arama dizini yüklenemedi. Enter ile tüm konulara gidebilirsiniz.',
    en: 'The search index could not be loaded. Press Enter to go to all topics.',
  },
} satisfies Record<string, any>;

/** How a typed link reads from each end. 'out' is written on the node itself, 'in' on the other node. */
export const relLabels: Record<string, { out: L10n; in: L10n }> = {
  'builds-on': {
    out: { tr: 'Üzerine kurulduğu', en: 'Builds on' },
    in: { tr: 'Üzerine kurulanlar', en: 'Built upon by' },
  },
  'influenced-by': {
    out: { tr: 'Etkilendiği', en: 'Influenced by' },
    in: { tr: 'Etkiledikleri', en: 'Influenced' },
  },
  opposes: {
    out: { tr: 'Eleştirdiği / karşı çıktığı', en: 'Argues against' },
    in: { tr: 'Onu eleştirenler / karşı çıkanlar', en: 'Argued against by' },
  },
  replaces: {
    out: { tr: 'Yaygın kullanımda yerini aldığı', en: 'Took the place (in wide use) of' },
    in: { tr: 'Yaygın kullanımda yerini alan', en: 'Its place (in wide use) was taken by' },
  },
};

export const typeLabels: Record<string, L10n> = {
  field: { tr: 'Alan', en: 'Field' },
  idea: { tr: 'Fikir / teori / iddia', en: 'Idea / theory / claim' },
  event: { tr: 'Olay / yayın / deney', en: 'Event / publication / experiment' },
  tradition: { tr: 'Gelenek / ekol', en: 'Tradition / school' },
  practice: { tr: 'Uygulama', en: 'Practice' },
  question: { tr: 'Soru', en: 'Question' },
  technology: { tr: 'Teknoloji / buluş', en: 'Technology / invention' },
  text: { tr: 'Metin / eser', en: 'Text / work' },
  center: { tr: 'Merkez', en: 'Centre' },
};

export const evidenceKinds: Record<string, L10n> = {
  proof: { tr: 'Matematiksel ispat', en: 'Mathematical proof' },
  experiment: { tr: 'Deney', en: 'Experiment' },
  observation: { tr: 'Gözlem', en: 'Observation' },
  measurement: { tr: 'Ölçüm', en: 'Measurement' },
  archaeological: { tr: 'Arkeolojik / fosil bulgu', en: 'Archaeological / fossil find' },
  genetic: { tr: 'Genetik veri', en: 'Genetic data' },
  statistical: { tr: 'İstatistik / meta-analiz', en: 'Statistics / meta-analysis' },
  replication: { tr: 'Tekrar çalışması', en: 'Replication study' },
  theoretical: { tr: 'Kuramsal argüman', en: 'Theoretical argument' },
  argument: { tr: 'Felsefi / kelami argüman', en: 'Philosophical / theological argument' },
  scripture: { tr: 'Kutsal metin / nakil', en: 'Scripture / transmitted text' },
  experience: { tr: 'Tecrübe / keşf / tanıklık', en: 'Experience / unveiling / testimony' },
  historical: { tr: 'Tarihsel belge', en: 'Historical record' },
  critique: { tr: 'Yöntem eleştirisi', en: 'Methodological critique' },
  clinical: { tr: 'Klinik çalışma', en: 'Clinical study' },
  computation: { tr: 'Hesaplama / simülasyon', en: 'Computation / simulation' },
};

export const sourceTypes: Record<string, L10n> = {
  article: { tr: 'Makale', en: 'Article' },
  book: { tr: 'Kitap', en: 'Book' },
  preprint: { tr: 'Ön baskı', en: 'Preprint' },
  scripture: { tr: 'Kutsal metin', en: 'Scripture' },
  manuscript: { tr: 'Klasik eser', en: 'Classical work' },
  web: { tr: 'Web', en: 'Web' },
  report: { tr: 'Rapor', en: 'Report' },
  encyclopedia: { tr: 'Ansiklopedi', en: 'Encyclopedia' },
  dataset: { tr: 'Veri seti', en: 'Dataset' },
  news: { tr: 'Haber (ek okuma)', en: 'News (further reading)' },
};

export const monthsTr = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const monthsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function yearLabel(y: number, lang: Lang): string {
  if (y < 0) return lang === 'tr' ? `MÖ ${-y}` : `${-y} BCE`;
  return String(y);
}

export function formatDate(d: NodeDate | undefined, lang: Lang): string {
  if (!d) return '';
  const approx = d.approx ? (lang === 'tr' ? 'y. ' : 'c. ') : '';
  let s = yearLabel(d.year, lang);
  if (d.end !== undefined) s += '–' + (d.end < 0 ? yearLabel(d.end, lang) : String(d.end));
  if (d.month) {
    const m = (lang === 'tr' ? monthsTr : monthsEn)[d.month - 1];
    s = d.day ? (lang === 'tr' ? `${d.day} ${m} ${s}` : `${m} ${d.day}, ${s}`) : `${m} ${s}`;
  }
  return approx + s;
}

/** A day written as 2026-12-24 in the files, in words. */
export function formatDay(day: string | undefined, lang: Lang): string {
  if (!day) return '';
  const [year, month, d] = day.split('-').map(Number);
  return formatDate({ year, month, day: d }, lang);
}

export function otherLang(lang: Lang): Lang {
  return lang === 'tr' ? 'en' : 'tr';
}

export function suggestUrl(lang: Lang, nodeId?: string, title?: string): string {
  const p = new URLSearchParams({ template: 'duzeltme.yml' });
  if (nodeId) {
    p.set('title', `[${nodeId}] ${title ?? ''}`.trim());
    p.set('dugum', nodeId);
  }
  p.set('dil', lang);
  return `${REPO}/issues/new?${p.toString()}`;
}
