import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const bowmasterCard = {
  id: 40401,
  name: 'BuffTest',
  level: 285,
  exp: 1000,
  expToNext: 2000,
  expRemaining: 1000,
  expPercent: 50,
  maxLevel: 300,
  job: 312,
  gender: 1,
  fame: 1,
  rank: 1000,
  guildName: 'Ironman',
  mapName: 'Free Market Entrance',
  created: '2026-12-15',
  generatedAt: '2026-12-30T07:58:49.006Z',
  stats: {
    str: 4,
    dex: 1478,
    int: 4,
    luk: 4,
    maxhp: 50000,
    maxmp: 10000,
  },
  ironman: {
    mode: 2,
    deaths: 0,
    bossesKilled: 10,
    playtimeMs: 3_600_000,
    startDate: '2026-12-15',
  },
  grinding: {
    avgPerDay: null,
    etaDays: null,
    lastFullWeekExp: null,
  },
  equipment: {
    gear: [
      {
        position: -11,
        itemId: 1452000,
        name: 'Test Bow',
        slot: 'weapon',
        slotIndex: null,
        layer: 'gear',
        group: 'gear',
        cosmetic: false,
        stats: { dex: 300, watk: 500 },
        upgrades: 10,
        slotsLeft: 0,
        hammers: 2,
        itemLevel: 5,
        gems: 0,
      },
    ],
    cosmetic: [],
    pet: [],
  },
};

async function mockCard(page: import('@playwright/test').Page) {
  await page.route('https://playkuro.com/api/rankings/card/by-name/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(bowmasterCard),
    });
  });
  await page.route('https://playkuro.com/api/portrait/**', async (route) => {
    await route.fulfill({ status: 404, body: 'Portrait not available.' });
  });
}

test('Ironman Character Lookup auto-applies buffs and job attack buff with no manual controls', async ({
  page,
}) => {
  await mockCard(page);
  await page.goto('/ironman/character-lookup');
  await page.locator('input[placeholder="e.g. EclairFarron"]').fill('BuffTest');
  await page.getByRole('button', { name: 'Look up character' }).click();

  await expect(page.getByRole('heading', { name: 'Gear Audit' })).toBeVisible();
  const toolbar = page.locator('.gear-range-buff-toolbar');
  await expect(toolbar).toContainText('Automatic in Ironman');
  await expect(toolbar).toContainText('Maple / Monkey Warrior Lv 50 (+25% base)');
  await expect(toolbar).toContainText(
    'Marksmanship + Call of the Wild + Empress\'s Prayer (×1.43 Watt)',
  );
  await expect(toolbar.locator('select')).toHaveCount(0);
  await expect(toolbar.locator('input[type="checkbox"]')).toHaveCount(0);
});

test('Regular Character Lookup keeps manual range settings and shows automatic job buff', async ({
  page,
}) => {
  await mockCard(page);
  await page.goto('/regular/character-lookup');
  await page.locator('input[placeholder="e.g. EclairFarron"]').fill('BuffTest');
  await page.getByRole('button', { name: 'Look up character' }).click();

  await expect(page.getByRole('heading', { name: 'Gear Audit' })).toBeVisible();
  const toolbar = page.locator('.gear-range-buff-toolbar');
  await expect(toolbar).toContainText('Auto job buff: Marksmanship +25%');
  await expect(
    page.getByLabel('Maple Warrior or Monkey Warrior level'),
  ).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: 'Call of the Wild (+10%)' }),
  ).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: "Empress's Prayer (+4%)" }),
  ).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /Echo of Hero/ })).toHaveCount(0);
  await expect(
    toolbar.getByText('Echo of Hero +4% auto unless Call of the Wild is on'),
  ).toBeVisible();
});

