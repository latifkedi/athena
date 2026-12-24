// Finding a topic: the search boxes, the shelves on the home page, the list with its filters, the header.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const phone = (info) => info.project.name === 'phone';
const options = (page) => page.locator('[role=listbox]:visible [role=option]');

/** Types a word on the home page and opens the first result that fits. */
async function reach(page, word, result, heading) {
  await page.goto('');
  await page.locator('#home-search').fill(word); // step 1
  await options(page).filter({ hasText: result }).first().click(); // step 2
  await expect(page.locator('main h1')).toContainText(heading);
}

test('a new visitor reaches Gazali and quantum in two steps', async ({ page }) => {
  await reach(page, 'Gazali', 'Gazzâlî', 'Gazzâlî');
  await reach(page, 'GAZZALİ', 'Munkız', 'Munkız');
  await reach(page, 'kuantum', 'Kuantum mekaniği', 'Kuantum mekaniği');
  await reach(page, 'KUANTUM', 'Kuantum mekaniği', 'Kuantum mekaniği');
  await page.goto('en/');
  await page.locator('#home-search').fill('ghazali');
  await options(page).first().click();
  await expect(page.locator('main h1')).toContainText(/Ghaz/);
});

test('the search box is on the first screen and the fields stand right below it', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('#home-search')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.shelf').first()).toBeInViewport();
  await expect(page.locator('.shelf')).toHaveCount(4);
  await expect(page.locator('.shelf .field')).toHaveCount(24);
  // the numbers beside the fields add up to the number in the heading
  const counts = await page.locator('.shelf .count').allTextContents();
  const total = counts.reduce((n, c) => n + parseInt(c, 10), 0);
  await expect(page.locator('h1')).toContainText(`${total} konu`);
});

test('the example topics on the shelves are shown whole', async ({ page }, info) => {
  test.skip(phone(info), 'phones show the names of the fields only');
  await page.goto('');
  for (const width of [768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    const cut = await page.locator('.shelf .sample a').evaluateAll((all) => all.filter((a) => a.scrollWidth > a.clientWidth).map((a) => a.textContent));
    expect(cut, `${width}`).toEqual([]);
  }
});

test('the keyboard walks through the results and back to the box', async ({ page }) => {
  await page.goto('');
  const box = page.locator('#home-search');
  await expect(box).toHaveAttribute('aria-expanded', 'false');
  await box.fill('kuantum');
  await expect(box).toHaveAttribute('aria-expanded', 'true');
  const n = await options(page).count();
  expect(n).toBeGreaterThan(3);
  await box.press('ArrowDown');
  const first = await box.getAttribute('aria-activedescendant');
  await expect(page.locator(`[id="${first}"]`)).toHaveAttribute('aria-selected', 'true');
  await box.press('ArrowUp');
  await expect(box).not.toHaveAttribute('aria-activedescendant', /./);
  await box.press('ArrowUp');
  await expect(options(page).last()).toHaveAttribute('aria-selected', 'true');
  await box.press('ArrowDown');
  await expect(page.locator('[role=option][aria-selected=true]')).toHaveCount(0);
  // Escape closes the results first and empties the box second
  await box.press('Escape');
  await expect(options(page)).toHaveCount(0);
  await expect(box).toHaveValue('kuantum');
  await box.press('Escape');
  await expect(box).toHaveValue('');
  await box.fill('kelam');
  await expect(options(page).first()).toContainText('Kelam');
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page.locator('main h1')).toHaveText('Kelam');
});

test('Enter without a choice opens the list with the same search', async ({ page }) => {
  await page.goto('');
  await page.locator('#home-search').fill('ışık');
  await page.locator('#home-search').press('Enter');
  await expect(page).toHaveURL(/\/liste\/\?q=/);
  await expect(page.locator('#topic-search')).toHaveValue('ışık');
  await expect(page.locator('#topics li:visible').first()).toBeVisible();
});

test('a search without results says so and helps on', async ({ page }) => {
  await page.goto('');
  const box = page.locator('#home-search');
  await box.fill('kuantun');
  await expect(page.locator('[data-note]:visible')).toContainText('kuantun');
  await expect(options(page).first()).toContainText(/kuantum/i);
  await box.fill('zzzzqqq');
  await expect(options(page)).toHaveCount(1); // only the way to the full search
  await page.goto('liste/?q=zzzzqqq');
  await expect(page.locator('#count')).toHaveText('Bu seçimle eşleşen konu başlığı yok.');
  await expect(page.locator('#propose a')).toBeVisible();
  await expect(page.locator('#text-count')).toContainText('hiçbir sayfanın metninde geçmiyor');
  await expect(page.locator('#more')).toBeHidden();
});

