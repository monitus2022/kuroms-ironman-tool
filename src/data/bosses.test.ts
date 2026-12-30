import { describe, expect, it } from 'vitest';
import {
  BOSS_HP_SCALES,
  BOSS_PRESETS,
  getBossPreset,
  getScaledBossHp,
} from './bosses';

describe('boss HP presets', () => {
  it('lists released bosses with 6/6 HP from player progression data', () => {
    expect(BOSS_PRESETS).toHaveLength(13);
    for (const preset of BOSS_PRESETS) {
      expect(preset.mobId, preset.name).toMatch(/^\d+$/);
    }
    expect(getBossPreset('castellan-toad')?.fullHp).toBe(1_000_000_000);
    expect(getBossPreset('chaos-zakum')?.fullHp).toBe(26_400_000_000);
    expect(getBossPreset('gollux')?.fullHp).toBe(300_000_000_000);
    expect(getBossPreset('magnus')?.fullHp).toBe(1_500_000_000_000);
    expect(getBossPreset('chaos-vellum')?.fullHp).toBe(5_000_000_000_000);
    expect(getBossPreset('lotus')).toBeNull();
  });

  it('scales 6/6 HP from 1/6 through 6/6', () => {
    expect(BOSS_HP_SCALES).toEqual([1, 2, 3, 4, 5, 6]);
    const zakum = getBossPreset('chaos-zakum')!;
    expect(getScaledBossHp(zakum.fullHp, 1)).toBe(4_400_000_000);
    expect(getScaledBossHp(zakum.fullHp, 6)).toBe(zakum.fullHp);
    const pinkBean = getBossPreset('pink-bean')!;
    expect(getScaledBossHp(pinkBean.fullHp, 1)).toBe(666_666_667);
    const gollux = getBossPreset('gollux')!;
    expect(getScaledBossHp(gollux.fullHp, 1)).toBe(50_000_000_000);
  });
});
