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
    await expect(lv40Row).toContainText('MT > 3rd (some job can skip)');
    await expect(lv40Row).toContainText('ST > 3rd (some job can skip)');
    const hyper1Row = table.locator('tbody tr').filter({ hasText: 'Hyper 1' });
    await expect(hyper1Row).toContainText(
      'MT-Spread > MT Final Damage > ST-Spread (+Attack) > Main stat > Secondary stat',
    );
    await expect(hyper1Row).toContainText(
      'ST Boss damage > ST-Spread (+Attack) > Main stat > Secondary stat',
    );
    const hyper2Row = table.locator('tbody tr').filter({ hasText: 'Hyper 2' });
    await expect(hyper2Row).toContainText('Final Damage > Attack > Stat');
    await expect(hyper2Row).toContainText(
      'Final Damage > Boss Damage > Attack > Stat',
    );
    const hyper3Row = table.locator('tbody tr').filter({ hasText: 'Hyper 3' });
    await expect(hyper3Row).toContainText(
      'Full Map Attack Lv.1 > Extra Line > Final Damage > Full Map Attack Lv.10',
    );
    await expect(hyper3Row.locator('td')).toHaveCount(1);
    await expect(hyper3Row.locator('td')).toHaveAttribute('colspan', '2');
    await expect(table.locator('tbody tr').filter({ hasText: 'Hyper Stat' })).toContainText(
      'Final Damage > Normal Damage > Attack > Main Stat > Secondary Stat / EXP',
    );
    await expect(dialog.getByRole('heading', { name: 'Legion bonus' })).toBeVisible();
    await expect(dialog).toContainText('get the lower % one first');
    await expect(dialog).toContainText(
      'Legion bonus is only 5% maximum for both Crit Rate and Crit Damage.',
    );
    await expect(dialog).toContainText(
      'at 50% Crit Rate and 100% Crit Damage, expected Crit multiplier is 1 + 0.50 × 1.00 = 1.50',
    );
    await expect(dialog).toContainText('Raising the lower % gives the bigger gain.');
    await expect(dialog).toContainText('Mechanics may want Corsair (Summoning Damage)');
    await expect(dialog).not.toContainText('docs/personal_upgrade_priority.md');

    await page.getByRole('button', { name: 'Close upgrade priority guide' }).click();
    await expect(dialog).toBeHidden();
  });
}
