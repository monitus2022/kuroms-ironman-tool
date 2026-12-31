import { expect, test } from '@playwright/test';

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

function rawPlayer(overrides: Record<string, unknown>) {
  return {
    id: 1,
    name: 'Player',
    level: 280,
    exp: 1000,
    expPercent: 50,
    job: 422,
    fame: 0,
    guildName: null,
    ironman_mode: 0,
    ironman_deaths: 0,
    ironman_bosses_killed: 0,
    ironman_playtime: 0,
    ironman_start_date: null,
    quests_completed: 0,
    ...overrides,
  };
}

test('Regular mode shows combined Regular, Hardcore, and Fallen player rankings without Group Ironman', async ({
  page,
}) => {
  const requested: string[] = [];
  await page.route('https://playkuro.com/api/rankings**', async (route) => {
    const url = new URL(route.request().url());
    requested.push(url.search);
    if (url.pathname !== '/api/rankings') {
      await route.fulfill(json({ groups: [], members: [], pagination: {} }));
      return;
    }
    const mode = url.searchParams.get('mode');
    const limit = Number(url.searchParams.get('limit'));
    if (mode === 'normal') {
      expect(limit).toBe(1000);
      await route.fulfill(
        json({
          players: [
            rawPlayer({ id: 1, name: 'RegOne', level: 291, exp: 300, ironman_mode: 0 }),
            rawPlayer({ id: 2, name: 'RegTwo', level: 285, exp: 200, ironman_mode: 0 }),
            rawPlayer({ id: 3, name: 'RegLow', level: 279, exp: 100, ironman_mode: 0 }),
          ],
          pagination: { page: 1, limit: 1000, totalItems: 3, totalPages: 1 },
        }),
      );
      return;
    }
    if (mode === 'hardcore') {
      await route.fulfill(
        json({
          players: [
            rawPlayer({ id: 10, name: 'HardOne', level: 288, exp: 250, ironman_mode: 2, ironman_playtime: 3600000 }),
            rawPlayer({ id: 11, name: 'HardLow', level: 279, exp: 100, ironman_mode: 2 }),
          ],
          pagination: { page: 1, limit: 250, totalItems: 2, totalPages: 1 },
        }),
      );
      return;
    }
    if (mode === 'hardcore-fallen') {
      await route.fulfill(
        json({
          players: [
            rawPlayer({ id: 20, name: 'FallenOne', level: 283, exp: 150, ironman_mode: 1 }),
          ],
          pagination: { page: 1, limit: 250, totalItems: 1, totalPages: 1 },
        }),
      );
      return;
    }
    await route.fulfill(json({ players: [], pagination: { page: 1, limit: 250, totalItems: 0, totalPages: 0 } }));
  });

  await page.goto('/regular/rankings');
  await expect(page).toHaveURL(/\/regular\/rankings$/);
  await expect(page.getByRole('heading', { name: 'Player Ranking', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'KuroMS Regular Tool', level: 1 })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Player rankings' })).toBeVisible();

  const rows = page.locator('.rankings-table tbody tr');
  await expect(rows).toHaveCount(4);
  await expect(rows.filter({ hasText: 'RegLow' })).toHaveCount(0);
  await expect(rows.filter({ hasText: 'HardLow' })).toHaveCount(0);

  await expect(
    page.getByRole('columnheader', { name: 'Playtime' }),
  ).toHaveCount(0);

  const regRow = rows.filter({ hasText: 'RegOne' });
  await expect(regRow).toContainText('Regular');
  await expect(
    regRow.getByRole('button', { name: 'Look up RegOne in Character Lookup' }),
  ).toBeVisible();
  const hardRow = rows.filter({ hasText: 'HardOne' });
  await expect(hardRow).toContainText('Hardcore');
  const fallenRow = rows.filter({ hasText: 'FallenOne' });
  await expect(fallenRow).toContainText('Fallen');

  await expect(page.locator('.rankings-summary')).toContainText(
    '4 matching out of 4 Lv 280+ players',
  );
  await page.getByRole('button', { name: 'Lv 291+', exact: true }).click();
  await expect(page.locator('.rankings-summary')).toContainText(
    '1 matching out of 4 Lv 280+ players',
  );
  await page.getByRole('button', { name: 'Lv 280+', exact: true }).click();
  await expect(page.locator('.rankings-meta')).toContainText(
    '2 Regular · 1 Hardcore · 1 Fallen',
  );
  for (const status of ['All', 'Regular', 'Hardcore', 'Fallen']) {
    await expect(
      page.locator('.rankings-status-buttons').first().getByRole('button', { name: status, exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'Group Ironman', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Include Group Ironman/ })).toHaveCount(0);
  expect(requested.some((query) => query.includes('group'))).toBe(false);

  const statusGroup = page.locator('.rankings-status-buttons').first();
  await statusGroup.getByRole('button', { name: 'Regular', exact: true }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: 'HardOne' })).toHaveCount(0);
  await statusGroup.getByRole('button', { name: 'Hardcore', exact: true }).click();
  await expect(rows).toHaveCount(1);
  await statusGroup.getByRole('button', { name: 'Fallen', exact: true }).click();
  await expect(rows).toHaveCount(1);
  await statusGroup.getByRole('button', { name: 'All', exact: true }).click();
  await expect(rows).toHaveCount(4);

  await page.getByRole('button', { name: /View infographics/ }).click();
  await expect(page.getByRole('heading', { name: 'Player Infographics', level: 2 })).toBeVisible();
  await expect(page.locator('.rankings-infographic-stats')).toContainText('Regular');
  await expect(page.locator('.rankings-infographic-stats')).toContainText('Hardcore');
  await expect(page.locator('.rankings-infographic-stats')).toContainText('Fallen');
  await expect(page.locator('.rankings-infographic-stats')).not.toContainText('Group Ironman');
});

