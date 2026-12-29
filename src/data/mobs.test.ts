import { describe, expect, it } from 'vitest';
import { getEtcIconUrl, getMobIconUrl, isHyperSkillEtc, parseMobsCsv } from '../domain/mobs';
import { MOBS } from './mobs';

describe('bundled farming mob data', () => {
  it('maps every bundled mob to a KuroDB mob ID and local icon URL', () => {
    expect(MOBS.length).toBeGreaterThan(0);
    for (const mob of MOBS) {
      expect(mob.mobId, `${mob.location} — ${mob.name}`).toMatch(/^\d+$/);
      expect(getMobIconUrl(mob.mobId)).toBe(`/mob-icons/${mob.mobId}.png`);
    }
  });

  it('maps every non-Hyper ETC drop to a KuroDB item ID and local icon URL', () => {
    let etcCount = 0;
    for (const mob of MOBS) {
      for (const drop of mob.drops) {
        if (isHyperSkillEtc(drop.etcName)) {
          expect(drop.etcId, `${mob.location} — ${drop.etcName}`).toBe('');
          expect(getEtcIconUrl(drop.etcId, drop.etcName)).toBe('/etc-icons/hyper.svg');
          continue;
        }
        etcCount += 1;
        expect(drop.etcId, `${mob.location} — ${drop.etcName}`).toMatch(/^\d+$/);
        expect(getEtcIconUrl(drop.etcId)).toBe(`/etc-icons/${drop.etcId}.png`);
      }
    }
    expect(etcCount).toBe(17);
  });

  it('parses optional Mob_ID and ETC_ID columns while remaining compatible with older CSV layouts', () => {
    const withIds = parseMobsCsv(
      'Location,Mob_Name,HP,Mob_ID,ETC_Name,ETC_ID,Drop_Rate\nMap,Mob,100,8220016,Drop A,4038005,0.4\n',
    );
    expect(withIds[0]).toMatchObject({
      name: 'Mob',
      mobId: '8220016',
      drops: [{ etcName: 'Drop A', etcId: '4038005', dropRate: 0.4 }],
    });

    const withoutEtcId = parseMobsCsv(
      'Location,Mob_Name,HP,Mob_ID,ETC_Name,Drop_Rate\nMap,Mob,100,8220016,Drop A,0.4\n',
    );
    expect(withoutEtcId[0]).toMatchObject({
      name: 'Mob',
      mobId: '8220016',
      drops: [{ etcName: 'Drop A', etcId: '', dropRate: 0.4 }],
    });

    const legacy = parseMobsCsv(
      'Location, Mob_Name, HP, ETC_Name, Drop_Rate\nMap, Mob, 100, Drop A, 0.4\n',
    );
    expect(legacy[0]).toMatchObject({
      name: 'Mob',
      mobId: '',
      drops: [{ etcName: 'Drop A', etcId: '', dropRate: 0.4 }],
    });
    expect(getMobIconUrl('')).toBeNull();
    expect(getEtcIconUrl('')).toBeNull();
    expect(getEtcIconUrl('', 'Hyper 2')).toBe('/etc-icons/hyper.svg');
  });
});
