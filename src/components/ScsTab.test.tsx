// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { ScsTab } from './ScsTab';

afterEach(cleanup);

function StatefulScsTab({
  initial,
  manualOnly = false,
}: {
  initial: ReturnType<typeof createDefaultState>;
  manualOnly?: boolean;
}) {
  const [state, setState] = useState(initial);
  return <ScsTab state={state} setState={setState} manualOnly={manualOnly} />;
}

describe('ScsTab', () => {
  it('renders Results and switches to Deep Dive sections', () => {
    const state = createDefaultState();
    const { container } = render(<ScsTab state={state} setState={() => {}} />);

    expect(screen.getByRole('heading', { name: 'SCS Optimizer' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Set up your character first' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: /Select path: Loose vs Strict/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Batch SCS Planner' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Scroll Outcome Matrix' }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Range increase' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '% of max (20/10)' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '% increase' })).toBeNull();
    expect(
      container.querySelectorAll('.scs-outcome-cell.accepted-rank').length,
    ).toBe(10);
    expect(
      container.querySelectorAll('.scs-outcome-cell.batch-byproduct').length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole('heading', { name: 'Review progression impact' }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('heading', { name: 'Advanced Policy Explorer' }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Show Deep Dive' }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Show Deep Dive' }));

    expect(
      screen.getByRole('heading', { name: 'Should I take this roll?' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Scroll Outcomes' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Scroll Outcome Matrix' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Compare Two Thresholds' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Active Thresholds' }),
    ).toBeTruthy();
    expect(screen.getAllByText('Advanced Policy Explorer').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: 'Hide Deep Dive' }),
    ).toBeTruthy();
  });

  it('hides Step 0 and shows the saved character bar once setup is complete', () => {
    const state = createDefaultState();
    state.character.setupComplete = true;
    render(<ScsTab state={state} setState={() => {}} />);
    expect(
      screen.queryByRole('heading', { name: 'Set up your character first' }),
    ).toBeNull();
    expect(
      screen.getByRole('heading', { name: /Enter SCS tier, slots to fill/ }),
    ).toBeTruthy();
  });

  it('shows the Step 1 Quick Roll Calculator and updates range, PP cost, and budget status', () => {
    const state = createDefaultState();
    state.character.setupComplete = true;
    state.character.classKey = 'thief';
    state.character.weaponId = 'thief-dagger';
    state.character.stats = { str: '', dex: 300, int: '', luk: 1000 };
    state.character.weaponAttack = 100;
    state.character.masteryPercent = 50;
    state.scs.tier = 3;
    state.scs.slots = 10;
    state.scs.budget = 1_000_000;

    const { container } = render(<ScsTab state={state} setState={() => {}} />);
    const step1Grid = container.querySelector('.scs-step-1-grid');
    expect(step1Grid).not.toBeNull();
    const leftColumn = step1Grid?.children[0] as HTMLElement;
    const rightColumn = step1Grid?.children[1] as HTMLElement;
    expect(leftColumn.querySelector('.scs-setup-card')).not.toBeNull();
    expect(within(leftColumn).getByRole('heading', { name: 'Watt-to-LUK Reference' })).toBeTruthy();
    expect(
      within(rightColumn).getByRole('heading', { name: 'Quick Roll Calculator' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Quick Roll Calculator' }),
    ).toBeTruthy();
    const attributeSelect = screen.getByLabelText('Main stat gain') as HTMLSelectElement;
    const attackSelect = screen.getByLabelText('Watt gain') as HTMLSelectElement;
    expect(attributeSelect.value).toBe('16');
    expect(attackSelect.value).toBe('9');

    const heroText = () =>
      container.querySelector('.scs-quick-roll-hero')?.textContent ?? '';
    const initialHero = heroText();
    expect(initialHero).toContain('+16 LUK / +9 Watt');
    expect(
      container.querySelector('.scs-quick-roll-stats')?.textContent,
    ).toContain('10/66 accepted');
    expect(
      container.querySelector('.scs-quick-roll-budget')?.textContent,
    ).toContain('within your 1,000,000 PP budget by 340,000 PP');

    fireEvent.change(attributeSelect, { target: { value: '20' } });
    fireEvent.change(attackSelect, { target: { value: '10' } });
    expect(heroText()).not.toBe(initialHero);
    expect(heroText()).toContain('+20 LUK / +10 Watt');
    expect(
      container.querySelector('.scs-quick-roll-stats')?.textContent,
    ).toContain('1/66 accepted');
    const overBudget = container.querySelector('.scs-quick-roll-budget');
    expect(overBudget?.className).toContain('is-over');
    expect(overBudget?.textContent).toContain(
      'above your 1,000,000 PP budget',
    );
  });

  it('offers Magician in SCS Step 0 onboarding with INT and Matt fields', () => {
    const state = createDefaultState();
    render(<StatefulScsTab initial={state} />);
    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'magician' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'fp-arch-mage',
    );
    expect(screen.getByText('INT (main, required)')).toBeTruthy();
    expect(
      screen.getByText('Magic attack (Matt) (final panel, required)'),
    ).toBeTruthy();
    expect(screen.queryByText('Weapon attack (final panel, required)')).toBeNull();
  });

  it('runs Magician SCS in Spell Power and Matt terms across panels', () => {
    const state = createDefaultState();
    state.character.setupComplete = true;
    state.character.classKey = 'magician';
    state.character.jobId = 'blaze-wizard';
    state.character.weaponId = 'magician-wand';
    state.character.stats = { str: '', dex: '', int: 9995, luk: '' };
    state.character.magicAttack = 100;
    state.scs.tier = 3;
    state.scs.slots = 10;
    state.scs.budget = 1_000_000;

    const { container } = render(<ScsTab state={state} setState={() => {}} />);
    expect(screen.queryByRole('heading', { name: /not yet available for Magician/ })).toBeNull();
    expect(screen.getByRole('heading', { name: 'SCS Optimizer' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Matt-to-INT Reference' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Spell Power increase' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Range increase' })).toBeNull();
    expect(screen.getByLabelText('Matt gain')).toBeTruthy();
    expect((screen.getByLabelText('Matt gain') as HTMLSelectElement).value).toBe(
      '9',
    );
    const heroText = () =>
      container.querySelector('.scs-quick-roll-hero')?.textContent ?? '';
    expect(heroText()).toContain('+80 (+0.76%)');
    expect(heroText()).toContain('10,495 → 10,575 spell power');
    expect(heroText()).toContain('+16 INT / +9 Matt');
    expect(container.textContent).toContain('×1.178');
    const ratioTiers = container.querySelectorAll('.scs-ratio-tier');
    expect(ratioTiers).toHaveLength(2);
    expect(ratioTiers[0].className).toContain('is-current');
    expect(ratioTiers[0].textContent).toContain('INT below 10,000');
    expect(ratioTiers[0].textContent).toContain('1 SCS Matt ≈ 5.89 INT');
    expect(ratioTiers[0].textContent).toContain('+1 INT = +1 Spell Power');
    expect(ratioTiers[0].textContent).toContain(
      '+1 SCS Matt = +5.89 Spell Power',
    );
    expect(ratioTiers[0].textContent).toContain('+1 INT ≈ 0.17 Matt');
    expect(ratioTiers[0].textContent).toContain('Current');
    expect(ratioTiers[1].className).not.toContain('is-current');
    expect(ratioTiers[1].textContent).toContain('INT 10,000 or higher');
    expect(ratioTiers[1].textContent).toContain('1 SCS Matt ≈ 2.95 INT');
    expect(ratioTiers[1].textContent).toContain('+1 INT = +2 Spell Power');
    expect(ratioTiers[1].textContent).toContain(
      '+1 SCS Matt = +5.89 Spell Power',
    );
    expect(ratioTiers[1].textContent).toContain('+1 INT ≈ 0.34 Matt');
    expect(ratioTiers[1].textContent).not.toContain('Current');
    // Farming/boss DPM estimates stay unavailable for Magician.
    expect(
      screen.getAllByText(
        /Farming and boss DPM impact are unavailable for Magician/,
      ).length,
    ).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Show Deep Dive' }));
    expect(
      screen.getByRole('heading', {
        name: 'Scroll Combinations Ranked by Spell Power Increase',
      }),
    ).toBeTruthy();
    expect(screen.getAllByText('Spell Power increase / scroll').length).toBeGreaterThan(0);
    expect(container.textContent).toContain('+INT \\ +Matt');
    const rankHeaders = Array.from(
      container.querySelectorAll('.scs-rank-table thead th'),
    ).map((header) => header.innerHTML);
    expect(rankHeaders[2]).toContain('<br>');
    expect(rankHeaders[4]).toContain('<br>');
    expect(
      screen.getByRole('columnheader', { name: /Spell Power/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole('columnheader', { name: /% of max/ }),
    ).toBeTruthy();
    expect(screen.queryByText('Average range gain / 10,000 PP')).toBeNull();
  });

  it('highlights the 10,000+ INT tier in the Matt-to-INT reference', () => {
    const state = createDefaultState();
    state.character.setupComplete = true;
    state.character.classKey = 'magician';
    state.character.jobId = 'battle-mage';
    state.character.weaponId = 'magician-wand';
    state.character.stats = { str: '', dex: '', int: 12000, luk: '' };
    state.character.magicAttack = 100;
    state.scs.tier = 3;
    state.scs.slots = 10;

    const { container } = render(<ScsTab state={state} setState={() => {}} />);
    const ratioTiers = container.querySelectorAll('.scs-ratio-tier');
    expect(ratioTiers).toHaveLength(2);
    expect(ratioTiers[0].className).not.toContain('is-current');
    expect(ratioTiers[1].className).toContain('is-current');
    expect(ratioTiers[1].textContent).toContain('INT 10,000 or higher');
    expect(ratioTiers[1].textContent).toContain('Current');
    // Battle Mage ×1.22408: below = 5 × 1.22408 = 6.12 INT; above = 3.06 INT.
    expect(ratioTiers[0].textContent).toContain('1 SCS Matt ≈ 6.12 INT');
    expect(ratioTiers[1].textContent).toContain('1 SCS Matt ≈ 3.06 INT');
    expect(ratioTiers[1].textContent).toContain('+1 INT = +2 Spell Power');
    expect(ratioTiers[1].textContent).toContain('+1 SCS Matt = +6.12 Spell Power');
  });

  it('explains manual-only Regular DPM in SCS progression impact', () => {
    const state = createDefaultState();
    state.character.setupComplete = true;
    state.character.classKey = 'thief';
    state.character.weaponId = 'thief-dagger';
    state.character.stats = { str: '', dex: 300, int: '', luk: 1000 };
    state.character.weaponAttack = 100;
    state.character.masteryPercent = 50;
    state.farming.dpmMode = 'manual';
    state.boss.dpmMode = 'manual';

    render(<ScsTab state={state} setState={() => {}} manualOnly />);
    expect(
      screen.getAllByText(
        /Regular mode uses manual DPM\/KPM only; farming DPM impact cannot be estimated from scrolls/,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/Boss Calculator is not available in Regular mode/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText('Switch Farming Calculator to Calculate DPM mode.'),
    ).toBeNull();
    expect(
      screen.queryByText('Switch Boss Calculator to Calculate DPM mode.'),
    ).toBeNull();
  });
});
