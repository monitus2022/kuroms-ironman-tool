import { expect, test } from '@playwright/test';

test('Gear Catalogue groups gear by set/class, searches, and previews prime stages', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open Gear Catalogue' }).click();
  await expect(page).toHaveURL(/\/ironman\/gear-catalogue(\?item=\d+)?$/);
  await expect(
    page.getByRole('heading', { name: 'Gear Catalogue', level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Gear Catalogue', exact: true }),
  ).toHaveAttribute('aria-current', 'page');

  await expect(
    page.getByRole('heading', { name: 'Von Leon Weapons', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Von Leon Armor', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Von Leon Accessories', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Empress Armor', exact: true }),
  ).toBeVisible();
  await expect(
    page
      .locator('.gear-catalogue-class-group h6')
      .filter({ hasText: 'All Classes' })
      .first(),
  ).toBeVisible();

  const detailCard = page.locator('.gear-catalogue-detail-card');
  const directoryCard = page.locator('.gear-catalogue-directory-card');
  const detailBox = await detailCard.boundingBox();
  const directoryBox = await directoryCard.boundingBox();
  expect(detailBox).not.toBeNull();
  expect(directoryBox).not.toBeNull();
  expect(detailBox!.x).toBeLessThan(directoryBox!.x);

  const sourceSelect = page.getByLabel('Filter by gear source');
  const categorySelect = page.getByLabel('Filter by item category');
  const seriesSelect = page.getByLabel('Filter by boss series');
  expect(await sourceSelect.locator('option').allTextContents()).toEqual([
    'All gear',
    'Crafted',
    'Boss drops',
    'Non-boss',
  ]);
  await sourceSelect.selectOption('crafted');
  await expect(
    page.locator('.gear-catalogue-source-category-heading'),
  ).toHaveText(['Crafted']);
  await expect(
    page.getByRole('heading', { name: 'Von Leon Armor', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Von Leon Accessories', exact: true }),
  ).toHaveCount(0);
  await sourceSelect.selectOption('bossDrop');
  await expect(
    page.locator('.gear-catalogue-source-category-heading'),
  ).toHaveText(['Boss drops']);
  await expect(
    page.getByRole('heading', { name: 'Cygnus Accessories', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Magnus Accessories', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Empress Armor', exact: true }),
  ).toHaveCount(0);
  await sourceSelect.selectOption('nonBoss');
  await expect(
    page.locator('.gear-catalogue-source-category-heading'),
  ).toHaveText(['Non-boss']);
  await expect(
    page.getByRole('heading', { name: 'Non-boss upgrades', exact: true }),
  ).toBeVisible();
  await sourceSelect.selectOption('all');
  const seriesOptions = await seriesSelect.locator('option').allTextContents();
  expect(seriesOptions.slice(0, 2)).toEqual(['All boss series', 'Non-boss']);
  expect(seriesOptions.indexOf('Chaos Zakum')).toBeLessThan(
    seriesOptions.indexOf('Von Leon'),
  );
  expect(seriesOptions.indexOf('Von Leon')).toBeLessThan(
    seriesOptions.indexOf('Empress'),
  );
  expect(seriesOptions.indexOf('Empress')).toBeLessThan(
    seriesOptions.indexOf('AbsoLab'),
  );
  await categorySelect.selectOption('Overall');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(10);
  await expect(
    page.locator('.gear-catalogue-item').filter({ hasText: 'Raven Horn Chaser Armor' }),
  ).toHaveCount(1);
  await expect(
    page.locator('.gear-catalogue-item').filter({ hasText: 'Raven Horn Baselard' }),
  ).toHaveCount(0);
  await seriesSelect.selectOption('Von Leon');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(5);
  await expect(
    page.getByRole('heading', { name: 'Von Leon Armor', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Von Leon Weapons', exact: true }),
  ).not.toBeVisible();
  await categorySelect.selectOption('Android Heart');
  await seriesSelect.selectOption('Non-boss');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(2);
  await expect(page.locator('.gear-catalogue-item')).toContainText([
    'Neinheart Heart',
    'Total Control',
  ]);
  await categorySelect.selectOption('all');
  await seriesSelect.selectOption('all');

  const search = page.getByLabel('Search gear by name');
  await search.fill('Raven Horn Chaser Armor');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(1);
  await expect(page.locator('.gear-catalogue-item')).toContainText(
    'Raven Horn Chaser Armor',
  );
  await expect(
    page.getByRole('heading', { name: 'Empress Armor', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Empress Weapons', exact: true }),
  ).not.toBeVisible();
  await page.locator('.gear-catalogue-item').click();

  const detail = page.locator('.gear-catalogue-detail-card');
  await expect(detail.locator('.gear-stat-window-title h3')).toHaveText(
    'Raven Horn Chaser Armor',
  );
  await expect(detail.getByLabel('Preview main stat')).toHaveValue('luk');
  await expect(detail.locator('.gear-stat-window-title p')).toContainText(
    'Empress',
  );
  await expect(detail.locator('.gear-stat-window-requirements')).toContainText(
    'REQ LEV',
  );
  const largeIcon = detail.locator('img.gear-catalogue-icon.is-large');
  await expect
    .poll(() =>
      largeIcon.evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
      ),
    )
    .toBe(true);

  await expect(
    detail.locator('.gear-stat-window').evaluate(
      (element) => getComputedStyle(element).borderTopLeftRadius,
    ),
  ).resolves.toBe('0px');
  const lukRow = detail
    .locator('.gear-stat-window-stats li')
    .filter({ hasText: 'LUK' });
  await expect(lukRow).toContainText('44');
  await expect(lukRow).toContainText('(36~44)');
  const cleanText = await lukRow.innerText();
  await expect(detail.getByRole('button', { name: 'Clean', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await detail.getByRole('button', { name: 'Fused', exact: true }).click();
  await expect(detail.getByRole('button', { name: 'Fused', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(detail.locator('.gear-catalogue-stage-note')).toContainText('Fused');
  await expect(detail.locator('.gear-catalogue-stage-breakdown')).toContainText(
    'Fusion donor bonus',
  );
  expect(await lukRow.innerText()).not.toBe(cleanText);

  await search.fill('Ruin Force Shield');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(1);
  await page.locator('.gear-catalogue-item').click();
  await expect(detail.getByLabel('Preview main stat')).toHaveValue('str');
  await expect(detail.locator('.gear-catalogue-stage-buttons button')).toHaveText([
    'Clean',
  ]);
  await expect(
    detail.getByRole('button', { name: 'Crafted', exact: true }),
  ).toHaveCount(0);
  await expect(
    detail.getByRole('button', { name: 'Pre-scroll', exact: true }),
  ).toHaveCount(0);
  await expect(
    detail.getByRole('button', { name: 'Post-scroll', exact: true }),
  ).toHaveCount(0);
  await expect(
    detail.getByRole('button', { name: 'Fused', exact: true }),
  ).toHaveCount(0);
  await expect(
    detail.getByRole('button', { name: 'Clean', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

  await search.fill('Luna Crystal Key');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(1);
  await page.locator('.gear-catalogue-item').click();
  await expect(detail.locator('.gear-catalogue-stage-buttons button')).toHaveText([
    'Clean',
    'Post-scroll',
  ]);
  await detail
    .getByRole('button', { name: 'Post-scroll', exact: true })
    .click();
  await expect(
    detail.locator('.gear-stat-window-stats li').filter({ hasText: 'LUK' }),
  ).toContainText('48');
  await expect(
    detail.getByRole('button', { name: 'Crafted', exact: true }),
  ).toHaveCount(0);
  await expect(
    detail.getByRole('button', { name: 'Pre-scroll', exact: true }),
  ).toHaveCount(0);
  await expect(
    detail.getByRole('button', { name: 'Fused', exact: true }),
  ).toHaveCount(0);
  await expect(detail.locator('.gear-catalogue-stage-note')).toContainText(
    'Post-scroll',
  );

  await search.fill('Ereve Brilliance');
  await expect(page.locator('.gear-catalogue-item')).toContainText(
    'Ereve Brilliance',
  );
  await expect(
    page.getByRole('heading', { name: 'Non-boss upgrades', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Von Leon Weapons', exact: true }),
  ).not.toBeVisible();

  await search.fill('Beodog Figurine');
  await expect(page.locator('.gear-catalogue-item')).toHaveCount(1);
  await page.locator('.gear-catalogue-item').click();
  await expect(detail.locator('.gear-catalogue-stage-buttons button')).toHaveText([
    'Clean',
    'Final',
  ]);
  await detail.getByRole('button', { name: 'Final', exact: true }).click();
  await expect(detail.locator('.gear-catalogue-stage-note')).toContainText(
    'Final',
  );
  await expect(detail.locator('.gear-catalogue-stage-note')).not.toContainText(
    'Pre-scroll',
  );
  await expect(detail.locator('.gear-catalogue-stage-breakdown')).toContainText(
    'Final breakdown',
  );

  await search.fill('no such gear xyz');
  await expect(page.locator('.gear-catalogue-empty')).toContainText(
    'No gear matches',
  );

  await page.goto('/regular/gear-catalogue');
  await expect(
    page.getByRole('heading', { name: 'Gear Catalogue', level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Gear Catalogue', exact: true }),
  ).toHaveAttribute('aria-current', 'page');

  await page.goto('/ironman/gear-catalogue?item=1332130');
  await expect(detail.locator('.gear-stat-window-title h3')).toHaveText(
    'Raven Horn Baselard',
  );
  await expect(detail.getByLabel('Preview main stat')).toHaveValue('luk');
  await expect(page).toHaveURL(/\/ironman\/gear-catalogue\?item=1332130$/);
  await search.fill('Fafnir Damascus');
  await page.locator('.gear-catalogue-item').click();
  await expect(detail.locator('.gear-stat-window-title h3')).toHaveText(
    'Fafnir Damascus',
  );
  await expect(page).toHaveURL(/\/ironman\/gear-catalogue\?item=1332225$/);
});
