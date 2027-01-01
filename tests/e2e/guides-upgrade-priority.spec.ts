import { expect, test } from '@playwright/test';

for (const mode of ['ironman', 'regular'] as const) {
  test(`Guides Upgrade Priority dialog is available in ${mode} mode`, async ({
    page,
  }) => {
    await page.goto(`/${mode}/scs`);
    await page.getByRole('button', { name: 'Guides', exact: true }).hover();
    const menu = page.getByRole('menu', { name: 'Guides' });
    await expect(menu).toBeVisible();
    await menu.getByRole('menuitem', { name: /Upgrade Priority/ }).click();

    const dialog = page.getByRole('dialog', { name: 'Personal Upgrade Priority' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('columnheader', { name: 'Upgrade' })).toBeVisible();
    await expect(
      dialog.getByRole('columnheader', { name: 'Farming priority' }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('columnheader', { name: 'Best for bossing' }),
    ).toBeVisible();
    const table = dialog.locator('.upgrade-priority-table');
    await expect(table.locator('tbody tr')).toHaveCount(5);
    const lv40Row = table.locator('tbody tr').filter({ hasText: 'Lv.40 Skills' });
    await expect(lv40Row).toContainText('MT → 3rd (some job can skip) → ST');
    await expect(lv40Row).toContainText('ST → 3rd (some job can skip) → MT');
    const hyper1Row = table.locator('tbody tr').filter({ hasText: 'Hyper 1' });
    await expect(hyper1Row).toContainText(
      'MT-Spread → MT Final Damage → ST-Spread (+Attack) → Main stat → Secondary stat → ST Boss damage',
    );
    await expect(hyper1Row).toContainText(
      'ST Boss damage → ST-Spread (+Attack) → Main stat → Secondary stat → MT-Spread → MT Final Damage',
    );
    const hyper2Row = table.locator('tbody tr').filter({ hasText: 'Hyper 2' });
    await expect(hyper2Row).toContainText('Final Damage → Attack → Stat → Boss Damage');
    await expect(hyper2Row).toContainText(
      'Final Damage → Boss Damage → Attack → Stat → Normal Damage',
    );
    const hyper3Row = table.locator('tbody tr').filter({ hasText: 'Hyper 3' });
    await expect(hyper3Row).toContainText(
      'Full Map Attack Lv.1 → Extra Line → Final Damage → Full Map Attack Lv.10',
    );
    await expect(hyper3Row.locator('td')).toHaveCount(1);
    await expect(hyper3Row.locator('td')).toHaveAttribute('colspan', '2');
    const hyperStatRow = table.locator('tbody tr').filter({ hasText: 'Hyper Stat' });
    await expect(hyperStatRow).toContainText(
      'Final Damage → Normal Damage → Attack → Main Stat → Secondary Stat / EXP → Boss Damage',
    );
    await expect(hyperStatRow).toContainText(
      'Final Damage → Boss Damage → Attack → Main Stat → Secondary Stat → Normal Damage → EXP',
    );
    await expect(dialog.getByRole('heading', { name: 'Legion bonus' })).toBeVisible();
    await expect(dialog).toContainText('get the lower % one first');
    await expect(dialog).toContainText(
      'at 50% Crit Rate and 100% Crit Damage, expected Crit multiplier is 1 + 0.50 × 1.00 = 1.50',
    );
    await expect(dialog).toContainText('Raising the lower % gives the bigger gain.');
    await expect(dialog).toContainText(
      'Wild Hunter (Final Damage +5%)',
    );
    await expect(dialog).toContainText(
      'Mercedes (Cooldown Reduction +5%)',
    );
    await expect(dialog).toContainText('Mechanics may want Corsair (Summoning Damage)');
    await expect(dialog).not.toContainText('docs/guides/personal_upgrade_priority.md');

    await page.getByRole('button', { name: 'Close upgrade priority guide' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Guides', exact: true }).hover();
    await menu.getByRole('menuitem', { name: /Ironman Guide/ }).click();
    const ironmanGuide = page.getByRole('dialog', { name: 'Should you play Ironman?' });
    await expect(ironmanGuide).toBeVisible();
    await page.getByRole('button', { name: 'Close Ironman guide' }).click();
    await expect(ironmanGuide).toBeHidden();
  });
}
