import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = [
  ['home', ''],
  ['topic', 'd/ibn-rusd/'],
  ['field', 'd/fizik/'],
  ['topic with many links', 'd/yaratilis-anlatilari/'],
  ['topic without links', 'd/voyager/'],
  ['field with papers (English)', 'en/d/kelam/'],
  ['timeline', 'zaman/'],
  ['people', 'en/people/'],
  ['list', 'liste/'],
  ['comparison', 'karsilastir/kuantum-yorumlari/'],
  ['new papers', 'yeni/'],
  ['person', 'kisi/gazzali/'],
  ['journeys', 'yolculuklar/'],
  ['dashboard', 'pano/'],
  ['method', 'yontem/'],
  ['list with a search', 'liste/?q=kuantum'],
];

/** Collects script errors and failed requests from the start of the test. */
function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  return problems;
}

for (const [name, path] of PAGES)
  test(`${name}: loads cleanly, fits the screen and is accessible`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(path, { waitUntil: 'load' });
    await expect(page.locator('main h1')).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'no sideways scrolling').toBeLessThanOrEqual(0);
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(250); // colours fade over
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
        .analyze();
      const found = violations.map((v) => `${v.id} ×${v.nodes.length}: ${v.nodes[0].target}`);
      expect(found, colorScheme).toEqual([]);
    }
    expect(problems).toEqual([]);
  });

test('404 page has no address of its own', async ({ page }) => {
  const res = await page.goto('no-such-page/');
  expect(res.status()).toBe(404);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel=canonical], link[hreflang][rel=alternate]')).toHaveCount(0);
});

test('preview images keep their margins and their last line', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the same files');
  await page.goto('yontem/');
  for (const name of ['tr/athena', 'en/athena', 'en/hodgkin-huxley', 'tr/ibn-haldun', 'tr/yapay-zeka-imo', 'tr/insanlik']) {
    const ink = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const ctx = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d');
      ctx.drawImage(img, 0, 0);
      // number of pixels that differ from the paper colour
      const count = (x, y, w, h) => {
        const d = ctx.getImageData(x, y, w, h).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0xf6) + Math.abs(d[i + 1] - 0xf6) + Math.abs(d[i + 2] - 0xf3) > 30) n++;
        return n;
      };
      return {
        size: [img.width, img.height],
        right: count(1138, 0, 62, 630),
        bottom: count(320, 590, 880, 40),
        gap: count(330, 505, 870, 14), // between the text and the last line
        lastLine: count(376, 535, 600, 45),
        sign: count(0, 0, 320, 630) / (320 * 630),
      };
    }, new URL(`og/${name}.png`, info.project.use.baseURL).href);
    expect(ink, name).toMatchObject({ size: [1200, 630], right: 0, bottom: 0, gap: 0 });
    expect(ink.lastLine, name).toBeGreaterThan(300);
    expect(ink.sign, name).toBeGreaterThan(0.9);
  }
});

test('timeline cards are readable and can be filtered', async ({ page }) => {
  await page.goto('zaman/');
  const narrowest = await page.$$eval('.tl li > div', (cards) => Math.min(...cards.map((c) => c.getBoundingClientRect().width)));
  expect(narrowest).toBeGreaterThan(240);
  const all = await page.locator('.tl li:visible').count();
  await page.selectOption('#tl-branch', 'fizik');
  const some = await page.locator('.tl li:visible').count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(all);
  await page.selectOption('#tl-era', '1900');
  await expect(page.locator('section[data-era]:visible')).toHaveCount(1);
  await expect(page).toHaveURL(/branch=fizik&era=1900/);
  await page.reload();
  await expect(page.locator('#tl-branch')).toHaveValue('fizik');
  await expect(page.locator('section[data-era]:visible')).toHaveCount(1);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the timeline shows everything and no dead controls', async ({ page }) => {
    await page.goto('zaman/');
    expect(await page.locator('.tl li:visible').count()).toBeGreaterThan(150);
    await expect(page.locator('#tl-filters')).toBeHidden();
  });
  test('the list shows every topic and no dead controls', async ({ page }) => {
    await page.goto('liste/');
    expect(await page.locator('#topics li:visible').count()).toBeGreaterThan(200);
    for (const id of ['#filters', '#outcome', '#texts']) await expect(page.locator(id)).toBeHidden();
    await page.goto('kisiler/');
    expect(await page.locator('.letter li:visible').count()).toBeGreaterThan(400);
    await expect(page.locator('#people-filter')).toBeHidden();
  });
  test('home leads to a topic in two steps, and its search box to the list', async ({ page }) => {
    await page.goto('');
    await page.locator('main').getByRole('link', { name: /^Tasavvuf/ }).click();
    await page.locator('#subtopics').getByRole('link', { name: /Munkız/ }).click();
    await expect(page.locator('main h1')).toContainText('Munkız');
    await page.goto('');
    await page.fill('#home-search', 'kelam');
    await page.press('#home-search', 'Enter');
    await expect(page).toHaveURL(/\/liste\/\?q=kelam$/);
  });
  test('the former search page leads to the list', async ({ page }) => {
    await page.goto('ara/');
    await expect(page).toHaveURL(/\/liste\/$/);
  });
});

test('the people filter ignores accents and case', async ({ page }) => {
  await page.goto('kisiler/');
  for (const q of ['harezmi', 'HAREZMİ', 'Hârezmî', 'gazzali', 'İbn Sînâ', 'ibn sina']) {
    await page.fill('#people-filter', q);
    await expect(page.locator('.letter li:visible').first(), q).toBeVisible();
    expect(await page.locator('.letter li:visible').count(), q).toBeLessThan(6);
  }
});

test('search reads capital letters the Turkish way where that is right', async ({ page }) => {
  test.slow();
  await page.goto('liste/');
  const box = page.locator('#topic-search');
  const count = page.locator('#text-count');
  const hits = async (q) => {
    await box.fill('');
    await expect(page.locator('#texts')).toBeHidden();
    await box.fill(q);
    // “ışık” için metinlerde 16 sayfa bulundu.
    await expect(count).toHaveAttribute('data-total', /^\d+$/);
    return Number(await count.getAttribute('data-total'));
  };
  const isik = await hits('ışık');
  expect(isik).toBeGreaterThan(3);
  expect(await hits('IŞIK')).toBe(isik);
  expect(await hits('EINSTEIN')).toBe(await hits('einstein'));
  expect(await hits('LIGO')).toBe(await hits('ligo'));
  for (const q of ['ibn sina', 'insanlık', 'adımlar', 'kısaca', 'atıflar', 'artemis i', 'kararlılık'])
    expect(await hits(q.toLocaleUpperCase('tr').replace('ARTEMİS İ', 'ARTEMIS I')), q).toBe(await hits(q));
  // an address of the former search page still works
  await page.goto('ara/?q=LIGO');
  await expect(page).toHaveURL(/\/liste\/\?q=LIGO$/);
  await expect(count).toHaveAttribute('data-total', '1');
  await expect(count).toHaveText('“LIGO” için metinlerde 1 sayfa bulundu.');
});
