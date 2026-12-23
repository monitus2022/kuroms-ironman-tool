import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { buildSimulationInputSnapshot } from './snapshot';

describe('simulation input snapshot', () => {
  it('includes inputs for the active mode without simulation results', () => {
    const state = createDefaultState();
    const farming = buildSimulationInputSnapshot(state, 'farming', { min: 100, max: 200 });

    expect(farming.schemaVersion).toBe(1);
    expect(farming.mode).toBe('farming');
    expect(farming.dpmMode).toBe('calculate');
    expect(farming.manualDpm).toBe('');
    expect(farming.character).toBe(state.character);
    expect(farming.bonuses).toBe(state.bonuses);
    expect(farming.skills).toBe(state.farming.skills);
    expect(farming.range).toEqual({ min: 100, max: 200 });
    expect('expectedDpm' in farming).toBe(false);
    expect('mean' in farming).toBe(false);
    expect('bins' in farming).toBe(false);

    state.farming.dpmMode = 'manual';
    state.farming.manualDpm = 123_456;
    const manualFarming = buildSimulationInputSnapshot(state, 'farming', {
      min: 100,
      max: 200,
    });
    expect(manualFarming.dpmMode).toBe('manual');
    expect(manualFarming.manualDpm).toBe(123_456);

    const boss = buildSimulationInputSnapshot(state, 'boss', { min: 100, max: 200 });
    expect(boss.mode).toBe('boss');
    expect(boss.skills).toBe(state.boss.skills);
    expect(boss.dpmMode).toBe('calculate');
    expect(boss.manualDpm).toBe('');
  });
});