test('when the index cannot be loaded the full search is still offered', async ({ page }) => {
  await page.route('**/dizin/*.json', (r) => r.abort());
  await page.goto('');
  await page.locator('#home-search').fill('kelam');
  await expect(page.locator('[data-note]:visible')).not.toBeEmpty();
  await expect(options(page)).toHaveCount(1);
});

test('markup in a search is shown as text', async ({ page }) => {
  let ran = false;
  page.on('dialog', (d) => ((ran = true), d.dismiss()));
  const q = '<img src=x onerror=alert(1)>';
  await page.goto('');
  await page.locator('#home-search').fill(q);
  await expect(options(page).last()).toContainText(q);
  await page.goto(`liste/?q=${encodeURIComponent(q)}`);
  await expect(page.locator('#text-count')).toHaveAttribute('data-total', /\d/);
  await expect(page.locator('main img')).toHaveCount(0);
  expect(ran).toBe(false);
});

test('the list is filtered by field, type and name, and the address keeps the choice', async ({ page }) => {
  await page.goto('liste/');
  const rows = page.locator('#topics li:visible');
  const all = await rows.count();
  await page.selectOption('#f-field', 'fizik');
  const physics = await rows.count();
  expect(physics).toBeGreaterThan(5);
  expect(physics).toBeLessThan(all);
  await page.selectOption('#f-type', 'question');
  expect(await rows.count()).toBeLessThan(physics);
  await expect(page).toHaveURL(/field=fizik&type=question/);
  await page.reload();
  await expect(page.locator('#f-type')).toHaveValue('question');
  expect(await rows.count()).toBeLessThan(physics);
  await page.locator('#filters [type=reset]').click();
  await expect(rows).toHaveCount(all);
  await expect(page).toHaveURL(/\/liste\/$/);
  // people are found here too, and the name of a field brings all its topics
  await page.fill('#topic-search', 'gazali');
  await expect(page.locator('#others')).toContainText('Gazzâlî');
  await page.fill('#topic-search', 'fizik');
  await expect.poll(() => rows.count()).toBeGreaterThanOrEqual(physics);
  // an unknown field in the address is left out
  await page.goto('liste/?field=yok');
  await expect(rows).toHaveCount(all);
});

test('when the filters hide every text the list says so and can remove them', async ({ page }) => {
  await page.goto('liste/?q=gazali&field=kimya');
  const status = page.locator('#text-count');
  await expect(status).toContainText('süzgeç hepsini gizliyor', { timeout: 20_000 });
  await expect(page.locator('#text-hits li')).toHaveCount(0);
  await expect(page.locator('#propose')).toBeHidden(); // the topic is there, only hidden
  const n = (await status.textContent()).match(/(\d+) sayfa/)[1];
  await page.click('#unfilter');
  await expect(status).toHaveAttribute('data-total', n);
  await expect(status).toBeFocused();
  await expect(page.locator('#unfilter')).toBeHidden();
  await expect(page).toHaveURL(/\?q=gazali$/);
  // without any text there is nothing the filters could hide
  await page.goto('liste/?q=zzzzqqq&field=kimya');
  await expect(status).toContainText('hiçbir sayfanın metninde geçmiyor', { timeout: 20_000 });
  await expect(page.locator('#unfilter')).toBeHidden();
});

test('a result of the text search opens its page', async ({ page }) => {
  await page.goto('liste/?q=kuantum');
  await page.locator('#text-hits a').first().click({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/athena\/(d|yolculuk)\/[^/]+\/$/);
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('#text-hits')).toHaveCount(0);
});

test('the page above all fields is found in the list', async ({ page }) => {
  await page.goto('liste/?q=insanlık');
  await expect(page.locator('#others a').first()).toHaveText('İnsanlık');
  await expect(page.locator('#count')).not.toContainText('yok');
  await expect(page.locator('#propose')).toBeHidden();
});

test('a list without its index says so and gives no number', async ({ page }) => {
  await page.route('**/dizin/*.json', (r) => r.abort());
  await page.goto('liste/?q=kelam');
  await expect(page.locator('#count')).toContainText('yüklenemedi');
  await expect(page.locator('#propose')).toBeHidden();
});

