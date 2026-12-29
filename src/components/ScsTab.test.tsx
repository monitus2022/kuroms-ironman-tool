// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
      screen.queryByRole('heading', { name: 'Weapon Attack Buffs' }),
    ).toBeNull();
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
});
