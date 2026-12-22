import { test, expect } from '@playwright/test';

const zoomOf = (page) => page.evaluate(() => Number(document.getElementById('tree').style.getPropertyValue('--k')));
const phone = (info) => info.project.name === 'phone';

async function open(page, path = '') {
  await page.goto(path);
  await expect(page.locator('g.t-node.lv1')).not.toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}
/** Names of the main branches that are drawn over the edge of the screen, under a button or under the legend. */
const badNames = (page) =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll('.tree-toolbar input, .tree-toolbar .btn, .branch-list > summary, .legend')]
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width && r.height);
    return [...document.querySelectorAll('g.t-node.lv1:not(.lv1-hidden) text')]
      .filter((t) => {
        const b = t.getBBox();
        const m = t.getScreenCTM();
        for (let i = 0; i <= 20; i++)
          for (const j of [0.2, 0.5, 0.8]) {
            const p = new DOMPoint(b.x + (b.width * i) / 20, b.y + b.height * j).matrixTransform(m);
            if (p.x < 0 || p.x > innerWidth || p.y > innerHeight) return true;
            if (boxes.some((r) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom)) return true;
          }
        return false;
      })
      .map((t) => t.textContent);
  });
const hiddenNames = (page) => page.locator('g.t-node.lv1.lv1-hidden').count();

test.beforeEach(({ page }) => open(page));

for (const lang of ['', 'en/']) test(`the names of the main branches are shown and inside the screen (/${lang})`, async ({ page }, info) => {
  if (lang) await open(page, lang);
  const all = await page.locator('g.t-node.lv1').count();
  if (phone(info)) expect(await hiddenNames(page)).toBeLessThanOrEqual(all / 4);
  else expect(await hiddenNames(page)).toBe(0);
  expect(await badNames(page)).toEqual([]);
  const legend = await page.locator('.legend').boundingBox();
  expect(legend.x + legend.width).toBeLessThanOrEqual(page.viewportSize().width - 8);
});

test('no name lies under the buttons or the legend at sizes in between', async ({ page }, info) => {
  test.skip(phone(info), 'sets its own sizes');
  for (const [width, height, mayHide] of [[561, 700, 3], [641, 700, 3], [800, 600, 3], [1280, 720, 3], [740, 360, 24]]) {
    await page.setViewportSize({ width, height });
    await open(page);
    expect(await badNames(page), `${width}×${height}`).toEqual([]);
    expect(await hiddenNames(page), `${width}×${height}`).toBeLessThanOrEqual(mayHide);
    // where many names cannot be shown, the list of branches stands in for them
    if (mayHide > 3) await expect(page.locator('#branch-list summary')).toBeVisible();
  }
});

test('the keyboard can walk the tree, open a summary and close it', async ({ page }, info) => {
  test.skip(phone(info), 'no keyboard');
  await expect(page.locator('g.t-node[tabindex="0"]')).toHaveCount(1);
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  await page.locator('g.t-node.center').focus();
  await page.keyboard.press('ArrowRight');
  const first = await focused();
  await page.keyboard.press('ArrowDown');
  const second = await focused();
  expect(second).not.toBe(first);
  await page.keyboard.press('ArrowUp');
  expect(await focused()).toBe(first);
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel h2')).toHaveText(first);
  await page.keyboard.press('Tab');
  await expect(page.locator('#panel .close')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel')).toBeHidden();
  expect(await focused()).toBe(first);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('g.t-node.center')).toBeFocused();
});

test('choosing a topic in the summary keeps the keyboard focus there', async ({ page }, info) => {
  test.skip(phone(info), 'no keyboard');
  await page.locator('g.t-node.center').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const button = page.locator('#panel ul.links button').first();
  const name = await button.textContent();
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel h2')).toHaveText(name);
  await expect(page.locator('#panel h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel')).toBeHidden();
  expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe(name);
});

