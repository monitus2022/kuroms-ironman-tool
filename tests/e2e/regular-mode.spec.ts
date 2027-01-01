import { expect, test } from '@playwright/test';

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

function listingRow(overrides: Record<string, unknown> = {}) {
  return {
    itemId: 4037000,
    itemName: "Hero's Hyper 1",
    bundles: 5,
    price: 100,
    pricePerBundle: 100,
    currency: 'PERFECT_PITCH',
    quantityPerBundle: 1,
    shopOwner: 'ShopA',
    shopType: 'hired',
    mapId: 910000001,
    channel: 1,
    ...overrides,
  };
}

async function mockHyperMarket(page: import('@playwright/test').Page) {
  let requests = 0;
  await page.route('https://playkuro.com/api/market/owl-search', async (route) => {
    requests += 1;
    const body = route.request().postDataJSON() as { itemName?: string };
    const data =
      body.itemName === 'Hyper 1'
        ? [
            listingRow({ shopOwner: 'ShopA', bundles: 5, pricePerBundle: 100 }),
            listingRow({ shopOwner: 'ShopA', bundles: 2, pricePerBundle: 100 }),
            listingRow({ shopOwner: 'ShopB', bundles: 4, pricePerBundle: 50, price: 50 }),
            listingRow({ shopOwner: 'ShopC', bundles: 2, pricePerBundle: 30, price: 30 }),
            listingRow({
              shopOwner: 'MesoShop',
              currency: 'MESO',
              pricePerBundle: 1,
              price: 1,
            }),
          ]
        : body.itemName === 'Hyper 3'
          ? [
              listingRow({
                itemId: 4037065,
                itemName: "FP Mage's Hyper 3",
                shopOwner: 'BulkShop',
                bundles: 1,
                pricePerBundle: 18000,
                price: 18000,
                quantityPerBundle: 10000,
              }),
            ]
          : [];
    await route.fulfill(
      json({ success: true, source: 'game_server', total: data.length, data }),
    );
  });
  return {
    get requests() {
      return requests;
    },
  };
}