test('Ironman My Character applies individual job attack buffs', async ({ page }) => {
  await page.goto('/ironman/character');
  await page.getByLabel('Base class', { exact: true }).selectOption('bowman');
  await expect(page.getByLabel('Job', { exact: true })).toHaveValue('bowmaster');
  const buffList = page.getByLabel('Active weapon attack buffs');
  await expect(buffList.locator('.watk-buff-item-name')).toHaveText([
    'Marksmanship',
    'Call of the Wild',
    "Empress's Prayer",
  ]);
  await expect(page.getByText(/automatic multiplier ×1\.43\b/)).toBeVisible();
  await expect(page.locator('.watk-buff-field input[type="checkbox"]')).toHaveCount(0);
  const usedBorder = await page
    .locator('.character-stat-field.is-used input')
    .first()
    .evaluate((element) => getComputedStyle(element).borderTopColor);
  const unusedBorder = await page
    .locator('.character-stat-field.is-unused input')
    .first()
    .evaluate((element) => getComputedStyle(element).borderTopColor);
  expect(usedBorder).not.toBe(unusedBorder);
});

test('Compare two mode shows character portraits in both side overview cards', async ({
  page,
}) => {
  const smallPortraitPng = readFileSync('public/mob-icons/1210102.png');
  const tallPortraitPng = readFileSync('public/mob-icons/9400409.png');
  await page.route('https://playkuro.com/api/rankings/card/by-name/**', async (route) => {
    const name = decodeURIComponent(route.request().url().split('/').pop() ?? '');
    const isSecond = name === 'BuffTwo';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...bowmasterCard,
        id: isSecond ? 40402 : 40401,
        name,
        equipment: {
          ...bowmasterCard.equipment,
          gear: [
            {
              ...bowmasterCard.equipment.gear[0],
              itemId: 1332130,
              name: 'Raven Horn Baselard',
              stats: { dex: 149, luk: 316, watk: 300 },
            },
          ],
        },
      }),
    });
  });
  await page.route('https://playkuro.com/api/portrait/**', async (route) => {
    const isSecond = route.request().url().includes('/40402.png');
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: isSecond ? tallPortraitPng : smallPortraitPng,
    });
  });

  await page.goto('/ironman/character-lookup');
  await page.getByRole('button', { name: 'Compare two', exact: true }).click();
  await page.getByLabel('Player 1 IGN').fill('BuffOne');
  await page.getByLabel('Player 2 IGN').fill('BuffTwo');
  await page.getByRole('button', { name: 'Compare characters' }).click();

  await expect(page.getByRole('heading', { name: 'Character Comparison' })).toBeVisible();
  const sideCards = page.locator('.character-compare-side-card');
  await expect(sideCards).toHaveCount(2);
  const portraits = sideCards.locator('.character-info-portrait');
  await expect(portraits).toHaveCount(2);
  await expect(portraits.nth(0)).toHaveAttribute(
    'src',
    'https://playkuro.com/api/portrait/40401.png?v=full',
  );
  await expect(portraits.nth(1)).toHaveAttribute(
    'src',
    'https://playkuro.com/api/portrait/40402.png?v=full',
  );
  for (let index = 0; index < 2; index += 1) {
    await expect
      .poll(() =>
        portraits
          .nth(index)
          .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
      )
      .toBe(true);
  }
  const frameHeights = await sideCards
    .locator('.character-info-portrait-frame')
    .evaluateAll((frames) => frames.map((frame) => frame.getBoundingClientRect().height));
  expect(frameHeights).toHaveLength(2);
  expect(Math.abs(frameHeights[0] - frameHeights[1])).toBeLessThan(1);
  const summaryTops = await sideCards
    .locator('.character-compare-summary-grid')
    .evaluateAll((grids) => grids.map((grid) => grid.getBoundingClientRect().top));
  expect(summaryTops).toHaveLength(2);
  expect(Math.abs(summaryTops[0] - summaryTops[1])).toBeLessThan(1);

  const primeBoxes = sideCards.locator('.character-compare-prime');
  await expect(primeBoxes).toHaveCount(2);
  await expect(sideCards.getByText('Max-range basis')).toHaveCount(0);
  await expect(sideCards.getByText('Raw gap fallback')).toHaveCount(0);
  for (let index = 0; index < 2; index += 1) {
    await expect(primeBoxes.nth(index)).toContainText('Overall Prime %');
    await expect(primeBoxes.nth(index).locator('strong')).toContainText('%');
    await expect(primeBoxes.nth(index).locator('small')).toContainText(
      'est. max range',
    );
  }
  await expect(
    sideCards.locator('.character-compare-summary-grid .stat-box').filter({
      hasText: 'Overall Prime %',
    }),
  ).toHaveCount(0);
});