test('in the time view open branches are announced as open', async ({ page }, info) => {
  test.skip(phone(info), 'the same code');
  const branch = page.locator('g.t-node.lv1[aria-expanded]').first();
  await page.click('#btn-collapse');
  await expect(branch).toHaveAttribute('aria-expanded', 'false');
  await page.click('#btn-time');
  await expect(branch).toHaveAttribute('aria-expanded', 'true');
});

test('search results are announced and Escape closes one thing at a time', async ({ page }) => {
  const box = page.locator('#tree-search');
  await box.fill('kuantum');
  await expect(box).toHaveAttribute('aria-activedescendant', 'search-result-0');
  await box.press('ArrowDown');
  const id = await box.getAttribute('aria-activedescendant');
  await expect(page.locator(`#${id}`)).toHaveAttribute('aria-selected', 'true');
  await box.press('Enter');
  await expect(page.locator('#panel')).toBeVisible();
  await box.fill('kelam');
  await box.press('Escape');
  await expect(page.locator('#search-results')).toBeHidden();
  await expect(page.locator('#panel')).toBeVisible();
  await box.press('Escape');
  await expect(page.locator('#panel')).toBeHidden();
});

test('resizing the window keeps the selected node in view', async ({ page }, info) => {
  await page.goto('#kelam');
  await page.reload();
  await expect(page.locator('#panel')).toBeVisible();
  await page.waitForTimeout(1300); // the view moves to the node
  const place = () =>
    page.evaluate(() => {
      const m = document.querySelector('g.t-node.sel').getScreenCTM();
      const r = document.getElementById('tree').getBoundingClientRect();
      const panel = document.getElementById('panel').getBoundingClientRect();
      // the part of the drawing the summary leaves free: beside it, or above it on a phone
      const beside = panel.left > 100;
      return { x: m.e, y: m.f, middle: beside ? panel.left / 2 : r.width / 2, end: beside ? panel.left : r.right, floor: beside ? r.bottom : panel.top };
    });
  const before = await place();
  const zoom = await zoomOf(page);
  expect(zoom).toBeGreaterThan(0.8);
  const { width, height } = page.viewportSize();
  // the address bar of a phone: nothing moves
  await page.setViewportSize({ width, height: height - 60 });
  await page.waitForTimeout(400);
  expect(await zoomOf(page)).toBe(zoom);
  expect((await place()).x).toBe(before.x);
  for (const w of phone(info) ? [600, 412] : [900, 1700]) {
    await page.setViewportSize({ width: w, height });
    await page.waitForTimeout(400);
    const p = await place();
    expect(await zoomOf(page)).toBeGreaterThan(0.8);
    expect(Math.abs(p.x - p.middle), `${w}px: the node is in the middle of the free part`).toBeLessThan(40);
    expect(p.x).toBeLessThan(p.end);
    expect(p.y).toBeLessThan(p.floor);
  }
});

test('resizing keeps a view the reader chose, and the names of the new size', async ({ page }, info) => {
  test.skip(phone(info), 'sets its own sizes');
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  const names = await page.locator('g.t-node.lv1').count();
  expect(await page.locator('g.t-node.lv1 tspan').count()).toBeGreaterThan(names); // long names in two lines
  await page.mouse.move(180, 400);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(400);
  const chosen = await zoomOf(page);
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.waitForTimeout(400);
  expect(await zoomOf(page)).toBe(chosen);
  await expect(page.locator('g.t-node.lv1 tspan')).toHaveCount(names); // there is room for whole names now
  await page.click('#btn-fit');
  await page.waitForTimeout(800);
  expect(await hiddenNames(page)).toBe(0);
  expect(await badNames(page)).toEqual([]);
});

test('phones can pick a branch from a list', async ({ page }, info) => {
  const list = page.locator('#branch-list');
  if (!phone(info)) return expect(list).toBeHidden();
  await list.locator('summary').tap();
  await expect(list.locator('a')).toHaveCount(await page.locator('g.t-node.lv1').count());
  await list.locator('a[data-node=kelam]').tap();
  await expect(page.locator('#panel h2')).toHaveText('Kelam');
  await expect(list.locator('a').first()).toBeHidden();
});
