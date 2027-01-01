import { expect, test } from '@playwright/test';

const soloHardcore = {
  id: 1,
  name: 'SoloOne',
  level: 290,
  exp: 500,
  expPercent: 40,
  job: 422,
  fame: 1,
  guildName: 'GuildA',
  ironman_mode: 2,
  ironman_deaths: 0,
  ironman_bosses_killed: 5,
  ironman_playtime: 3_600_000,
  ironman_start_date: null,
  quests_completed: 2,
};
const soloFallen = {
  ...soloHardcore,
  id: 2,
  name: 'FallenOne',
  level: 288,
  exp: 300,
  expPercent: 12,
  job: 112,
  guildName: '',
};

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

test('Rankings keeps Group Ironman off by default, loads on toggle, and shows group details', async ({
  page,
}) => {
  let groupRequests = 0;
  await page.route('https://playkuro.com/api/rankings**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/rankings/group-ironman') {
      groupRequests += 1;
      await route.fulfill(
        json({
          groups: [
            {
              id: 10,
              group_name: 'Team A',
              member_count: 1,
              total_level: 292,
              average_level: '292.0000',
              leader_name: 'GroupOne',
            },
          ],
          pagination: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
        }),
      );
      return;
    }
    if (url.pathname === '/api/rankings/group/10') {
      await route.fulfill(
        json({
          group: {
            id: 10,
            group_name: 'Team A',
            leader_id: 501,
            member_count: 1,
            total_level: 292,
            average_level: '292.0000',
            highest_level: 292,
            lowest_level: 292,
            days_active: 3,
            total_bosses_killed: 11,
            total_deaths: 0,
            avg_playtime: 7_200_000,
          },
          members: [
            {
              id: 501,
              name: 'GroupOne',
              job: 422,
              level: 292,
              exp: 800,
              expPercent: 55,
              ironman_bosses_killed: 11,
              ironman_deaths: 0,
              ironman_playtime: 7_200_000,
              ironman_start_date: null,
              is_leader: 1,
            },
          ],
          achievements: [],
        }),
      );
      return;
    }
    const mode = url.searchParams.get('mode');
    await route.fulfill(
      json({
        players: mode === 'hardcore-fallen' ? [soloFallen] : [soloHardcore],
        pagination: { page: 1, limit: 250, totalItems: 1, totalPages: 1 },
      }),
    );
  });

  await page.goto('/ironman/scs');
  await page.getByRole('button', { name: 'Ironman Ranking', exact: true }).click();
  await expect(page.getByText('SoloOne')).toBeVisible();
  await expect(page.getByText('GroupOne')).toHaveCount(0);
  expect(groupRequests).toBe(0);

  const toggle = page.getByRole('button', { name: /^Include Group Ironman/ });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Group Ironman', exact: true })).toHaveCount(0);
  await expect(page.locator('.rankings-table tbody tr')).toHaveCount(2);
  await expect(page.locator('.rankings-summary')).toContainText(
    '2 matching out of 2 Lv 280+ Ironmen',
  );

  await page.getByRole('button', { name: 'Lv 291+', exact: true }).click();
  await expect(page.locator('.rankings-summary')).toContainText(
    '0 matching out of 2 Lv 280+ Ironmen',
  );
  await page.getByRole('button', { name: /View infographics/ }).click();
  await expect(page.locator('.rankings-summary')).toContainText(
    '0 matching out of 2 Lv 280+ Ironmen',
  );
  await page.getByRole('button', { name: /Back to leaderboard/ }).click();
  await page.getByRole('button', { name: 'Lv 280+', exact: true }).click();

  await toggle.click();
  await expect(page.getByText('GroupOne')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(groupRequests).toBe(1);
  await expect(page.locator('.rankings-table tbody tr')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Group Ironman', exact: true })).toBeVisible();

  const groupRow = page.locator('.rankings-table tbody tr').filter({ hasText: 'GroupOne' });
  await expect(groupRow.getByRole('button', { name: /Look up/ })).toHaveCount(0);
  const groupNameButton = groupRow.getByRole('button', {
    name: 'Show Ironman group details for Team A',
  });
  await expect(groupNameButton).toHaveCSS('font-style', 'italic');
  await groupNameButton.click();

  const dialog = page.getByRole('dialog', { name: 'Team A Ironman group details' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Leader');
  await expect(dialog).toContainText('11');
  await expect(dialog.getByRole('columnheader', { name: 'IGN' })).toBeVisible();
  await expect(dialog.getByRole('columnheader', { name: 'Level' })).toBeVisible();
  const memberRow = dialog.locator('tbody tr').filter({ hasText: 'GroupOne' });
  await expect(memberRow).toContainText('292');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: /View infographics/ }).click();
  await expect(page.getByRole('heading', { name: 'Ironman Infographics' })).toBeVisible();
  const guildCard = page
    .locator('.rankings-chart-card')
    .filter({ has: page.getByRole('heading', { name: 'Guild distribution' }) });
  await expect(guildCard).toContainText('GuildA');
  await expect(guildCard).toContainText('No guild');
  await expect(guildCard).not.toContainText('Team A');
  await page.getByRole('button', { name: /Back to leaderboard/ }).click();

  await page.getByRole('button', { name: 'Group Ironman', exact: true }).click();
  await expect(page.getByText('SoloOne')).toHaveCount(0);
  await expect(page.getByText('GroupOne')).toBeVisible();

  await page.getByRole('button', { name: /View infographics/ }).click();
  await expect(page.getByText('No solo guild data for the current filters.')).toBeVisible();
});

test('Rankings solo-only load makes zero group requests', async ({ page }) => {
  const requested: string[] = [];
  await page.route('https://playkuro.com/api/rankings**', async (route) => {
    const url = new URL(route.request().url());
    requested.push(url.pathname);
    const mode = url.searchParams.get('mode');
    await route.fulfill(
      json({
        players: mode === 'hardcore-fallen' ? [] : [soloHardcore],
        pagination: { page: 1, limit: 250, totalItems: 1, totalPages: 1 },
      }),
    );
  });

  await page.goto('/ironman/scs');
  await page.getByRole('button', { name: 'Ironman Ranking', exact: true }).click();
  await expect(page.getByText('SoloOne')).toBeVisible();
  expect(requested.some((path) => path.includes('group'))).toBe(false);
  expect([...new Set(requested)]).toEqual(['/api/rankings']);
  expect(requested.length).toBeGreaterThanOrEqual(2);
});
