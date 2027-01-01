// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { CharacterInfoCard } from '../domain/characterInfo';
import { createDefaultState } from '../state';
import { CharacterInfoResult } from './CharacterInfoResult';

afterEach(cleanup);

function card(overrides: Partial<CharacterInfoCard> = {}): CharacterInfoCard {
  return {
    id: 1,
    name: 'TestPlayer',
    level: 285,
    exp: 1000,
    expToNext: 2000,
    expRemaining: 1000,
    expPercent: 50,
    maxLevel: 300,
    job: 422,
    fame: 10,
    rank: 100,
    guildName: 'GuildA',
    mapName: 'Free Market Entrance',
    created: '2026-12-15',
    generatedAt: '2026-12-26T07:58:49.006Z',
    stats: {
      str: 4,
      dex: 4,
      int: 4,
      luk: 1478,
      maxHp: 76534,
      maxMp: 99000,
    },
    ironman: {
      mode: null,
      deaths: null,
      bossesKilled: null,
      playtimeMs: null,
      startDate: '',
    },
    grinding: {
      avgPerDay: null,
      etaDays: null,
      lastFullWeekExp: null,
    },
    equipment: { gear: [], cosmetic: [], pet: [] },
    ...overrides,
  };
}

describe('CharacterInfoResult', () => {
  it('omits Ironman-only stat boxes for regular character cards', () => {
    const state = createDefaultState();
    state.characterInfo.showGearProgressionTimeline = false;
    render(
      <CharacterInfoResult card={card()} state={state} setState={() => {}} mode="ironman" />,
    );

    expect(screen.getByText('Average EXP / day')).toBeTruthy();
    expect(screen.queryByText('Ironman bosses killed')).toBeNull();
    expect(screen.queryByText('Playtime')).toBeNull();
  });

  it('shows Ironman stat boxes for Ironman character cards', () => {
    const state = createDefaultState();
    state.characterInfo.showGearProgressionTimeline = false;
    render(
      <CharacterInfoResult
        card={card({
          ironman: {
            mode: 2,
            deaths: 0,
            bossesKilled: 10,
            playtimeMs: 3_600_000,
            startDate: '2026-12-15',
          },
        })}
        state={state}
        setState={() => {}}
        mode="ironman"
      />,
    );

    expect(screen.getByText('Ironman bosses killed')).toBeTruthy();
    expect(screen.getByText('Playtime')).toBeTruthy();
  });

  it('shows magician spell power basis and Overall Prime instead of range for a mage card', () => {
    const state = createDefaultState();
    state.characterInfo.showGearProgressionTimeline = false;
    render(
      <CharacterInfoResult
        card={card({
          job: 222,
          stats: {
            str: 4,
            dex: 4,
            int: 500,
            luk: 50,
            maxHp: 1000,
            maxMp: 1000,
          },
          equipment: {
            gear: [
              {
                position: -10,
                itemId: 1092089,
                name: 'Empress Mage Shield',
                slot: 'shield',
                slotIndex: null,
                layer: 'gear',
                group: 'gear',
                cosmetic: false,
                stats: { int: 50, luk: 50, matk: 100 },
                upgrades: 0,
                slotsLeft: 0,
                hammers: 0,
                itemLevel: 140,
                gems: 0,
              },
            ],
            cosmetic: [],
            pet: [],
          },
        })}
        state={state}
        setState={() => {}}
        mode="ironman"
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'Magician Formula' }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /S = Total INT \+ \(INT above 10,000\) \+ 5 × Gear Matt/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Total INT up to 10,000 \+ 2 × \(INT above 10,000\) \+ 5 × Gear Matt/,
      ),
    ).toBeTruthy();
    expect(screen.getByText('KuroMS Custom Magician formula')).toBeTruthy();
    expect(
      screen.getByText(
        'Stats from base INT and gear stats only; job skills, Hyper Stats, Hyper skills, and set bonuses are not included.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('1 Matt = 5 INT')).toBeTruthy();
    expect(screen.getByText('1 Matt = 2.5 INT')).toBeTruthy();
    expect(screen.queryByRole('columnheader', { name: /LUK/ })).toBeNull();
    expect(screen.queryByText(/This estimate uses only stats visible/)).toBeNull();
    expect(screen.getByText('Spell power settings')).toBeTruthy();
    expect(screen.getAllByText('Spell power gain').length).toBeGreaterThan(0);
    expect(screen.getByText('Overall Prime %')).toBeTruthy();
    expect(screen.getByText('Estimated current spell power (gear only)')).toBeTruthy();
    expect(screen.getByText('Estimated full-prime spell power (gear only)')).toBeTruthy();
    expect(
      screen.getByText(
        /Call of the Wild \+ Empress's Prayer \(×1\.144 Matt\)/,
      ),
    ).toBeTruthy();
  });

  it('shows Equipment Stats as a Gear Audit tab without separate top-level view tabs', () => {
    const state = createDefaultState();
    state.characterInfo.showGearProgressionTimeline = false;
    render(
      <CharacterInfoResult
        card={card({
          equipment: {
            gear: [
              {
                position: -10,
                itemId: 1092089,
                name: 'Empress Mage Shield',
                slot: 'shield',
                slotIndex: null,
                layer: 'gear',
                group: 'gear',
                cosmetic: false,
                stats: { int: 50, luk: 50, matk: 100 },
                upgrades: 0,
                slotsLeft: 0,
                hammers: 0,
                itemLevel: 140,
                gems: 0,
              },
            ],
            cosmetic: [],
            pet: [],
          },
        })}
        state={state}
        setState={() => {}}
        mode="ironman"
      />,
    );
    expect(screen.queryByRole('tab', { name: 'Gear Progression' })).toBeNull();
    const equipmentTab = screen.getByRole('tab', { name: 'Equipment Stats' });
    fireEvent.click(equipmentTab);
    expect(screen.getByRole('heading', { name: 'Equipment & Item Stats' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Range Gain Basis' })).toBeTruthy();
  });

  it('hides manual Maple/Watt controls in Ironman Gear Audit and keeps them in Regular', () => {
    const state = createDefaultState();
    state.characterInfo.showGearProgressionTimeline = false;
    const { unmount } = render(
      <CharacterInfoResult
        card={card()}
        state={state}
        setState={() => {}}
        mode="ironman"
      />,
    );
    expect(screen.getByText('Automatic in Ironman')).toBeTruthy();
    expect(screen.queryByLabelText('Maple Warrior or Monkey Warrior level')).toBeNull();
    expect(screen.queryAllByRole('checkbox', { name: /Call of the Wild|Empress/ })).toHaveLength(0);
    unmount();

    render(
      <CharacterInfoResult
        card={card()}
        state={state}
        setState={() => {}}
        mode="regular"
      />,
    );
    expect(screen.getByLabelText('Maple Warrior or Monkey Warrior level')).toBeTruthy();
    expect(
      screen.getByRole('checkbox', { name: 'Call of the Wild (+10%)' }),
    ).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: /Echo of Hero/ })).toBeNull();
    expect(
      screen.getByText(/Echo of Hero \+4% auto unless Call of the Wild is on/),
    ).toBeTruthy();
  });
});
