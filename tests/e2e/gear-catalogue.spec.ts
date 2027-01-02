import { expect, test } from '@playwright/test';

test('Gear Catalogue groups gear by set/class, searches, and previews prime stages', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open Gear Catalogue' }).click();
  await expect(page).toHaveURL(/\/ironman\/gear-catalogue$/);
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
      .locator('.gear-catalogue-class-group h5')
      .filter({ hasText: 'All Classes' })
      .first(),
  ).toBeVisible();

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
  await detail.getByRole('button', { name: 'Post-scroll', exact: true }).click();
  await expect(
    detail.locator('.gear-stat-window-stats li').first(),
  ).toContainText('—');
  await expect(detail.locator('.gear-catalogue-stage-note')).toContainText(
    'no upgrade slots',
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
});