test('a new search leaves nothing of the one before', async ({ page }) => {
  await page.goto('liste/?q=bilim');
  await expect(page.locator('#more')).toBeVisible({ timeout: 20_000 });
  await page.locator('#topic-search').evaluate((box) => {
    box.value = 'kuantum';
    box.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('#more')).toBeHidden({ timeout: 100 });
});

test('an arrow opens closed results and goes to one of them', async ({ page }) => {
  await page.goto('');
  const box = page.locator('#home-search');
  await box.fill('kelam');
  await expect(options(page).first()).toBeVisible();
  await box.press('Escape');
  await box.press('ArrowDown');
  await expect(options(page).first()).toHaveAttribute('aria-selected', 'true');
});

test('a broken address and a second click on copy do no harm', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('#%ZZ');
  await expect(page.locator('#home-search')).toBeVisible();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('d/kelam/');
  await page.locator('.cite summary').click();
  const copy = page.locator('.copy').first();
  await copy.click();
  await copy.click();
  await expect(copy).toHaveText('Kopyalandı');
  await expect(copy).toHaveText('Kopyala', { timeout: 4000 });
  expect(errors).toEqual([]);
});

test('a citation gives the day of the visit, not of the build', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2031-01-05T12:00:00'));
  await page.goto('d/kelam/');
  await expect(page.locator('#cite-apa')).toContainText('Erişim: 5 Ocak 2031, https://');
  await expect(page.locator('#cite-bib')).toContainText('Erişim: 2031-01-05}');
  await page.goto('en/d/kelam/');
  await expect(page.locator('#cite-apa')).toContainText('Retrieved January 5, 2031, from https://');
});

test('texts are found with a plainer spelling', async ({ page }) => {
  const status = page.locator('#text-count');
  for (const [typed, written] of [['isik', 'ışık'], ['gazali', 'gazzâlî']]) {
    await page.goto(`liste/?q=${typed}`);
    await expect(status).toHaveAttribute('data-total', /[1-9]/, { timeout: 20_000 });
    const n = await status.getAttribute('data-total');
    await page.goto(`liste/?q=${written}`);
    await expect(status).toHaveAttribute('data-total', n, { timeout: 20_000 });
  }
});

test('results do not open after the reader has left the box', async ({ page }) => {
  let release;
  const held = new Promise((r) => (release = r));
  await page.route('**/dizin/*.json', async (r) => (await held, r.continue()));
  await page.goto('');
  const box = page.locator('#home-search');
  for (const leave of [() => box.press('Tab'), () => page.locator('h1').click()]) {
    await box.fill('kuantum');
    await leave();
    await expect(box).not.toBeFocused();
  }
  const answer = page.waitForResponse('**/dizin/*.json');
  release();
  await (await answer).finished();
  await page.waitForTimeout(300);
  await expect(box).toHaveAttribute('aria-expanded', 'false');
  await expect(options(page)).toHaveCount(0);
  await box.focus(); // coming back shows them
  await expect(options(page).first()).toBeVisible();
});

test('signs with a meaning in replacements are shown as typed', async ({ page }) => {
  const q = "$& $' {n} zzzzqqq";
  await page.goto('');
  await page.locator('#home-search').fill(q);
  await expect(page.locator('[data-note]:visible')).toContainText(q);
  await expect(options(page).last()).toContainText(q);
  await page.goto(`liste/?q=${encodeURIComponent(q)}`);
  await expect(page.locator('#text-count')).toContainText(q, { timeout: 20_000 });
});

test('without scripts no button is dead and every page can be reached', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport });
  const page = await context.newPage();
  await page.goto(`${baseURL}d/kelam/`);
  await expect(page.locator('#theme-btn, #menu-btn')).toHaveCount(2);
  for (const b of await page.locator('#theme-btn, #menu-btn').all()) await expect(b).toBeHidden();
  await page.locator('.cite summary').click();
  await expect(page.locator('#cite-apa')).toBeVisible();
  await expect(page.locator('.copy').first()).toBeHidden();
  const links = page.locator(phone(info) ? '#menu a' : '.nav a');
  await expect(links).toHaveCount(phone(info) ? 7 : 5);
  for (const a of await links.all()) await expect(a).toBeVisible();
  if (phone(info)) expect((await links.first().boundingBox()).x).toBe((await page.locator('.brand').boundingBox()).x);
  await links.first().click();
  await expect(page).toHaveURL(/\/liste\/$/);
  await context.close();
});

test('long results of the text search come in parts', async ({ page }) => {
  await page.goto('liste/?q=bilim');
  const hits = page.locator('#text-hits li');
  // The first answer waits for the search index, which is slow on a busy machine.
  await expect(hits).toHaveCount(8, { timeout: 20_000 });
  await page.click('#more');
  await expect(hits).toHaveCount(16);
  await expect(hits.nth(8).locator('a')).toBeFocused();
});

