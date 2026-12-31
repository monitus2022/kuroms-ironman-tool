import { describe, expect, it } from 'vitest';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { createDefaultState } from '../state';
import {
  calculateDamageRange,
  calculateMagicianSpellPower,
  toNum,
} from './formula';
import {
  calculateProjectedScsRange,
  calculateScsOutcomeRangeGain,
  outcomeId,
  type ScsOutcome,
} from './scs';
import { createScsMetricProfile } from './scsMetric';
import { calculateScsStatReference } from './scsRatios';
import type { SiteMode } from '../siteMode';

function magicianState(
  overrides: {
    jobId?: string;
    int?: number;
    magicAttack?: number;
    mode?: SiteMode;
    hasCallOfTheWild?: boolean;
    hasEmpressPrayer?: boolean;
  } = {},
) {
  const state = createDefaultState();
  state.character = {
    ...state.character,
    classKey: 'magician',
    jobId: overrides.jobId ?? 'fp-arch-mage',
    weaponId: 'magician-wand',
    stats: {
      str: '',
      dex: '',
      int: overrides.int ?? 5000,
      luk: '',
    },
    magicAttack: overrides.magicAttack ?? 1000,
    hasCallOfTheWild: overrides.hasCallOfTheWild ?? true,
    hasEmpressPrayer: overrides.hasEmpressPrayer ?? true,
  };
  if (overrides.mode === 'regular') {
    state.character.hasCallOfTheWild = overrides.hasCallOfTheWild ?? false;
    state.character.hasEmpressPrayer = overrides.hasEmpressPrayer ?? false;
  }
  return state;
}

function profileFor(state: ReturnType<typeof createDefaultState>, mode: SiteMode = 'ironman') {
  return createScsMetricProfile(
    state.character,
    getClassDef('magician'),
    getWeaponWithMultiplier('magician', 'magician-wand'),
    mode,
  );
}

const outcome = (attribute: number, attack: number): ScsOutcome => ({
  id: outcomeId(attribute, attack),
  attribute,
  attack,
});

