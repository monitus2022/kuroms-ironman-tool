// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import { RangeQuickCalculatorCard } from './RangeQuickCalculatorCard';

afterEach(cleanup);

function Harness({
  mode,
  initial,
}: {
  mode: SiteMode;
  initial: AppState;
}) {
  const [state, setState] = useState(initial);
  return (
    <RangeQuickCalculatorCard state={state} setState={setState} mode={mode} />
  );
}

function magicianState(overrides: Partial<AppState['character']> = {}) {
  const state = createDefaultState();
  state.character = {
    ...state.character,
    classKey: 'magician',
    jobId: 'blaze-wizard',
    weaponId: 'magician-wand',
    stats: { str: '', dex: '', int: 9995, luk: '' },
    magicAttack: 100,
    ...overrides,
  };
  return state;
}

describe('RangeQuickCalculatorCard for Magician', () => {
  it('shows spell power and applies the 10,000 INT breakpoint to the quick INT increase', () => {
    const state = magicianState({
      quickAddInt: 10,
      quickAddMagicAttack: 0,
    });
    render(<Harness mode="ironman" initial={state} />);

    expect(
      screen.getByRole('heading', { name: 'Quick Spell Power Calculator' }),
    ).toBeTruthy();
    expect(screen.getByText('INT increase')).toBeTruthy();
    expect(screen.getByText('Matt increase (pre-buff)')).toBeTruthy();
    expect(screen.getByText('Current spell power')).toBeTruthy();
    expect(screen.getByText('10,495')).toBeTruthy();
    expect(screen.getByText('New spell power')).toBeTruthy();
    expect(screen.getByText('10,510')).toBeTruthy();
    expect(screen.getByText('Spell power gain')).toBeTruthy();
    expect(screen.getByText('+15 (+0.14%)')).toBeTruthy();
    expect(
      screen.getByText(/Active Matt buff multiplier ×1\.178/),
    ).toBeTruthy();
  });

  it('treats explicit zero INT or Matt as valid inputs instead of missing', () => {
    const state = magicianState({
      stats: { str: '', dex: '', int: 10_000, luk: '' },
      magicAttack: 0,
      quickAddInt: 0,
      quickAddMagicAttack: 0,
    });
    render(<Harness mode="ironman" initial={state} />);

    expect(
      screen.queryByText(
        'Enter INT and Magic attack (Matt) in Character above to use this calculator.',
      ),
    ).toBeNull();
    expect(screen.getByText('Current spell power')).toBeTruthy();
    expect(screen.getAllByText('10,000').length).toBeGreaterThanOrEqual(2);
  });

  it('multiplies pre-buff Matt increase by the active Matt buff multiplier including Blaze Wizard Final Flame Elemental', () => {
    const state = magicianState({
      quickAddInt: 0,
      quickAddMagicAttack: 10,
    });
    render(<Harness mode="ironman" initial={state} />);

    expect(
      screen.getByText(/converts \+10 Matt into \+11\.78 panel Matt/),
    ).toBeTruthy();
    expect(screen.getByText('10,495')).toBeTruthy();
    expect(screen.getByText('10,554')).toBeTruthy();
    expect(screen.getByText('+59 (+0.56%)')).toBeTruthy();
    expect(screen.getByText('Adds 11.78 panel Matt')).toBeTruthy();
  });
});
