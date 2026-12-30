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
    await expect(dialog.getByRole('heading', { name: 'Lv.40 Skills' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Hyper 1' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Hyper 2' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Hyper 3' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Hyper Stat' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Legion bonus' })).toBeVisible();
    await expect(dialog).toContainText('MT > ST > 3rd');
    await expect(dialog).toContainText(
      'Full Map Attack Lv.1 > Extra Line > Final Damage > Full Map Attack Lv.10',
    );
    await expect(dialog).toContainText('get the lower % one first');
    await expect(dialog).toContainText('Mechanics may want Corsair (Summoning Damage)');
    await expect(dialog).not.toContainText('docs/personal_upgrade_priority.md');

    await page.getByRole('button', { name: 'Close upgrade priority guide' }).click();
    await expect(dialog).toBeHidden();
  });
}
