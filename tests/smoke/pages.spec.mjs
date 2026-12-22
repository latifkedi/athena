import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = [
  ['home', ''],
  ['node', 'd/ibn-rusd/'],
  ['node with papers (English)', 'en/d/kelam/'],
  ['timeline', 'zaman/'],
  ['people', 'en/people/'],
  ['list', 'liste/'],
  ['comparison', 'karsilastir/kuantum-yorumlari/'],
  ['new papers', 'yeni/'],
  ['search', 'ara/'],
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
        .exclude('#tree') // names on the drawing lie over branches; axe cannot judge their contrast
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
  await page.goto('ara/');
  for (const name of ['tr/athena', 'en/athena', 'en/hodgkin-huxley', 'tr/ibn-haldun']) {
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
        for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0xf7) + Math.abs(d[i + 1] - 0xf4) + Math.abs(d[i + 2] - 0xec) > 30) n++;
        return n;
      };
      return { size: [img.width, img.height], right: count(1132, 20, 68, 610), bottom: count(0, 576, 1200, 54), lastLine: count(72, 535, 600, 35) };
    }, new URL(`og/${name}.png`, info.project.use.baseURL).href);
    expect(ink, name).toMatchObject({ size: [1200, 630], right: 0, bottom: 0 });
    expect(ink.lastLine, name).toBeGreaterThan(300);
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
  await page.goto('ara/');
  const box = page.locator('.pagefind-ui__search-input');
  await expect(box).toHaveAttribute('aria-label', 'Sitede ara');
  const message = page.locator('.pagefind-ui__message');
  const hits = async (q) => {
    await box.fill('');
    await expect(message).toHaveCount(0);
    await box.fill(q);
    // "… için 16 sonuç"
    await expect(message).toHaveText(/ \d+ sonuç$/);
    return Number((await message.textContent()).match(/(\d+) sonuç$/)[1]);
  };
  const isik = await hits('ışık');
  expect(isik).toBeGreaterThan(3);
  expect(await hits('IŞIK')).toBe(isik);
  expect(await hits('EINSTEIN')).toBe(await hits('einstein'));
  expect(await hits('LIGO')).toBe(await hits('ligo'));
  for (const q of ['ibn sina', 'insanlık', 'adımlar', 'kısaca', 'atıflar', 'artemis i', 'kararlılık'])
    expect(await hits(q.toLocaleUpperCase('tr').replace('ARTEMİS İ', 'ARTEMIS I')), q).toBe(await hits(q));
  await page.goto('ara/?q=LIGO');
  await expect(message).toHaveText(/^LIGO için 1 sonuç$/);
});
