import { test, expect } from '@playwright/test';

const zoomOf = (page) => page.evaluate(() => Number(document.getElementById('tree').style.getPropertyValue('--k')));
const phone = (info) => info.project.name === 'phone';

test.beforeEach(async ({ page }) => {
  await page.goto('');
  await expect(page.locator('g.t-node.lv1')).not.toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
});

for (const lang of ['', 'en/']) test(`the names of the main branches are shown and inside the screen (/${lang})`, async ({ page }, info) => {
  if (lang) {
    await page.goto(lang);
    await expect(page.locator('g.t-node.lv1')).not.toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
  }
  const all = await page.locator('g.t-node.lv1').count();
  const hidden = await page.locator('g.t-node.lv1.lv1-hidden').count();
  if (phone(info)) expect(hidden).toBeLessThanOrEqual(all / 4);
  else expect(hidden).toBe(0);
  // nothing lies under the legend or beyond the edges
  const legend = await page.locator('.legend').boundingBox();
  const names = await page.$$eval('g.t-node.lv1:not(.lv1-hidden) text', (ts) =>
    ts.map((t) => ({ name: t.textContent, ...t.getBoundingClientRect().toJSON() })),
  );
  const { width } = page.viewportSize();
  expect(names.filter((n) => n.bottom > legend.y || n.left < 0 || n.right > width).map((n) => n.name)).toEqual([]);
  expect(legend.x + legend.width).toBeLessThanOrEqual(width - 8);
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
  const before = await zoomOf(page);
  expect(before).toBeGreaterThan(0.8);
  const { width, height } = page.viewportSize();
  await page.setViewportSize({ width, height: height - 60 });
  await page.waitForTimeout(400);
  expect(await zoomOf(page)).toBe(before);
  if (!phone(info)) {
    await page.setViewportSize({ width: 1100, height });
    await page.waitForTimeout(400);
    expect(await zoomOf(page)).toBeGreaterThan(0.8);
  }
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
