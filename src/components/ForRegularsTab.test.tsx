// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { ForRegularsTab } from './ForRegularsTab';

afterEach(cleanup);

describe('ForRegularsTab', () => {
  it('renders SCS Market in Spell Power and Matt terms for Magician', () => {
    const state = createDefaultState();
    state.character.setupComplete = true;
    state.character.classKey = 'magician';
    state.character.jobId = 'battle-mage';
    state.character.weaponId = 'magician-wand';
    state.character.stats = { str: '', dex: '', int: 9995, luk: '' };
    state.character.magicAttack = 100;
    state.scs.slots = 10;

    const { container } = render(
      <ForRegularsTab state={state} setState={() => {}} mode="regular" />,
    );
    expect(
      screen.getByRole('heading', { name: 'SCS Market Comparison' }),
    ).toBeTruthy();
    expect(screen.getByText('Minimum scroll attack')).toBeTruthy();
    expect(screen.getByRole('option', { name: '+9 Matt' })).toBeTruthy();
    expect(container.textContent).toContain('spell power gain');
    expect(container.textContent).toContain('+18.5 INT / +10 Matt');
    expect(container.textContent).not.toContain('Watt');
    expect(container.textContent).not.toContain('range gain');
  });
});