describe('SCS metric profile for Magician', () => {
  it('uses exact Spell Power gains below the 10,000 INT breakpoint', () => {
    const profile = profileFor(magicianState());
    expect(profile.kind).toBe('spellPower');
    expect(profile.metricLabel).toBe('spell power');
    expect(profile.metricTitle).toBe('Spell Power');
    expect(profile.attackLabel).toBe('Matt');
    expect(profile.supportsDpmImpact).toBe(false);
    expect(profile.currentValue).toBeCloseTo(10_000, 9);

    const result = profile.valueForOutcome(outcome(20, 10));
    // S = 5,020 + 5 × (1,000 + 10 × 1.144) = 5,020 + 5,057.2 = 10,077.2.
    expect(result.value).toBeCloseTo(10_077.2, 9);
    expect(result.gain).toBeCloseTo(77.2, 9);
    expect(result.gainPercent).toBeCloseTo(0.772, 9);

    const projection = profile.project(18.5, 9.5, 10);
    // Added INT = 185; added pre-buff Matt = 95 × 1.144 = 108.68.
    expect(projection.addedMainStat).toBeCloseTo(185, 9);
    expect(projection.addedAttackValue).toBeCloseTo(108.68, 9);
    expect(projection.nextValue).toBeCloseTo(10_728.4, 9);
    expect(projection.gainValue).toBeCloseTo(728.4, 9);
    expect(projection.gainPercent).toBeCloseTo(7.284, 9);
  });

  it('values outcomes and multi-slot projections exactly when crossing the 10,000 INT breakpoint', () => {
    const state = magicianState({ jobId: 'blaze-wizard', int: 9995, magicAttack: 100 });
    const profile = profileFor(state);
    expect(profile.currentValue).toBeCloseTo(10_495, 9);

    // Blaze Wizard multiplier is 1.144 × 1.03 = 1.17832.
    const result = profile.valueForOutcome(outcome(10, 5));
    // next INT 10,005; next Matt 100 + 5 × 1.17832 = 105.8916.
    expect(result.value).toBeCloseTo(
      calculateMagicianSpellPower(10_005, 100 + 5 * 1.17832),
      9,
    );
    expect(result.value).toBeCloseTo(10_539.458, 9);
    expect(result.gain).toBeCloseTo(44.458, 9);

    const projection = profile.project(18.5, 9.5, 10);
    expect(projection.addedMainStat).toBeCloseTo(185, 9);
    expect(projection.addedAttackValue).toBeCloseTo(9.5 * 10 * 1.17832, 9);
    expect(projection.nextValue).toBeCloseTo(11_419.702, 9);
    expect(projection.gainValue).toBeCloseTo(924.702, 9);
  });

  it('uses the double-INT region above 10,000 total INT', () => {
    const profile = profileFor(
      magicianState({ int: 12_000, magicAttack: 1000 }),
    );
    expect(profile.currentValue).toBeCloseTo(19_000, 9);

    const result = profile.valueForOutcome(outcome(10, 5));
    // next INT 12,010; next Matt 1,000 + 5 × 1.144 = 1,005.72.
    expect(result.value).toBeCloseTo(19_048.6, 9);
    expect(result.gain).toBeCloseTo(48.6, 9);
  });

  it('applies Blaze Wizard and Battle Mage job buffs to SCS Matt gains', () => {
    const unbuffed = profileFor(magicianState({ jobId: 'fp-arch-mage' }));
    const blaze = profileFor(magicianState({ jobId: 'blaze-wizard' }));
    const battleMage = profileFor(magicianState({ jobId: 'battle-mage' }));

    expect(unbuffed.valueForOutcome(outcome(10, 5)).value).toBeCloseTo(
      10_038.6,
      9,
    );
    expect(blaze.valueForOutcome(outcome(10, 5)).value).toBeCloseTo(
      10_039.458,
      9,
    );
    // Battle Mage: 1.144 × 1.07 = 1.22408.
    expect(battleMage.valueForOutcome(outcome(10, 5)).value).toBeCloseTo(
      10_040.602,
      9,
    );
    expect(blaze.valueForOutcome(outcome(10, 5)).gain).toBeGreaterThan(
      unbuffed.valueForOutcome(outcome(10, 5)).gain,
    );
    expect(battleMage.valueForOutcome(outcome(10, 5)).gain).toBeGreaterThan(
      blaze.valueForOutcome(outcome(10, 5)).gain,
    );
  });

  it('respects Regular party/personal buff states for Magician SCS gains', () => {
    const noPartyBuffs = profileFor(
      magicianState({
        jobId: 'blaze-wizard',
        mode: 'regular',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }),
      'regular',
    );
    // Regular with Call off and Empress off: Final Flame Elemental 1.03 × Echo 1.04.
    expect(noPartyBuffs.valueForOutcome(outcome(10, 5)).value).toBeCloseTo(
      10_036.78,
      9,
    );

    const withPartyBuffs = profileFor(
      magicianState({
        jobId: 'battle-mage',
        mode: 'regular',
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      }),
      'regular',
    );
    // 1.07 × 1.10 × 1.04 = 1.22408.
    expect(withPartyBuffs.valueForOutcome(outcome(10, 5)).value).toBeCloseTo(
      10_040.602,
      9,
    );
  });

  it('builds the Magician Matt-to-INT reference with the active multiplier and breakpoint weight', () => {
    const below = calculateScsStatReference(
      magicianState({ jobId: 'blaze-wizard', int: 5000, magicAttack: 1000 }),
      { mode: 'ironman' },
    );
    expect(below).not.toBeNull();
    expect(below!.kind).toBe('spellPower');
    expect(below!.metricLabel).toBe('spell power');
    expect(below!.attackLabel).toBe('Matt');
    expect(below!.attackMultiplier).toBeCloseTo(1.17832, 9);
    expect(below!.valuePerMainStat).toBe(1);
    expect(below!.valuePerScsAttack).toBeCloseTo(5 * 1.17832, 9);
    expect(below!.mainStatPerScsAttack).toBeCloseTo(5 * 1.17832, 9);
    expect(below!.tiers).toHaveLength(2);
    expect(below!.tiers![0]).toMatchObject({
      id: 'below-threshold',
      label: 'INT below 10,000',
      intWeight: 1,
      valuePerMainStat: 1,
      isCurrent: true,
    });
    expect(below!.tiers![0].valuePerScsAttack).toBeCloseTo(5 * 1.17832, 9);
    expect(below!.tiers![0].mainStatPerScsAttack).toBeCloseTo(5 * 1.17832, 9);
    expect(below!.tiers![0].attackPerMainStat).toBeCloseTo(
      1 / (5 * 1.17832),
      9,
    );
    expect(below!.tiers![1]).toMatchObject({
      id: 'at-or-above-threshold',
      label: 'INT 10,000 or higher',
      intWeight: 2,
      valuePerMainStat: 2,
      isCurrent: false,
    });
    expect(below!.tiers![1].valuePerScsAttack).toBeCloseTo(5 * 1.17832, 9);
    expect(below!.tiers![1].mainStatPerScsAttack).toBeCloseTo(
      (5 * 1.17832) / 2,
      9,
    );
    expect(below!.tiers![1].attackPerMainStat).toBeCloseTo(
      2 / (5 * 1.17832),
      9,
    );

    const above = calculateScsStatReference(
      magicianState({ jobId: 'blaze-wizard', int: 12_000, magicAttack: 1000 }),
      { mode: 'ironman' },
    );
    expect(above).not.toBeNull();
    expect(above!.valuePerMainStat).toBe(2);
    expect(above!.mainStatPerScsAttack).toBeCloseTo((5 * 1.17832) / 2, 9);
    expect(above!.tiers).toHaveLength(2);
    expect(above!.tiers![0].isCurrent).toBe(false);
    expect(above!.tiers![1].isCurrent).toBe(true);
  });

  it('keeps physical outcomes and projections identical to the range helpers', () => {
    const state = createDefaultState();
    state.character.classKey = 'thief';
    state.character.weaponId = 'thief-dagger';
    state.character.jobId = 'shadower';
    state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
    state.character.weaponAttack = 100;
    state.character.masteryPercent = 50;
    const classDef = getClassDef('thief');
    const weapon = getWeaponWithMultiplier('thief', 'thief-dagger');
    const baselineRange = calculateDamageRange(
      state.character.stats,
      classDef,
      weapon.multiplier,
      toNum(state.character.weaponAttack),
      toNum(state.character.masteryPercent),
    );
    const profile = createScsMetricProfile(
      state.character,
      classDef,
      weapon,
      'ironman',
    );
    expect(profile.kind).toBe('range');
    expect(profile.currentValue).toBeCloseTo(baselineRange.avg, 9);

    const roll = outcome(17, 9);
    const direct = calculateScsOutcomeRangeGain(
      state.character,
      classDef,
      weapon,
      roll,
      baselineRange,
    );
    const viaProfile = profile.valueForOutcome(roll);
    expect(viaProfile.value).toBeCloseTo(direct.newRange.avg, 9);
    expect(viaProfile.gain).toBeCloseTo(direct.newRange.avg - baselineRange.avg, 9);
    expect(viaProfile.gainPercent).toBeCloseTo(direct.rangeGainPercent, 9);

    const directProjection = calculateProjectedScsRange(
      state.character,
      classDef,
      weapon,
      baselineRange,
      18.5,
      9.5,
      10,
    );
    const projection = profile.project(18.5, 9.5, 10);
    expect(projection.nextValue).toBeCloseTo(directProjection.nextRange.avg, 9);
    expect(projection.gainValue).toBeCloseTo(directProjection.rangeGainValue, 9);
    expect(projection.gainPercent).toBeCloseTo(
      directProjection.rangeGainPercent,
      9,
    );
  });
});
