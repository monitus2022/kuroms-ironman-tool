import { describe, expect, it } from 'vitest';
import { parseMobsCsv } from '../domain/mobs';
import { getMobIconUrl } from '../domain/mobs';
import { MOBS } from './mobs';

describe('bundled farming mob data', () => {
  it('maps every bundled mob to a KuroDB mob ID and icon URL', () => {
    expect(MOBS.length).toBeGreaterThan(0);
    for (const mob of MOBS) {
      expect(mob.mobId, `${mob.location} — ${mob.name}`).toMatch(/^\d+$/);
      expect(getMobIconUrl(mob.mobId)).toBe(
        `https://playkuro.com/database/entity-icons/mob/${mob.mobId}.png`,
      );
    }
  });

  it('parses optional Mob_ID column while remaining compatible with legacy 5-column CSV', () => {
    const withMobId = parseMobsCsv(
      'Location,Mob_Name,HP,Mob_ID,ETC_Name,Drop_Rate\nMap,Mob,100,8220016,Drop A,0.4\n',
    );
    expect(withMobId[0]).toMatchObject({ name: 'Mob', mobId: '8220016' });
    const legacy = parseMobsCsv(
      'Location, Mob_Name, HP, ETC_Name, Drop_Rate\nMap, Mob, 100, Drop A, 0.4\n',
    );
    expect(legacy[0]).toMatchObject({ name: 'Mob', mobId: '' });
    expect(getMobIconUrl('')).toBeNull();
  });
});
