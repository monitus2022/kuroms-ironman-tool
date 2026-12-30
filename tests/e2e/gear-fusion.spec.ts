import { expect, test } from '@playwright/test';

const fusibleCard = {
  id: 30395,
  name: 'FusionTest',
  level: 292,
  exp: 48_804_214_521_798,
  expToNext: 356_109_619_712_257,
  expRemaining: 307_305_405_190_459,
  expPercent: 13.7,
  maxLevel: 300,
  job: 422,
  gender: 1,
  fame: 54,
  rank: 444,
  guildName: 'Ironman',
  mapName: 'Free Market Entrance',
  created: '2026-12-15',
  generatedAt: '2026-12-26T07:58:49.006Z',
  stats: {
    str: 4,
    dex: 4,
    int: 4,
    luk: 1478,
    maxhp: 76534,
    maxmp: 99000,
  },
  ironman: {
    mode: 2,
    deaths: 0,
    bossesKilled: 104,
    playtimeMs: 621_846_128,
    startDate: '2026-12-15',
  },
  grinding: {
    avgPerDay: 11_581_593_242_935,
    etaDays: 27,
    lastFullWeekExp: 81_071_152_700_547,
  },
  equipment: {
    gear: [
      {
        position: -11,
        itemId: 1332225,
        name: 'Fafnir Damascus',
        slot: 'weapon',
        slotIndex: null,
        layer: 'gear',
        group: 'gear',
        cosmetic: false,
        stats: { dex: 40, luk: 300, watk: 300 },
        upgrades: 13,
        slotsLeft: 0,
        hammers: 2,
        itemLevel: 9,
        gems: 0,
      },
    ],
    cosmetic: [],
    pet: [],
  },
};

test('Gear Audit shows an unfused fusible item fusion line and ranks it with suggestions', async ({
  page,
}) => {
  await page.route('https://playkuro.com/api/rankings/card/by-name/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(fusibleCard),
    });
  });
  await page.route('https://playkuro.com/api/portrait/**', async (route) => {
    await route.fulfill({ status: 404, body: 'Portrait not available.' });
  });

  await page.goto('/ironman/character-lookup');
  await page.locator('input[placeholder="e.g. EclairFarron"]').fill('FusionTest');
  await page.getByRole('button', { name: 'Look up character' }).click();

  await expect(page.getByRole('heading', { name: 'Gear Audit' })).toBeVisible();
  const table = page.locator('.gear-audit-table').first();
  const fuseRow = table.locator('.gear-audit-fuse-row');
  await expect(fuseRow).toHaveCount(1);
  await expect(fuseRow).toContainText('Fuse with Raven Horn Baselard');
  await expect(fuseRow).toContainText('+12 DEX / +32 LUK / +65 Watt');
  await expect(fuseRow).toContainText('est. max range gain');
  expect(await table.locator('tbody tr').evaluateAll((rows) =>
    rows.map((row) => row.className),
  )).toEqual(['', 'gear-audit-fuse-row']);

  const suggestionList = page.locator('.gear-suggestion-list');
  await expect(suggestionList).toContainText(
    'Fuse — Weapon: Fafnir Damascus',
  );
  await expect(suggestionList).toContainText(
    'Adds +12 DEX / +32 LUK / +65 Watt from Raven Horn Baselard',
  );

  await page.getByLabel('Sort Gear Audit by column').selectOption('rawGap');
  const sortedRows = table.locator('tbody tr');
  await expect(sortedRows).toHaveCount(2);
  await expect(sortedRows.nth(1)).toHaveClass(/gear-audit-fuse-row/);

  await page.getByRole('checkbox', { name: 'Fafnir Damascus fused' }).check();
  await expect(table.locator('.gear-audit-fuse-row')).toHaveCount(0);
  await expect(suggestionList).not.toContainText('Fuse —');
  await expect(suggestionList).toContainText('Fafnir Damascus');
});
