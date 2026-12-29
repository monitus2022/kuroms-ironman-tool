// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { ScsTab } from './ScsTab';

afterEach(cleanup);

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
        /Regular mode uses manual DPM only; farming DPM impact cannot be estimated from scrolls/,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(
        /Regular mode uses manual DPM only; boss DPM impact cannot be estimated from scrolls/,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText('Switch Farming Calculator to Calculate DPM mode.'),
    ).toBeNull();
    expect(
      screen.queryByText('Switch Boss Calculator to Calculate DPM mode.'),
    ).toBeNull();
  });
});