test('addresses of the former home page open the topic', async ({ page }) => {
  await page.goto('#kelam');
  await expect(page).toHaveURL(/\/athena\/d\/kelam\/$/);
  await page.goto('en/#bilinc');
  await expect(page).toHaveURL(/\/athena\/en\/d\/bilinc\/$/);
  await page.goto('yontem/');
  await page.goto('#boyle-bir-konu-yok');
  await page.waitForTimeout(500);
  await expect(page.locator('#home-search')).toBeVisible();
});

test('the header offers the search and every page at any width', async ({ page }, info) => {
  await page.goto('d/voyager/');
  if (phone(info)) {
    await expect(page.locator('#site-search')).toBeHidden();
    await page.locator('#search-btn').tap();
    await expect(page.locator('#site-search')).toBeFocused();
    await page.locator('#site-search').fill('kelam');
    await expect(options(page).first()).toBeVisible();
    await page.locator('#menu-btn').tap();
    await expect(page.locator('#site-search')).toBeHidden();
    await expect(page.locator('#menu a')).toHaveCount(7);
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#menu-btn')).toBeFocused();
  } else {
    await page.locator('body').press('/');
    await expect(page.locator('#site-search')).toBeFocused();
    await page.keyboard.type('kelam');
    await expect(options(page).first()).toContainText('Kelam');
    for (const width of [1024, 800, 760]) {
      await page.setViewportSize({ width, height: 700 });
      const boxes = await page.locator('.bar :is(.brand, .nav a, input, .btn):visible').evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right]),
      );
      for (const [i, [left, right]] of boxes.entries()) {
        expect(right, `${width}`).toBeLessThanOrEqual(width);
        if (i) expect(left, `${width}: no overlap`).toBeGreaterThanOrEqual(boxes[i - 1][1] - 1);
      }
    }
  }
});

test('pages fit every width', async ({ page }, info) => {
  test.skip(phone(info), 'sets its own sizes');
  test.slow();
  // the longest title, the most links, the widest table, a long name
  const paths = ['', 'liste/', 'd/yapay-zeka-imo/', 'd/yaratilis-anlatilari/', 'en/d/kelam/', 'karsilastir/canlilarin-kokeni/', 'pano/', 'yontem/', 'kisiler/'];
  for (const path of paths) {
    await page.goto(path);
    for (const width of [320, 360, 390, 560, 760, 768, 1024, 1180, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(over, `/${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});

test('both sides of the evidence are always there and look the same', async ({ page }) => {
  await page.goto('d/gazali-munkiz/'); // no evidence against is recorded here
  const sides = page.locator('.evidence > div');
  await expect(sides).toHaveCount(2);
  await expect(sides.nth(1)).toContainText('Bu sayfada kayıtlı karşı kanıt yok');
  const look = (i) =>
    sides.nth(i).locator('h3').evaluate((h) => {
      const c = getComputedStyle(h);
      return [c.color, c.fontSize, c.fontWeight, c.borderBottomColor, Math.round(h.getBoundingClientRect().width)];
    });
  expect(await look(0)).toEqual(await look(1));
});

test('columns of the comparison can be left out', async ({ page }) => {
  await page.goto('karsilastir/kuantum-yorumlari/');
  await page.locator('#pick summary').click();
  const heads = page.locator('.compare thead th:visible');
  const n = await heads.count();
  await page.locator('.pick input').first().uncheck();
  await expect(heads).toHaveCount(n - 1);
  await page.locator('.pick input').first().check();
  await expect(heads).toHaveCount(n);
});

test('what opens on a page is accessible too, in both themes', async ({ page }, info) => {
  const check = async (what) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(250);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), `${what}, ${colorScheme}`).toEqual([]);
    }
  };
  await page.goto('');
  await page.locator('#home-search').fill('kuantum');
  await page.locator('#home-search').press('ArrowDown');
  await check('results');
  await page.locator('#home-search').fill('kuantun');
  await check('no results');
  if (phone(info)) {
    await page.goto('zaman/');
    await page.locator('#menu-btn').tap();
    await check('menu');
  }
  await page.goto('d/kuantum-mekanigi/');
  await page.locator('.cite summary').click();
  await check('citation');
  await page.goto('no-such-page/');
  await check('404');
});

test('the theme is kept from page to page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('');
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await paper();
  await page.click('#theme-btn');
  await expect(page.locator('#theme-btn')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(paper).not.toBe(light);
  const dark = await paper();
  await page.goto('d/kelam/');
  expect(await paper()).toBe(dark);
});