test('Regular mode shows Hyper prices for all jobs and persists across reloads', async ({
  page,
}) => {
  const market = await mockHyperMarket(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'KuroMS Ironman Tool', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hyper Prices', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Regular', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('KuroMS Regular Tool');
  await expect(
    page.getByRole('heading', { name: 'SCS Optimizer', level: 2 }),
  ).toBeVisible();
  expect(market.requests).toBe(0);
  await expect(page.getByRole('button', { name: 'Hyper Prices', exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'SCS Market Comparison', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Ironman Ranking', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'For Regulars', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Bossing', exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Bossing (Beta)', exact: true }),
  ).toHaveCount(0);
  const regularNavItems = page.locator('.app-nav .nav-item');
  await expect(regularNavItems.nth(0)).toHaveText('Home');
  await expect(regularNavItems.nth(1)).toHaveText('SCS Optimizer');
  await expect(regularNavItems.nth(2)).toHaveText('SCS Market');
  await expect(regularNavItems.nth(3)).toHaveText('Hyper Prices');

  await page.getByRole('button', { name: 'Hyper Prices', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/hyper-prices$/);
  await expect(page.getByRole('heading', { name: 'Hyper ETC Prices' })).toBeVisible();

  const rows = page.locator('.hyper-price-row');
  await expect(rows).toHaveCount(40);
  await expect(rows.first().locator('.hyper-job-cell')).toHaveText('Hero');
  await expect(
    page.getByRole('columnheader', { name: 'Category' }),
  ).toHaveAttribute('aria-sort', 'ascending');
  const heroRow = rows.filter({
    has: page.locator('.hyper-job-cell', { hasText: /^Hero$/ }),
  });
  await expect(heroRow).toContainText('50 PP');
  await expect(heroRow).toContainText('30 PP');
  await expect(heroRow).toContainText('100 PP');
  await expect(heroRow).toContainText('3 listings');
  await expect(heroRow).not.toContainText('shops');
  await expect(heroRow).toContainText('Warrior');
  await expect(page.locator('.hyper-no-listings')).toHaveCount(39);
  expect(market.requests).toBe(3);

  const categorySelect = page.getByRole('combobox', {
    name: 'Category',
    exact: true,
  });
  await categorySelect.selectOption('pirate');
  await expect(rows).toHaveCount(8);
  await expect(heroRow).toHaveCount(0);
  const angelicRow = rows.filter({
    has: page.locator('.hyper-job-cell', { hasText: /^Angelic Buster$/ }),
  });
  await expect(angelicRow).toContainText('Pirate');
  await categorySelect.selectOption('all');
  await expect(rows).toHaveCount(40);

  await page
    .getByRole('button', { name: 'Show active listings for Hero Hyper 1' })
    .click();
  const listingsTable = page.getByRole('table', {
    name: 'Hero Hyper 1 active listings',
  });
  await expect(listingsTable).toContainText('ShopA');
  await expect(listingsTable).toContainText('ShopB');
  await expect(listingsTable).toContainText('ShopC');
  await expect(listingsTable).toContainText('FM1');
  await expect(listingsTable).not.toContainText('MesoShop');
  await expect(listingsTable).not.toContainText('Map ID');
  await expect(
    listingsTable.getByRole('columnheader', { name: 'FM Room' }),
  ).toBeVisible();

  const search = page.getByLabel('Search job');
  await search.fill('hero');
  await expect(rows).toHaveCount(1);
  await search.fill('');
  await expect(rows).toHaveCount(40);

  await page.getByRole('button', { name: 'Hyper 3', exact: true }).click();
  await expect(
    page.getByRole('table', { name: 'Hyper ETC prices for Hyper 3' }),
  ).toBeVisible();
  const fpRow = page.locator('.hyper-price-row').filter({
    has: page.locator('.hyper-job-cell', { hasText: /^F\/P Arch Mage$/ }),
  });
  await expect(fpRow).toContainText('1.8 PP');
  await expect(page.locator('.hyper-no-listings')).toHaveCount(39);

  await page.getByRole('button', { name: 'Quick Start', exact: true }).click();
  const quickStart = page.getByRole('dialog', { name: 'Quick Start Guide' });
  await expect(quickStart).toBeVisible();
  await expect(quickStart).not.toContainText('New to Ironman?');
  await expect(quickStart).not.toContainText('Boss Calculator');
  await expect(quickStart.getByRole('heading', { name: 'Hyper Prices' })).toBeVisible();
  await expect(quickStart.getByRole('button', { name: 'Open SCS Market' })).toBeVisible();
  await page.getByRole('button', { name: 'Close user guide' }).click();

  await expect(page.locator('.hyper-methodology')).toHaveCount(0);
  await page.getByRole('button', { name: 'Farming Calculator', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Farming mode' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Calculate DPM', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel('Manual DPM (from game)')).toBeVisible();
  await page.getByRole('button', { name: 'Let me input KPM', exact: true }).click();
  await expect(page.getByLabel('Kills per minute (KPM)')).toBeVisible();
  await expect(page.locator('.manual-dpm-panel')).toContainText('Kuro Widget');

  await page.getByRole('button', { name: 'My Character', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Character', level: 2 })).toBeVisible();
  await expect(page.getByText('Essential stats', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Job', { exact: true })).toHaveValue('shadower');
  const buffList = page.getByLabel('Active weapon attack buffs');
  const buffNames = buffList.locator('.watk-buff-item-name');
  const callCheckbox = page.getByRole('checkbox', {
    name: /Call of the Wild/,
  });
  await expect(callCheckbox).toBeChecked();
  await expect(
    page.getByText('Echo of Hero (+4%) is overridden by Call of the Wild.'),
  ).toBeVisible();
  await callCheckbox.uncheck();
  await expect(buffNames).toHaveText(['Echo of Hero']);
  await expect(
    page.getByText('Echo of Hero (+4% Watt) applies automatically while Call of the Wild is off.'),
  ).toBeVisible();
  await callCheckbox.check();
  await expect(buffList).toHaveCount(0);
  await page.getByLabel('Base class', { exact: true }).selectOption('bowman');
  await expect(page.getByLabel('Job', { exact: true })).toHaveValue('bowmaster');
  await expect(buffNames).toHaveText(['Marksmanship']);
  await expect(page.getByText(/automatic multiplier ×1\.43\b/)).toBeVisible();
  await page.getByLabel('Job', { exact: true }).selectOption('marksman');
  await expect(buffList).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Damage bonuses' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Quick Range Calculator' })).toBeVisible();

  await page.getByRole('button', { name: 'Hyper Prices', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hyper ETC Prices' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hyper ETC Prices' })).toBeVisible();
  await expect(rows).toHaveCount(40);
  expect(market.requests).toBe(3);

  await page
    .getByRole('button', { name: 'SCS Market Comparison', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Market vs Self-Generation' }),
  ).toBeVisible();
  await expect(
    page.getByText(
      'Farming time is unavailable until Farming Calculator has a positive PP/hour.',
    ),
  ).toBeVisible();
  const marketTier = page.getByRole('combobox', {
    name: 'SCS tier',
    exact: true,
  });
  await expect(marketTier).toHaveValue('3');
  await marketTier.selectOption('5');
  await expect(marketTier).toHaveValue('5');
  await page.getByRole('button', { name: 'SCS Optimizer', exact: true }).click();
  const optimizerTier = page.getByRole('combobox', {
    name: 'SCS tier',
    exact: true,
  });
  await expect(optimizerTier).toHaveValue('5');
  await optimizerTier.selectOption('2');
  await page
    .getByRole('button', { name: 'SCS Market Comparison', exact: true })
    .click();
  await expect(
    page.getByRole('combobox', { name: 'SCS tier', exact: true }),
  ).toHaveValue('2');

  await page.getByRole('button', { name: 'Ironman', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'KuroMS Ironman Tool', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('KuroMS Ironman Tool');
  await expect(page.getByRole('heading', { name: 'SCS Optimizer', level: 2 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ironman Ranking', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hyper Prices', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Bossing', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Farming Calculator', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Farming mode' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Calculate DPM', exact: true }),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'KuroMS Ironman Tool', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('KuroMS Ironman Tool');
  await expect(page).toHaveURL(/\/ironman\/farming$/);
  await expect(
    page.getByRole('heading', { name: 'Farming Location', level: 2 }),
  ).toBeVisible();
  expect(market.requests).toBe(3);
});

test('Regular Hyper prices page has no page overflow on a narrow viewport', async ({
  page,
}) => {
  await mockHyperMarket(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Regular', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await page.getByRole('button', { name: 'Hyper Prices', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/hyper-prices$/);
  await expect(page.locator('.hyper-price-row')).toHaveCount(40);
  await page
    .getByRole('button', { name: 'Show active listings for Hero Hyper 1' })
    .click();
  await expect(
    page.getByRole('table', { name: 'Hero Hyper 1 active listings' }),
  ).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.bodyWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});
