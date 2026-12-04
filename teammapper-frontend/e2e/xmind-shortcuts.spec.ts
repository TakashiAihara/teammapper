import { test, expect, Page } from '@playwright/test';
import { createMap } from './helpers';

/** The y of the top edge of the node named `name`. */
async function topOf(page: Page, name: string): Promise<number> {
  const box = await page.getByText(name, { exact: true }).boundingBox();
  if (!box) throw new Error(`no box for ${name}`);
  return box.y;
}

/** Type a name into the node being edited and end the edit with Enter. */
async function name(page: Page, text: string) {
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect(page.getByText(text, { exact: true })).toBeVisible();
}

test.describe('XMind keys', () => {
  test.beforeEach(async ({ page }) => {
    await createMap(page);
  });

  const nodes = (page: Page) => page.locator('.map g.node');

  test('Tab adds a child and Enter adds a sibling after it', async ({
    page,
  }) => {
    await page.getByText('Root node').click();

    await page.keyboard.press('Tab');
    await name(page, 'First');
    await page.keyboard.press('Enter');
    await name(page, 'Second');

    await expect(nodes(page)).toHaveCount(3);
    expect(await topOf(page, 'Second')).toBeGreaterThan(
      await topOf(page, 'First')
    );
  });

  test('Shift+Enter adds a sibling before the selection', async ({ page }) => {
    await page.getByText('Root node').click();
    await page.keyboard.press('Tab');
    await name(page, 'First');

    await page.keyboard.press('Shift+Enter');
    await name(page, 'Before');

    await expect(nodes(page)).toHaveCount(3);
    expect(await topOf(page, 'Before')).toBeLessThan(
      await topOf(page, 'First')
    );
  });

  test('Enter adds a sibling after a click on a toolbar button', async ({
    page,
  }) => {
    await page.getByText('Root node').click();
    await page.keyboard.press('Tab');
    await name(page, 'First');
    await page.locator('#bold-button').click();

    await page.keyboard.press('Enter');
    await name(page, 'Second');

    await expect(nodes(page)).toHaveCount(3);
  });

  test('Enter on a menu the mouse opened picks the item', async ({ page }) => {
    await page.getByText('Root node').click();
    await page.locator('#menu-export').click();
    // The menu takes the focus once it has opened.
    await expect(page.locator('.cdk-overlay-container :focus')).toHaveCount(1);

    const download = page.waitForEvent('download');
    await page.keyboard.press('Enter');

    expect((await download).suggestedFilename()).toMatch(/\.json$/);
    await expect(nodes(page)).toHaveCount(1);
  });

  test('Shift+Enter in a name edit breaks the line and adds no node', async ({
    page,
  }) => {
    await page.getByText('Root node').click();
    await page.keyboard.press('Tab');
    await page.keyboard.type('Line one');

    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Line two');
    await page.keyboard.press('Enter');

    await expect(nodes(page)).toHaveCount(2);
    await expect(page.getByText('Line one')).toHaveText(
      /Line one\s*\n\s*Line two/,
      { useInnerText: true }
    );
  });

  test('F2 edits the name of the selection', async ({ page }) => {
    await page.getByText('Root node').click();
    await page.keyboard.press('Tab');
    await name(page, 'First');

    await page.keyboard.press('F2');
    await page.keyboard.type(' renamed');
    await page.keyboard.press('Enter');

    await expect(
      page.getByText('First renamed', { exact: true })
    ).toBeVisible();
    await expect(nodes(page)).toHaveCount(2);
  });
});
