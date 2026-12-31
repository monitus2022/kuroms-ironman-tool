// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import { CharacterPanel } from './CharacterPanel';

afterEach(cleanup);

function Harness({
  mode,
  initial = createDefaultState(),
}: {
  mode: SiteMode;
  initial?: AppState;
}) {
  const [state, setState] = useState(initial);
  return (
    <CharacterPanel
      state={state}
      setState={setState}
      mode={mode}
      onReset={() => {}}
    />
  );
}

describe('CharacterPanel weapon attack buffs', () => {
  it('shows Ironman automatic buffs without checkboxes or Echo of Hero', () => {
    render(<Harness mode="ironman" />);
    expect(screen.getByText('Call of the Wild')).toBeTruthy();
    expect(screen.getByText("Empress's Prayer")).toBeTruthy();
    expect(screen.getByText('+10% Watt')).toBeTruthy();
    expect(screen.getByText('+4% Watt')).toBeTruthy();
    expect(screen.queryByText('Echo of Hero')).toBeNull();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.getByText(/automatic multiplier ×1\.144/)).toBeTruthy();
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'shadower',
    );
    const usedFields = document.querySelectorAll('.character-stat-field.is-used');
    const unusedFields = document.querySelectorAll('.character-stat-field.is-unused');
    expect(usedFields).toHaveLength(3);
    expect(unusedFields).toHaveLength(1);
  });

  it('shows Ironman individual job buffs automatically with fixed party buffs', () => {
    const initial = createDefaultState();
    initial.character.classKey = 'bowman';
    initial.character.weaponId = 'bowman-bow';
    initial.character.jobId = 'bowmaster';
    render(<Harness mode="ironman" initial={initial} />);
    const buffList = screen.getByLabelText('Active weapon attack buffs');
    expect(buffList.textContent).toContain('Marksmanship');
    expect(buffList.textContent).toContain('+25% Watt');
    expect(buffList.textContent).toContain('Call of the Wild');
    expect(buffList.textContent).toContain("Empress's Prayer");
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.getByText(/automatic multiplier ×1\.43\b/)).toBeTruthy();
  });

  it('shows Magician Spell Power instead of Range and Power, with INT and Matt only', () => {
    const initial = createDefaultState();
    initial.character.classKey = 'magician';
    initial.character.weaponId = 'magician-wand';
    initial.character.jobId = 'blaze-wizard';
    initial.character.stats = { str: '', dex: '', int: 2130, luk: '' };
    initial.character.magicAttack = 1441;
    render(<Harness mode="ironman" initial={initial} />);

    expect(screen.getByText('Spell power')).toBeTruthy();
    expect(screen.getByText('9,335')).toBeTruthy();
    expect(screen.queryByText('Range (estimated)')).toBeNull();
    expect(screen.queryByText('Power (estimated)')).toBeNull();
    expect(screen.getByText('Magic attack (Matt)')).toBeTruthy();
    expect(screen.getByText('INT (main)')).toBeTruthy();
    expect(screen.queryByText(/LUK/)).toBeNull();
    expect(screen.queryByLabelText('Mastery %')).toBeNull();
    expect(screen.queryByText('Crit rate %')).toBeNull();
    expect(screen.queryByText('Crit damage %')).toBeNull();

    const buffList = screen.getByLabelText('Active magic attack buffs');
    expect(buffList.textContent).toContain('Final Flame Elemental');
    expect(buffList.textContent).toContain('+3% Matt');
    expect(buffList.textContent).toContain('Call of the Wild');
    expect(buffList.textContent).toContain('+10% Matt');
    expect(buffList.textContent).toContain("Empress's Prayer");
    expect(buffList.textContent).toContain('+4% Matt');
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(
      screen.getByText(/Final panel Matt already includes buffs/),
    ).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.178/)).toBeTruthy();
    // Final panel Matt already includes the job buff, so displayed Spell Power is unchanged.
    expect(screen.getByText('9,335')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Job'), {
      target: { value: 'battle-mage' },
    });
    const battleMageBuffs = screen.getByLabelText('Active magic attack buffs');
    expect(battleMageBuffs.textContent).toContain('Dark Aura');
    expect(battleMageBuffs.textContent).toContain('+7% Matt');
    expect(screen.getByText(/automatic multiplier ×1\.224/)).toBeTruthy();
  });

  it('selects the Magician defaults when changing base class', () => {
    render(<Harness mode="regular" />);

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'magician' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'fp-arch-mage',
    );
    expect((screen.getByLabelText('Weapon') as HTMLSelectElement).value).toBe(
      'magician-wand',
    );
    expect(screen.getByText('Magic attack (Matt)')).toBeTruthy();
    expect(screen.getByText('Magic attack buffs')).toBeTruthy();
    expect(screen.queryByText('Weapon attack buffs')).toBeNull();
    expect(
      screen.getByText(
        /Final panel Matt already includes buffs · automatic multiplier ×1\.144/,
      ),
    ).toBeTruthy();
  });

  it('keeps Magician Matt separate from physical Weapon attack and restores job/weapon per class', () => {
    const initial = createDefaultState();
    initial.character.stats = { str: 100, dex: 400, int: '', luk: 2500 };
    initial.character.weaponAttack = 600;
    initial.character.masteryPercent = 95;
    initial.character.critRate = 90;
    initial.character.critDamage = 85;
    render(<Harness mode="ironman" initial={initial} />);

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'magician' },
    });
    const mattInput = screen
      .getByText('Magic attack (Matt)')
      .closest('label')!
      .querySelector('input')!;
    fireEvent.change(mattInput, { target: { value: '1400' } });

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'thief' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'shadower',
    );
    expect((screen.getByLabelText('Weapon') as HTMLSelectElement).value).toBe(
      'thief-dagger',
    );
    const weaponAttackInput = screen
      .getByText('Weapon attack')
      .closest('label')!
      .querySelector('input')!;
    expect(weaponAttackInput.value).toBe('600');
    expect(screen.getByText('49,170 - 57,000')).toBeTruthy();
    expect(screen.getByText('27,900')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'magician' },
    });
    const restoredMattInput = screen
      .getByText('Magic attack (Matt)')
      .closest('label')!
      .querySelector('input')!;
    expect(restoredMattInput.value).toBe('1,400');
  });

  it('treats explicit zero INT or Matt as a numeric Spell Power input', () => {
    const initial = createDefaultState();
    initial.character.classKey = 'magician';
    initial.character.weaponId = 'magician-wand';
    initial.character.jobId = 'blaze-wizard';
    initial.character.stats = { str: '', dex: '', int: 10_001, luk: '' };
    initial.character.magicAttack = 0;
    render(<Harness mode="ironman" initial={initial} />);
    expect(screen.getByText('10,002')).toBeTruthy();
    expect(
      screen.queryByText('Enter INT and Magic attack to calculate Spell Power.'),
    ).toBeNull();
  });

  it('auto-selects Regular job buffs while keeping party buff checkboxes and Echo fallback', () => {
    const initial = createDefaultState();
    initial.character.classKey = 'bowman';
    initial.character.weaponId = 'bowman-bow';
    initial.character.jobId = 'bowmaster';
    initial.character.hasCallOfTheWild = false;
    initial.character.hasEmpressPrayer = false;
    render(<Harness mode="regular" initial={initial} />);

    expect(screen.getByText('Marksmanship')).toBeTruthy();
    expect(screen.getByText('+25% Watt')).toBeTruthy();
    expect(screen.getByText('Echo of Hero')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.3\b/)).toBeTruthy();
    expect(screen.queryByText('Call of the Wild')).toBeNull();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Call of the Wild/ }),
    );
    expect(
      (screen.getByRole('checkbox', { name: /Call of the Wild/ }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(screen.queryByText('Echo of Hero')).toBeNull();
    expect(
      screen.getByText('Echo of Hero (+4%) is overridden by Call of the Wild.'),
    ).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.375\b/)).toBeTruthy();

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Empress's Prayer/ }),
    );
    expect(
      (screen.getByRole('checkbox', { name: /Empress's Prayer/ }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(screen.getByText(/automatic multiplier ×1\.43\b/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Job'), {
      target: { value: 'marksman' },
    });
    expect(screen.queryByText('Marksmanship')).toBeNull();
    expect(screen.getByText(/automatic multiplier ×1\.144\b/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'pirateRanged' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'corsair',
    );
    expect(screen.getByText('Jolly Roger')).toBeTruthy();
    expect(screen.getByText('+20% Watt')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.373\b/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'pirateMelee' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'buccaneer',
    );
    expect(screen.getByText('Crossbones')).toBeTruthy();
    expect(screen.getByText('+15% Watt')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.316\b/)).toBeTruthy();
  });
});