test('Player Infographics groups guilds under 1% into Other', async ({ page }) => {
  const players = [
    ...Array.from({ length: 196 }, (_, index) =>
      rawPlayer({ id: index + 1, name: `Big${index + 1}`, guildName: 'BigGuild' }),
    ),
    ...Array.from({ length: 2 }, (_, index) =>
      rawPlayer({ id: 500 + index, name: `Exact${index + 1}`, guildName: 'ExactGuild' }),
    ),
    rawPlayer({ id: 601, name: 'TinyOne', guildName: 'TinyGuildA' }),
    rawPlayer({ id: 602, name: 'TinyTwo', guildName: 'TinyGuildB' }),
  ];
  await page.route('https://playkuro.com/api/rankings**', async (route) => {
    const url = new URL(route.request().url());
    const mode = url.searchParams.get('mode');
    await route.fulfill(
      json({
        players: mode === 'normal' ? players : [],
        pagination: {
          page: 1,
          limit: mode === 'normal' ? 1000 : 250,
          totalItems: mode === 'normal' ? players.length : 0,
          totalPages: mode === 'normal' ? 1 : 0,
        },
      }),
    );
  });

  await page.goto('/regular/rankings');
  await expect(page.getByRole('heading', { name: 'Player Ranking', level: 2 })).toBeVisible();
  await page.getByRole('button', { name: /View infographics/ }).click();
  const guildCard = page
    .locator('.rankings-chart-card')
    .filter({ has: page.getByRole('heading', { name: 'Guild distribution' }) });
  await expect(guildCard).toContainText('BigGuild');
  await expect(guildCard).toContainText('ExactGuild');
  await expect(guildCard).toContainText('guilds under 1% grouped as Other');
  await expect(guildCard).not.toContainText('TinyGuildA');
  await expect(guildCard).not.toContainText('TinyGuildB');
  const otherRow = guildCard
    .locator('.rankings-chart-row')
    .filter({ has: page.locator('.rankings-chart-label', { hasText: /^Other$/ }) });
  await expect(otherRow).toContainText('2');
  await expect(otherRow).toContainText('1%');
});
