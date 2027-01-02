import { expect, test, type Locator } from '@playwright/test';

async function expectImageLoaded(locator: Locator) {
  await expect
    .poll(() => locator.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
}

const minimalCharacterCard = {
  id: 30395,
  name: 'EclairFarron',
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
  history: {
    bosses: [
      {
        type: 'CYGNUS',
        clears: 4,
        firstClear: '2026-12-19',
        lastClear: '2027-01-01',
        bestMs: 33827,
      },
      {
        type: 'ARKARIUM',
        clears: 2,
        firstClear: '2026-12-19',
        lastClear: '2026-12-26',
        bestMs: 108604,
      },
      {
        type: 'MAGNUS_HARD',
        clears: 2,
        firstClear: '2026-12-19',
        lastClear: '2026-12-26',
        bestMs: 429228,
      },
    ],
  },
  equipment: {
    gear: [
      {
        position: -11,
        itemId: 1332130,
        name: 'Raven Horn Baselard',
        slot: 'weapon',
        slotIndex: null,
        layer: 'gear',
        group: 'gear',
        cosmetic: false,
        stats: { str: 32, luk: 148, watk: 316, matk: 30 },
        upgrades: 13,
        slotsLeft: 0,
        hammers: 2,
        itemLevel: 8,
        gems: 0,
      },
      {
        position: -10,
        itemId: 1092088,
        name: 'Empress Thief Shield',
        slot: 'shield',
        slotIndex: null,
        layer: 'gear',
        group: 'gear',
        cosmetic: false,
        stats: { dex: 149, luk: 149, watk: 159 },
        upgrades: 13,
        slotsLeft: 2,
        hammers: 2,
        itemLevel: 7,
        gems: 0,
      },
      {
        position: -9,
        itemId: 1099015,
        name: 'Ruin Force Shield',
        slot: 'shield',
        slotIndex: null,
        layer: 'gear',
        group: 'gear',
        cosmetic: false,
        stats: { str: 160, dex: 160, int: 160, luk: 160, watk: 160, matk: 160 },
        upgrades: 0,
        slotsLeft: 0,
        hammers: 0,
        itemLevel: 10,
        gems: 0,
      },
    ],
    cosmetic: [
      {
        position: -181,
        itemId: 1802653,
        name: 'Luna Crystal Key',
        slot: 'petEquip',
        slotIndex: null,
        layer: 'cover',
        group: 'cosmetic',
        cosmetic: true,
        stats: { watk: 10, matk: 10 },
        upgrades: 0,
        slotsLeft: 8,
        hammers: 0,
        itemLevel: 1,
        gems: 0,
      },
    ],
    pet: [
      {
        position: -14,
        itemId: 1802653,
        name: 'Luna Crystal Key',
        slot: 'petEquip',
        slotIndex: 1,
        layer: 'pet',
        group: 'pet',
        cosmetic: false,
        stats: { str: 29, dex: 31, int: 28, luk: 20, watk: 40, matk: 35 },
        upgrades: 3,
        slotsLeft: 5,
        hammers: 0,
        itemLevel: 1,
        gems: 0,
      },
    ],
  },
};

test('navigates main tabs, guides, themed dialogs, and patch notes', async ({ page }) => {
  await page.goto('/ironman/scs');
  await expect(page.getByRole('heading', { name: 'SCS Optimizer', level: 2 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Quick Roll Calculator' })).toBeVisible();
  for (const name of [
    'Home',
    'SCS Optimizer',
    'Farming Calculator',
    'Bossing',
    'Character Lookup',
    'Ironman Ranking',
    'Guides',
    'My Character',
  ]) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'For Regulars', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'My Character', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Character', level: 2 })).toBeVisible();
  await expect(page.getByText('Essential stats', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Job', { exact: true })).toHaveValue('shadower');
  await expect(page.getByLabel('Active weapon attack buffs')).toContainText(
    'Call of the Wild',
  );
  await expect(page.getByLabel('Active weapon attack buffs')).toContainText(
    "Empress's Prayer",
  );
  await expect(page.getByText('Echo of Hero', { exact: true })).toHaveCount(0);
  await expect(page.locator('.watk-buff-field input[type="checkbox"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Damage bonuses' })).toBeVisible();
  await expect(page.getByText(/Optional — required only for Calculate DPM/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Quick Range Calculator' })).toBeVisible();
  const myCharacterOrder = await page
    .locator('.range-quick-calculator-card, .my-character-optional-heading')
    .evaluateAll((elements) =>
      elements.map((element) =>
        element.classList.contains('range-quick-calculator-card')
          ? 'range'
          : 'bonuses',
      ),
    );
  expect(myCharacterOrder).toEqual(['range', 'bonuses']);

  await page.getByRole('button', { name: 'Quick Start', exact: true }).click();
  const quickStartDialog = page.getByRole('dialog', { name: 'Quick Start Guide' });
  await expect(quickStartDialog).toBeVisible();
  await expect(quickStartDialog).not.toContainText('For Regulars');
  await page.getByRole('button', { name: 'Close user guide' }).click();
  await expect(quickStartDialog).toBeHidden();

  await page.getByRole('button', { name: 'Guides', exact: true }).hover();
  await expect(page.getByRole('menu', { name: 'Guides' })).toBeVisible();
  await page.getByRole('menuitem', { name: /How the math works/ }).click();
  const mathDialog = page.getByRole('dialog', { name: 'How the calculations work' });
  await expect(mathDialog).toBeVisible();
  await page.getByRole('button', { name: 'Close calculation details' }).click();
  await expect(mathDialog).toBeHidden();

  await page.getByRole('button', { name: /Patch notes/ }).click();
  const notesDialog = page.getByRole('dialog', { name: 'Patch Notes' });
  await expect(notesDialog).toBeVisible();
  await expect(notesDialog).toContainText('v3.4.6');
  await expect(notesDialog).toContainText('2026-12-30');
  await page.getByRole('button', { name: 'Close patch notes' }).click();
  await expect(notesDialog).toBeHidden();

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('SCS Step 0 onboarding saves once and disappears', async ({ page }) => {
  await page.goto('/ironman/scs');
  const step0 = page.locator('.scs-step').filter({ hasText: 'Step 0' });
  await expect(step0).toBeVisible();
  const card = page.locator('.character-onboarding-card');
  await expect(card.getByLabel('Job', { exact: true })).toHaveValue('shadower');
  await card
    .locator('label.field')
    .filter({ hasText: 'LUK (main, required)' })
    .locator('input')
    .fill('1000');
  await card
    .locator('label.field')
    .filter({ hasText: 'Weapon attack (final panel, required)' })
    .locator('input')
    .fill('100');
  await card
    .locator('label.field')
    .filter({ hasText: 'Mastery % (required)' })
    .locator('input')
    .fill('50');
  await card
    .locator('label.field')
    .filter({ hasText: 'Crit rate % (required)' })
    .locator('input')
    .fill('90');
  await card
    .locator('label.field')
    .filter({ hasText: 'Crit damage % (required)' })
    .locator('input')
    .fill('85');
  await page.getByRole('button', { name: 'Save character & continue' }).click();
  await expect(step0).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Saved character summary' }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator('.scs-step').filter({ hasText: 'Step 0' })).toHaveCount(0);
});

test('Magician SCS Optimizer and SCS Market use Spell Power', async ({ page }) => {
  await page.goto('/ironman/scs');
  const card = page.locator('.character-onboarding-card');
  await card.getByLabel('Base class', { exact: true }).selectOption('magician');
  await expect(card.getByLabel('Job', { exact: true })).toHaveValue('fp-arch-mage');
  await card.getByLabel('Job', { exact: true }).selectOption('blaze-wizard');
  await card
    .locator('label.field')
    .filter({ hasText: 'INT (main, required)' })
    .locator('input')
    .fill('9995');
  await card
    .locator('label.field')
    .filter({ hasText: 'Magic attack (Matt) (final panel, required)' })
    .locator('input')
    .fill('100');
  await expect(
    card.locator('label.field').filter({ hasText: 'Mastery % (required)' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Save character & continue' }).click();
  await expect(page.locator('.scs-step').filter({ hasText: 'Step 0' })).toHaveCount(0);

  await expect(page.getByRole('heading', { name: 'Matt-to-INT Reference' })).toBeVisible();
  const ratioTiers = page.locator('.scs-ratio-tier');
  await expect(ratioTiers).toHaveCount(2);
  await expect(ratioTiers.nth(0)).toContainText('INT below 10,000');
  await expect(ratioTiers.nth(0)).toContainText('1 SCS Matt ≈ 5.89 INT');
  await expect(ratioTiers.nth(0)).toContainText('Current');
  await expect(ratioTiers.nth(1)).toContainText('INT 10,000 or higher');
  await expect(ratioTiers.nth(1)).toContainText('1 SCS Matt ≈ 2.95 INT');
  await expect(ratioTiers.nth(1)).not.toContainText('Current');
  await expect(page.locator('.scs-quick-roll-hero')).toContainText('+80 (+0.76%)');
  await expect(page.locator('.scs-quick-roll-hero')).toContainText('spell power');
  await expect(
    page.getByRole('button', { name: 'Spell Power increase', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Range increase', exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('.scs-impact-card')).toContainText(
    'Farming and boss DPM impact are unavailable for Magician',
  );

  await page.getByRole('button', { name: 'Show Deep Dive' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Scroll Combinations Ranked by Spell Power Increase',
    }),
  ).toBeVisible();
  await expect(page.locator('.roll-checker-card')).toContainText('Spell Power');

  await page.getByRole('button', { name: 'Regular', exact: true }).click();
  await expect(page).toHaveURL(/\/regular\/scs$/);
  await page
    .getByRole('button', { name: 'SCS Market Comparison', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'SCS Market Comparison', level: 2 }),
  ).toBeVisible();
  const marketCard = page.locator('.scs-market-card');
  await expect(marketCard).toContainText('spell power gain');
  await expect(marketCard.getByRole('option', { name: '+9 Matt', exact: true })).toHaveCount(1);
  await expect(marketCard).not.toContainText('Watt');
});

test('Legion bonus input updates, displays, persists, and survives reload', async ({ page }) => {
  await page.goto('/ironman/scs');
  await page.getByRole('button', { name: 'My Character', exact: true }).click();
  const legionInput = page.getByLabel('Wild Hunter Legion Final Damage level');
  await expect(legionInput).toHaveValue('0');
  await legionInput.fill('5');
  const row = page.locator('.level-bonus-row').filter({ hasText: 'Wild Hunter Final Damage' });
  await expect(row.locator('output')).toHaveText('5%');

  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem('kuroms-ironman-tool-state-v18');
    return raw ? JSON.parse(raw).bonuses?.legionWildHunterFinalDamageLevel : null;
  });
  expect(stored).toBe(5);

  await page.reload();
  await page.getByRole('button', { name: 'My Character', exact: true }).click();
  await expect(page.getByLabel('Wild Hunter Legion Final Damage level')).toHaveValue('5');
});

test('Farming scales Hyper ETC drops by job variants and keeps ETC rate', async ({ page }) => {
  await page.goto('/ironman/scs');
  await page.getByRole('button', { name: 'Farming Calculator', exact: true }).click();
  await page.getByRole('button', { name: 'Let me input my DPM', exact: true }).click();
  await page.getByLabel('Manual DPM (from game)').fill('5000000000');
  await page
    .locator('.farming-location-card select')
    .selectOption({ label: 'Leafre in Flames — Corrupted Wyvern' });
  const mobIcon = page.locator('.farming-location-card .mob-select-icon');
  await expect(mobIcon).toBeVisible();
  await expect(mobIcon).toHaveAttribute('src', '/mob-icons/8220016.png');
  await expectImageLoaded(mobIcon);

  const fragmentDrop = page
    .locator('.farming-location-card .drop-row')
    .filter({ hasText: 'Fragment of Disgrace' });
  const fragmentIcon = fragmentDrop.locator('.etc-item-icon');
  await expect(fragmentIcon).toHaveAttribute('src', '/etc-icons/4038000.png');
  await expectImageLoaded(fragmentIcon);
  const hyperDrop = page
    .locator('.farming-location-card .drop-row')
    .filter({ hasText: 'Hyper 1' });
  const hyperIcon = hyperDrop.locator('.etc-item-icon');
  await expect(hyperIcon).toHaveAttribute('src', '/etc-icons/hyper.svg');
  await expectImageLoaded(hyperIcon);

  const mobIconBox = await mobIcon.boundingBox();
  const farmingCardBox = await page.locator('.farming-location-card').boundingBox();
  const mobSelectBox = await page.locator('.farming-location-card select').first().boundingBox();
  const mobHpBox = await page.locator('.farming-mob-hp .stat-box').boundingBox();
  expect(mobIconBox).not.toBeNull();
  expect(farmingCardBox).not.toBeNull();
  expect(mobSelectBox).not.toBeNull();
  expect(mobHpBox).not.toBeNull();
  expect(mobIconBox!.y + mobIconBox!.height).toBeLessThanOrEqual(mobSelectBox!.y);
  expect(
    Math.abs(
      mobIconBox!.x + mobIconBox!.width / 2 - (farmingCardBox!.x + farmingCardBox!.width / 2),
    ),
  ).toBeLessThan(2);
  expect(mobIconBox!.width).toBeGreaterThanOrEqual(90);
  expect(mobHpBox!.x).toBeGreaterThanOrEqual(mobSelectBox!.x + mobSelectBox!.width);
  expect(
    Math.abs(
      mobHpBox!.y + mobHpBox!.height - (mobSelectBox!.y + mobSelectBox!.height),
    ),
  ).toBeLessThan(8);
  const etcYieldBox = await page
    .locator('.farming-location-card .etc-yield-box')
    .boundingBox();
  expect(etcYieldBox).not.toBeNull();
  expect(Math.abs(mobHpBox!.width - etcYieldBox!.width)).toBeLessThan(2);

  const fragmentBox = await fragmentDrop.boundingBox();
  const hyperBox = await hyperDrop.boundingBox();
  expect(fragmentBox).not.toBeNull();
  expect(hyperBox).not.toBeNull();
  expect(Math.abs(fragmentBox!.y - hyperBox!.y)).toBeLessThan(2);
  expect(fragmentBox!.width).toBeGreaterThan(180);
  expect(hyperBox!.width).toBeGreaterThan(180);
  expect(await fragmentIcon.evaluate((img: HTMLImageElement) => img.getBoundingClientRect().width)).toBeGreaterThanOrEqual(32);

  await page
    .locator('.farming-location-card select')
    .selectOption({ label: 'Custom mob' });
  await expect(mobIcon).toHaveAttribute('src', '/mob-icons/1210102.png');
  await expectImageLoaded(mobIcon);
  await expect(page.locator('.farming-location-card .etc-item-icon')).toHaveCount(0);
  await page
    .locator('.farming-location-card select')
    .selectOption({ label: 'Leafre in Flames — Corrupted Wyvern' });

  const hyperInput = page
    .locator('.farming-location-card label.field')
    .filter({ hasText: 'Hyper ETC job variants' })
    .locator('input');
  await expect(hyperInput).toHaveValue('1');
  const hyperRow = () =>
    page.locator('table tbody tr').filter({ hasText: /^Hyper 1/ });
  const valueAt = async () => {
    const text = await hyperRow().locator('td').last().innerText();
    return Number(text.replace(/,/g, ''));
  };
  const oneJob = await valueAt();
  expect(oneJob).toBeGreaterThan(0);

  await hyperInput.fill('30');
  await expect
    .poll(async () => Math.round((await valueAt()) / oneJob))
    .toBe(30);

  await page
    .locator('.farming-location-card select')
    .selectOption({ label: 'Phantom Forest — Corrupted Master' });
  const coinDrop = page
    .locator('.farming-location-card .drop-row')
    .filter({ hasText: 'Raven Ninja Coin' });
  await expect(coinDrop.locator('.etc-item-icon')).toHaveAttribute('src', '/etc-icons/4038005.png');
  await page.locator('.target-panel select').first().selectOption('etc');
  const targetSelect = page.locator('.etc-select-control');
  await expect(targetSelect.locator('select')).toHaveValue('0');
  const targetIcon = targetSelect.locator('.etc-item-icon');
  await expect(targetIcon).toHaveAttribute('src', '/etc-icons/4038005.png');
  await expectImageLoaded(targetIcon);
  await targetSelect.locator('select').selectOption({ label: 'Hyper 2' });
  await expect(targetSelect.locator('.etc-item-icon')).toHaveAttribute(
    'src',
    '/etc-icons/hyper.svg',
  );

  await page.getByRole('button', { name: 'Let me input KPM', exact: true }).click();
  const kpmInput = page.getByLabel('Kills per minute (KPM)');
  await expect(kpmInput).toBeVisible();
  await expect(kpmInput).toHaveValue('');
  await expect(page.locator('.manual-dpm-panel')).toContainText('Kuro Widget');
  await expect(page.locator('.manual-dpm-panel')).toContainText(
    'F9 to toggle on',
  );
  await expect(page.locator('.manual-dpm-panel')).toContainText('Start tracking');
  await kpmInput.fill('120');
  const resultsCard = page.locator('.results-card').first();
  await expect(resultsCard).toContainText('Manual KPM');
  await expect(resultsCard).toContainText('Kills / min (manual KPM)');
  await expect(resultsCard).toContainText(/Kills \/ min \(manual KPM\)\s*120/);
  await expect(resultsCard).toContainText('7,200');
});

test('SCS Deep Dive and Boss manual DPM smoke paths render', async ({ page }) => {
  await page.goto('/ironman/scs');
  await expect(page.getByRole('heading', { name: 'Batch SCS Planner' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Scroll Outcome Matrix' })).toBeVisible();
  await expect(page.locator('.scs-outcome-cell.accepted-rank')).toHaveCount(10);
  await expect(page.locator('.scs-outcome-cell.batch-byproduct')).not.toHaveCount(0);
  await expect(
    page.locator('.scs-batch-topn-field'),
  ).toContainText('Manual');
  await expect(
    page.locator('.scs-batch-topn-field'),
  ).toContainText('Recommended');
  await expect(
    page.locator('.scs-generator-filter-result'),
  ).toContainText('Final filter');
  await expect(
    page.locator('.scs-batch-topn-recommended'),
  ).toContainText('Recommended - based on PP budget');
  await expect(
    page.locator('.scs-batch-matrix-summary .stat-box'),
  ).toHaveCount(4);
  const impactPolicyBox = page.locator('.scs-impact-policy-box');
  await expect(impactPolicyBox).toContainText('Policy from Batch Planner');
  await expect(impactPolicyBox).toContainText('Top 10 by range gain');
  await page.getByLabel('PP budget available').fill('1000000');
  const selectionLine = page.locator('.scs-batch-selection-line');
  await expect(selectionLine).toContainText('Top 10');
  await expect(selectionLine).toContainText('660,000 PP');
  await expect(selectionLine).toContainText('94.92%');
  await expect(page.getByRole('heading', { name: /Select path: Loose vs Strict/ })).toBeVisible();
  await page.getByRole('button', { name: /^Strict · Threshold filter/ }).click();
  await expect(page.locator('.scs-outcome-cell.batch-byproduct')).toHaveCount(0);
  await expect(page.locator('.scs-outcome-cell.accepted-value')).toHaveCount(10);
  await expect(selectionLine).toContainText('Strict +16/+9');
  await expect(selectionLine).toContainText('660,000 PP');
  await page.getByLabel('Minimum main stat', { exact: true }).selectOption('17');
  await expect(selectionLine).toContainText('Strict +17/+9');
  await expect(selectionLine).toContainText('825,000 PP');
  await expect(impactPolicyBox).toContainText('Strict threshold +17/+9 or better');

  await page.getByRole('button', { name: 'Show Deep Dive' }).click();
  await expect(page.getByRole('heading', { name: 'Scroll Outcomes' })).toBeVisible();
  await expect(
    page.locator('.scs-advanced-policy-collapsible > summary'),
  ).toContainText('Advanced Policy Explorer');
  await expect(page.getByRole('heading', { name: 'Compare Two Thresholds' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Active Thresholds' })).toBeVisible();

  await page.getByRole('button', { name: 'Bossing', exact: true }).click();
  await expect(page).toHaveURL(/\/ironman\/bossing$/);
  const bossIcon = page.locator('.boss-icon-banner .mob-select-icon');
  await expect(bossIcon).toHaveAttribute('src', '/mob-icons/1210102.png');
  await expectImageLoaded(bossIcon);
  const bossIconBox = await bossIcon.boundingBox();
  expect(bossIconBox).not.toBeNull();
  expect(bossIconBox!.width).toBeGreaterThanOrEqual(200);
  const bossCardBox = await page
    .locator('.card')
    .filter({ has: page.getByRole('heading', { name: 'Boss', exact: true }) })
    .boundingBox();
  expect(bossCardBox).not.toBeNull();
  expect(
    Math.abs(
      bossIconBox!.x + bossIconBox!.width / 2 - (bossCardBox!.x + bossCardBox!.width / 2),
    ),
  ).toBeLessThan(2);
  await page.getByLabel('Boss preset').selectOption('chaos-zakum');
  await expect(bossIcon).toHaveAttribute('src', '/mob-icons/8800102.png');
  await expectImageLoaded(bossIcon);
  await page.getByLabel('Boss preset').selectOption('chaos-horntail');
  await expect(bossIcon).toHaveAttribute('src', '/mob-icons/8810002.png');
  await page.getByLabel('Boss preset').selectOption('');
  await expect(bossIcon).toHaveAttribute('src', '/mob-icons/1210102.png');
  await page.getByRole('button', { name: 'Let me input my DPM', exact: true }).click();
  await page.getByLabel('Boss HP', { exact: true }).fill('18000000000');
  await page.getByLabel('Manual DPM (from game)').fill('1000000000');
  await expect(page.getByRole('heading', { name: 'Boss Results' })).toBeVisible();
  await expect(page.locator('.boss-results, .results-card').first()).toContainText('18m');
});

test('Character Lookup loads mocked public card, gear audit, prime breakdown, and equipment stats', async ({
  page,
}) => {
  let cardRequests = 0;
  await page.route('https://playkuro.com/api/rankings/card/by-name/**', async (route) => {
    cardRequests += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(minimalCharacterCard),
    });
  });
  await page.route('https://playkuro.com/api/portrait/**', async (route) => {
    await route.fulfill({ status: 404, body: 'Portrait not available.' });
  });

  await page.goto('/ironman/scs');
  await page.getByRole('button', { name: 'Character Lookup', exact: true }).click();
  const igName = page.locator('input[placeholder="e.g. EclairFarron"]');
  await igName.fill('EclairFarron');
  await page.getByRole('button', { name: 'Look up character' }).click();

  await expect(page.getByRole('heading', { name: 'EclairFarron', level: 2 })).toBeVisible();
  expect(cardRequests).toBe(1);
  await expect(page.getByRole('heading', { name: 'Gear Audit' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Gear Progression' })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Current view' })).toBeVisible();
  await expect(
    page.getByRole('tab', { name: 'Check Prime for each stage' }),
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Equipment Stats' })).toBeVisible();
  const suggestionCard = page.locator('.gear-suggestion-card');
  await expect(suggestionCard).toBeVisible();
  await expect(suggestionCard.locator('.card-header .badge')).toHaveCount(0);
  const maxRangeSort = suggestionCard.getByRole('button', {
    name: 'Max range gain',
  });
  await expect(maxRangeSort).toHaveAttribute('aria-pressed', 'true');
  const gearPercentSort = suggestionCard.getByRole('button', {
    name: 'Gear % of prime',
  });
  await gearPercentSort.click();
  await expect(gearPercentSort).toHaveAttribute('aria-pressed', 'true');
  await expect(maxRangeSort).toHaveAttribute('aria-pressed', 'false');
  const firstSuggestion = suggestionCard
    .locator('.gear-suggestion-list li')
    .first();
  await expect(firstSuggestion.locator('.gear-suggestion-gap')).toContainText(
    '% of prime',
  );
  await expect(
    firstSuggestion.locator('.gear-suggestion-secondary'),
  ).toContainText(/max range gain|raw stat gain/i);
  await expect(suggestionCard.locator('.gear-suggestion-list')).not.toContainText(
    'Luna Crystal Key',
  );

  await expect(page.locator('.gear-progression-summary')).toContainText(
    'Already cleared on this character',
  );
  await expect(page.locator('.gear-timeline-card')).toContainText('Cleared');
  await expect(
    page
      .locator('.gear-timeline-node')
      .filter({ hasText: 'Gollux' })
      .getByText('Cleared (note)'),
  ).toBeVisible();
  await expect(page.locator('.gear-timeline-history-note')).toContainText(
    'Gollux clears are confirmed by Magnus clears instead',
  );
  const primePanel = page.locator('.gear-prime-panel');
  await expect(primePanel).toBeVisible();
  await expect(primePanel).toContainText('Overall Prime %');
  await expect(primePanel.locator('.gear-prime-panel-score strong')).toContainText('%');
  await expect(primePanel).toContainText('Estimated current max range (gear only)');
  await expect(primePanel).toContainText('Estimated full-prime max range (gear only)');
  await expect(primePanel).not.toContainText('Gear-based estimate');
  await expect(page.locator('.gear-progression-summary')).not.toContainText(
    'Overall Prime %',
  );
  const mainAuditTable = page.locator('.gear-audit-table').first();
  await expect(mainAuditTable.locator('tbody tr').first()).toContainText(
    'Raven Horn Baselard',
  );
  await expect(mainAuditTable).not.toContainText('Luna Crystal Key');
  const auditCompleteRow = mainAuditTable
    .locator('tbody tr')
    .filter({ hasText: 'Raven Horn Baselard' });
  const auditIncompleteRow = mainAuditTable
    .locator('tbody tr')
    .filter({ hasText: 'Empress Thief Shield' });
  await expect(auditCompleteRow.locator('.gear-scroll-badge')).toHaveCount(0);
  await expect(auditIncompleteRow.locator('.gear-scroll-badge')).toHaveText(
    '13/15',
  );
  await expect(auditIncompleteRow.locator('.gear-scroll-badge')).toHaveAttribute(
    'title',
    '13 of 15 scroll slots used · 2 left',
  );
  const keyAuditRows = page
    .locator('.gear-audit-pet-section .gear-audit-table tbody tr')
    .filter({ hasText: 'Luna Crystal Key' });
  await expect(keyAuditRows).toHaveCount(2);
  const petAuditRow = keyAuditRows.filter({ hasText: 'Pet Equip #1' });
  await expect(petAuditRow.locator('.gear-slot-cell')).toHaveText('Pet Equip #1');
  await expect(
    petAuditRow.getByRole('link', { name: 'Luna Crystal Key' }),
  ).toHaveAttribute('href', '/ironman/gear-catalogue?item=1802653');
  await expect(
    auditCompleteRow.getByRole('link', { name: 'Raven Horn Baselard' }),
  ).toHaveAttribute('href', '/ironman/gear-catalogue?item=1332130');
  await expect(petAuditRow.locator('.gear-scroll-badge')).toHaveText('3/8');
  await expect(petAuditRow).toContainText('31');
  await expect(petAuditRow).toContainText('48');
  const overflowAuditRow = keyAuditRows.filter({ hasText: 'Pet Equip #2' });
  await expect(overflowAuditRow.locator('.gear-slot-cell')).toHaveText('Pet Equip #2');
  await expect(overflowAuditRow.locator('.gear-scroll-badge')).toHaveText('0/8');
  await expect(overflowAuditRow).toContainText('58');

  const primeButton = page.locator('.gear-prime-button').first();
  await primeButton.click();
  const popover = page.locator('.gear-breakdown-popover');
  await expect(popover).toBeVisible();
  await expect(popover).toContainText('Total prime');
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();

  await petAuditRow.locator('.gear-prime-button').last().click();
  const petPopover = page.locator('.gear-breakdown-popover');
  await expect(petPopover).toBeVisible();
  await expect(petPopover).toContainText('Total prime');
  await expect(petPopover).toContainText(
    'Scroll for Pet Equip. for All Stats and Attack 100%',
  );
  await expect(petPopover).toContainText('58');
  await page.keyboard.press('Escape');
  await expect(petPopover).toBeHidden();

  await page.getByRole('tab', { name: 'Check Prime for each stage' }).click();
  const stagesTable = page.locator('.gear-prime-stages-table').first();
  await expect(stagesTable).toBeVisible();
  await expect(stagesTable).not.toContainText('Luna Crystal Key');
  const petStagesTable = page
    .locator('.gear-audit-pet-section .gear-prime-stages-table')
    .first();
  await expect(petStagesTable).toContainText('Luna Crystal Key');
  for (const name of ['Clean', 'Crafted', 'Pre-scroll', 'Post-scroll', 'Fused']) {
    await expect(
      stagesTable.getByRole('columnheader', { name: new RegExp(name) }),
    ).toBeVisible();
  }
  const preScrollHeader = stagesTable.getByRole('columnheader', {
    name: /Pre-scroll/,
  });
  await expect(preScrollHeader).toHaveClass(/is-highlighted/);
  const ravenStageRow = stagesTable
    .locator('tbody tr')
    .filter({ hasText: 'Raven Horn Baselard' });
  await expect(ravenStageRow.locator('td.gear-stage-cell')).toHaveCount(5);
  const preScrollCell = ravenStageRow.locator('td.gear-stage-cell').nth(2);
  await expect(preScrollCell).toHaveClass(/is-highlighted/);
  await expect(ravenStageRow.locator('td.gear-stage-cell').nth(1)).not.toHaveClass(
    /is-highlighted/,
  );
  const stageBackgrounds = await ravenStageRow
    .locator('td.gear-stage-cell')
    .evaluateAll((cells) =>
      cells.map((cell) => getComputedStyle(cell).backgroundColor),
    );
  expect(stageBackgrounds[2]).not.toBe(stageBackgrounds[1]);
  await expect(ravenStageRow).toContainText('Maker crafting');
  await expect(ravenStageRow).toContainText('Leveling');
  await expect(ravenStageRow).toContainText('Scrolling');
  await expect(ravenStageRow).toContainText('Fusion donor bonus');
  await expect(
    ravenStageRow.getByRole('link', { name: 'Raven Horn Baselard' }),
  ).toHaveAttribute('href', '/ironman/gear-catalogue?item=1332130');
  await expect(ravenStageRow.locator('td.gear-stage-cell').nth(4)).toContainText('LUK');
  const shieldStageRow = stagesTable
    .locator('tbody tr')
    .filter({ hasText: 'Empress Thief Shield' });
  await expect(shieldStageRow.locator('td.gear-stage-cell').nth(4)).toHaveText('—');
  const fixedShieldStageRow = stagesTable
    .locator('tbody tr')
    .filter({ hasText: 'Ruin Force Shield' });
  await expect(fixedShieldStageRow.locator('td.gear-stage-cell').nth(3)).toHaveText('—');

  await page.getByRole('tab', { name: 'Current view' }).click();
  await expect(
    page.locator('.gear-audit-table').first().locator('tbody tr').first(),
  ).toContainText('Raven Horn Baselard');
  await page.getByRole('tab', { name: /Equipment Stats/ }).click();
  await expect(page.getByRole('heading', { name: 'Equipment & Item Stats' })).toBeVisible();
  const equipmentCompleteRow = page
    .locator('.character-info-stat-table tbody tr')
    .filter({ hasText: 'Raven Horn Baselard' });
  const equipmentIncompleteRow = page
    .locator('.character-info-stat-table tbody tr')
    .filter({ hasText: 'Empress Thief Shield' });
  await expect(equipmentCompleteRow.locator('.gear-scroll-badge')).toHaveCount(0);
  await expect(equipmentIncompleteRow.locator('.gear-scroll-badge')).toHaveText(
    '13/15',
  );
  const equipmentKeyRows = page
    .locator('.character-info-stat-table tbody tr')
    .filter({ hasText: 'Luna Crystal Key' });
  await expect(equipmentKeyRows).toHaveCount(2);
  const equipmentOverflowKeyRow = equipmentKeyRows.filter({
    hasText: 'Pet Equip #2',
  });
  await expect(equipmentOverflowKeyRow).toContainText('Pet Equip #2');
  await expect(equipmentOverflowKeyRow).not.toContainText('(cosmetic)');
  await expect(
    equipmentCompleteRow.getByRole('link', { name: 'Raven Horn Baselard' }),
  ).toHaveAttribute('href', '/ironman/gear-catalogue?item=1332130');
  await equipmentCompleteRow
    .getByRole('link', { name: 'Raven Horn Baselard' })
    .click();
  await expect(page).toHaveURL(
    /\/ironman\/gear-catalogue\?item=1332130$/,
  );
  await expect(page.locator('.gear-stat-window-title h3')).toHaveText(
    'Raven Horn Baselard',
  );
});

test('Cloudflare Web Analytics beacon stays disabled on localhost', async ({ page }) => {
  await page.goto('/ironman/scs');
  await expect(page.locator('script[src*="cloudflareinsights.com"]')).toHaveCount(0);
});
