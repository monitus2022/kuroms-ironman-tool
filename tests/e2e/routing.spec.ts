import { expect, test } from '@playwright/test';

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

async function mockEmptyMarket(page: import('@playwright/test').Page) {
  await page.route('https://playkuro.com/api/market/owl-search', async (route) => {
    await route.fulfill(json({ success: true, source: 'game_server', total: 0, data: [] }));
  });
}

test('direct mode URLs, roots, and root redirects resolve to canonical pages', async ({
  page,
}) => {
  await mockEmptyMarket(page);

  await page.goto('/regular/hyper-prices');
  await expect(page).toHaveURL(/\/regular\/hyper-prices$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hyper ETC Prices' })).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem('kuroms-tool-site-mode')),
  ).toBe('regular');

  await page.goto('/regular');
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Optimizer', level: 2 }),
  ).toBeVisible();

  await page.goto('/ironman');
  await expect(page).toHaveURL(/\/ironman\/scs$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Ironman Tool', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'SCS Optimizer', level: 2 })).toBeVisible();

  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Toolkit', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KuroMS Ironman Tool', level: 1 })).toBeVisible();

  await page.goto('/regular/scs-market');
  await expect(page).toHaveURL(/\/regular\/scs-market$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();

  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Toolkit', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();

  const homeLinks = page.locator('.home-link-grid a');
  await expect(homeLinks.filter({ hasText: 'KuroMS Website' })).toHaveAttribute(
    'href',
    'https://playkuro.com/',
  );
  await expect(homeLinks.filter({ hasText: 'KuroMS Database' })).toHaveAttribute(
    'href',
    'https://playkuro.com/database/',
  );
  await page.getByRole('button', { name: 'Open SCS Optimizer' }).click();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Optimizer', level: 2 }),
  ).toBeVisible();
});

test('mode switch, tabs, reload, and browser history keep URLs in sync', async ({
  page,
}) => {
  await mockEmptyMarket(page);
  await page.goto('/ironman/scs');
  await expect(page.getByRole('heading', { name: 'SCS Optimizer', level: 2 })).toBeVisible();
  await expect(page).toHaveURL(/\/ironman\/scs$/);

  await page.getByRole('button', { name: 'Farming Calculator', exact: true }).click();
  await expect(page).toHaveURL(/\/ironman\/farming$/);
  await expect(
    page.getByRole('heading', { name: 'Farming Location', level: 2 }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'My Character', exact: true }).click();
  await expect(page).toHaveURL(/\/ironman\/character$/);
  await expect(page.getByRole('heading', { name: 'Character', level: 2 })).toBeVisible();

  await page.getByRole('button', { name: 'Regular', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Optimizer', level: 2 }),
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'SCS Market Comparison', exact: true })
    .click();
  await expect(page).toHaveURL(/\/regular\/scs-market$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'SCS Optimizer', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await expect(page.getByRole('heading', { name: 'SCS Optimizer', level: 2 })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/regular\/scs-market$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Optimizer', level: 2 }),
  ).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL(/\/regular\/scs-market$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/\/regular\/scs-market$/);
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();
});

test('invalid or cross-mode nested routes redirect to the home page', async ({
  page,
}) => {
  await mockEmptyMarket(page);

  await page.goto('/regular/boss');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Toolkit', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();

  await page.goto('/ironman/boss');
  await expect(page).toHaveURL(/\/ironman\/bossing$/);
  await expect(page.getByRole('heading', { name: 'Boss', exact: true })).toBeVisible();

  await page.goto('/ironman/hyper-prices');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Ironman Tool', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KuroMS Toolkit', level: 2 })).toBeVisible();

  await page.goto('/unknown/path');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'KuroMS Toolkit', level: 2 })).toBeVisible();

  await page.goto('/ironman/farming/');
  await expect(page).toHaveURL(/\/ironman\/farming$/);
  await expect(
    page.getByRole('heading', { name: 'Farming Location', level: 2 }),
  ).toBeVisible();
});
