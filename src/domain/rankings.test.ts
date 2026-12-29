import { describe, expect, it, vi } from 'vitest';
import {
  BASE_CLASSES,
  getJobCatalogInfo,
  getJobLabel,
} from './jobCatalog';
import {
  ENDGAME_MIN_LEVEL,
  OTHER_GUILDS_KEY,
  RANKING_FETCH_LIMIT,
  REGULAR_RANKING_FETCH_LIMIT,
  RankingFetchError,
  buildRankingDistribution,
  buildRankingLevelDistribution,
  fetchEndgameRankings,
  fetchGroupIronmanRankings,
  fetchRegularRankings,
  filterRankingPlayers,
  normalizeGroupRankingPlayer,
  normalizeRankingPlayer,
  paginateRankingPlayers,
  parseRankingClassOption,
  rankRankingPlayers,
  sortRankingPlayers,
  type IronmanRankingPlayer,
  type RankingApiPlayer,
  type RankingStatus,
} from './rankings';

function rawPlayer(
  partial: Partial<RankingApiPlayer> & { id: number; name: string },
): RankingApiPlayer {
  return {
    level: 285,
    exp: 1000,
    expPercent: 50,
    job: 422,
    fame: 0,
    guildName: null,
    ironman_mode: 2,
    ironman_deaths: 0,
    ironman_bosses_killed: 0,
    ironman_playtime: 0,
    ironman_start_date: null,
    quests_completed: 0,
    ...partial,
  };
}

function player(
  partial: Partial<RankingApiPlayer> & { id: number; name: string },
  status: RankingStatus = 'hardcore',
): IronmanRankingPlayer {
  return normalizeRankingPlayer(rawPlayer(partial), status);
}

describe('job catalog', () => {
  it('defines five base classes with six jobs each and maps cross-faction jobs', () => {
    expect(BASE_CLASSES.map((base) => base.label)).toEqual([
      'Warrior',
      'Magician',
      'Bowman',
      'Thief',
      'Pirate',
    ]);
    expect(BASE_CLASSES.every((base) => base.jobs.length === 6)).toBe(true);
    const thief = BASE_CLASSES.find((base) => base.id === 'thief');
    expect(thief?.jobs.map((job) => job.label)).toEqual([
      'Night Lord',
      'Shadower',
      'Dual Blade',
      'Night Walker',
      'Phantom',
      'Xenon',
    ]);
    expect(getJobCatalogInfo(422)).toMatchObject({
      baseClassId: 'thief',
      jobLineId: 'shadower',
      currentLabel: 'Shadower',
    });
    expect(getJobCatalogInfo(412).jobLineId).toBe('night-lord');
    expect(getJobCatalogInfo(432).jobLineId).toBe('dual-blade');
    expect(getJobCatalogInfo(1412).baseClassId).toBe('thief');
    expect(getJobCatalogInfo(2412).baseClassId).toBe('thief');
    expect(getJobCatalogInfo(3612).baseClassId).toBe('thief');
    expect(getJobCatalogInfo(112).baseClassId).toBe('warrior');
    expect(getJobCatalogInfo(1212).baseClassId).toBe('magician');
    expect(getJobCatalogInfo(1312).baseClassId).toBe('bowman');
    expect(getJobCatalogInfo(1512).baseClassId).toBe('pirate');
    expect(getJobLabel(99999)).toBe('Job 99999');
  });
});

describe('ranking filters and sorting', () => {
  const players = [
    player({ id: 1, name: 'ShadeOne', job: 422, level: 295, exp: 100, fame: 10, quests_completed: 50, ironman_bosses_killed: 100 }, 'hardcore'),
    player({ id: 2, name: 'NightOne', job: 412, level: 294, exp: 200, fame: 20, quests_completed: 70, ironman_bosses_killed: 80 }, 'fallen'),
    player({ id: 3, name: 'VonBonFan', job: 432, level: 293, exp: 300, fame: 30, quests_completed: 60, ironman_bosses_killed: 120 }, 'hardcore'),
    player({ id: 4, name: 'NightWalkerOne', job: 1412, level: 292, exp: 400 }, 'fallen'),
    player({ id: 5, name: 'PhantomOne', job: 2412, level: 291, exp: 500 }, 'hardcore'),
    player({ id: 6, name: 'XenonOne', job: 3612, level: 290, exp: 600 }, 'fallen'),
    player({ id: 7, name: 'HeroOne', job: 112, level: 289, exp: 700 }, 'hardcore'),
  ];

  it('filters by all, base class, individual job, status, and search', () => {
    expect(filterRankingPlayers(players, {})).toHaveLength(7);
    const thieves = filterRankingPlayers(players, {
      classFilter: { kind: 'baseClass', baseClassId: 'thief' },
    });
    expect(thieves.map((entry) => entry.name)).toEqual([
      'ShadeOne',
      'NightOne',
      'VonBonFan',
      'NightWalkerOne',
      'PhantomOne',
      'XenonOne',
    ]);
    expect(
      filterRankingPlayers(players, {
        classFilter: { kind: 'job', jobLineId: 'shadower' },
      }).map((entry) => entry.name),
    ).toEqual(['ShadeOne']);
    expect(
      filterRankingPlayers(players, { status: 'fallen' }).map(
        (entry) => entry.name,
      ),
    ).toEqual(['NightOne', 'NightWalkerOne', 'XenonOne']);
    expect(
      filterRankingPlayers(players, { search: 'shade' }).map(
        (entry) => entry.name,
      ),
    ).toEqual(['ShadeOne']);
    expect(
      filterRankingPlayers(players, { minLevel: 291 }).map(
        (entry) => entry.name,
      ),
    ).toEqual([
      'ShadeOne',
      'NightOne',
      'VonBonFan',
      'NightWalkerOne',
      'PhantomOne',
    ]);
  });

  it('filters Group Ironman players and mixes them into the combined order', () => {
    const groupPlayers = [
      player({ id: 30, name: 'GroupAlpha', level: 291, exp: 900 }, 'group'),
      player({ id: 31, name: 'GroupBeta', level: 291, exp: 100 }, 'group'),
    ];
    expect(
      filterRankingPlayers([...players, ...groupPlayers], { status: 'group' }).map(
        (entry) => entry.name,
      ),
    ).toEqual(['GroupAlpha', 'GroupBeta']);
    expect(
      sortRankingPlayers([...players, ...groupPlayers], 'level')
        .slice(0, 7)
        .map((entry) => entry.name),
    ).toEqual([
      'ShadeOne',
      'NightOne',
      'VonBonFan',
      'NightWalkerOne',
      'GroupAlpha',
      'PhantomOne',
      'GroupBeta',
    ]);
  });

  it('parses class filter option values safely', () => {
    expect(parseRankingClassOption('all')).toEqual({ kind: 'all' });
    expect(parseRankingClassOption('base:thief')).toEqual({
      kind: 'baseClass',
      baseClassId: 'thief',
    });
    expect(parseRankingClassOption('job:shadower')).toEqual({
      kind: 'job',
      jobLineId: 'shadower',
    });
    expect(parseRankingClassOption('base:unknown')).toEqual({ kind: 'all' });
    expect(parseRankingClassOption('job:unknown')).toEqual({ kind: 'all' });
  });

  it('sorts by level/exp, fame, quests, bosses, and playtime with tie-breaks', () => {
    expect(
      sortRankingPlayers(players, 'level').map((entry) => entry.name),
    ).toEqual([
      'ShadeOne',
      'NightOne',
      'VonBonFan',
      'NightWalkerOne',
      'PhantomOne',
      'XenonOne',
      'HeroOne',
    ]);
    expect(
      sortRankingPlayers(players, 'fame').map((entry) => entry.name)[0],
    ).toBe('VonBonFan');
    expect(
      sortRankingPlayers(players, 'quests').map((entry) => entry.name)[0],
    ).toBe('NightOne');
    expect(
      sortRankingPlayers(players, 'bosses').map((entry) => entry.name)[0],
    ).toBe('VonBonFan');

    const tied = [
      player({ id: 20, name: 'Alpha', level: 290, exp: 100 }),
      player({ id: 21, name: 'Beta', level: 290, exp: 500 }),
      player({ id: 22, name: 'Aardvark', level: 290, exp: 500 }),
    ];
    expect(
      sortRankingPlayers(tied, 'level').map((entry) => entry.name),
    ).toEqual(['Aardvark', 'Beta', 'Alpha']);
  });

  it('ranks players and paginates with safe page clamping', () => {
    const ranked = rankRankingPlayers(sortRankingPlayers(players, 'level'));
    expect(ranked.map((entry) => entry.rank)).toEqual([1, 2, 3, 4, 5, 6, 7]);

    const many = Array.from({ length: 45 }, (_, index) =>
      player({ id: index + 1, name: `Player${index + 1}` }),
    );
    const first = paginateRankingPlayers(many, 1, 20);
    expect(first.page).toBe(1);
    expect(first.totalPages).toBe(3);
    expect(first.pageItems).toHaveLength(20);
    const last = paginateRankingPlayers(many, 99, 20);
    expect(last.page).toBe(3);
    expect(last.pageItems).toHaveLength(5);
    const empty = paginateRankingPlayers([], 5, 20);
    expect(empty).toMatchObject({
      page: 1,
      totalItems: 0,
      totalPages: 0,
      pageItems: [],
    });
  });
});

describe('ranking distributions', () => {
  const players = [
    player({ id: 1, name: 'ThiefOne', job: 422, guildName: 'Ironman' }),
    player({ id: 2, name: 'ThiefTwo', job: 412, guildName: 'Ironman' }),
    player({ id: 3, name: 'ThiefThree', job: 432, guildName: 'Walao' }),
    player({ id: 4, name: 'MageOne', job: 212, guildName: null }),
    player({ id: 5, name: 'WarriorOne', job: 112, guildName: 'Ironman' }),
  ];

  it('aggregates base classes, individual jobs, and guilds with percentages', () => {
    const baseClasses = buildRankingDistribution(players, 'base-class');
    expect(baseClasses.map((entry) => [entry.label, entry.count])).toEqual([
      ['Thief', 3],
      ['Magician', 1],
      ['Warrior', 1],
    ]);
    expect(baseClasses[0].percentage).toBeCloseTo(60, 5);

    const jobs = buildRankingDistribution(players, 'job');
    expect(jobs.map((entry) => [entry.label, entry.count])).toEqual([
      ['Dual Blade', 1],
      ['F/P Arch Mage', 1],
      ['Hero', 1],
      ['Night Lord', 1],
      ['Shadower', 1],
    ]);
    expect(jobs.find((entry) => entry.label === 'Shadower')?.baseClassId).toBe(
      'thief',
    );

    const guilds = buildRankingDistribution(players, 'guild');
    expect(guilds.map((entry) => [entry.label, entry.count])).toEqual([
      ['Ironman', 3],
      ['No guild', 1],
      ['Walao', 1],
    ]);
    expect(guilds.some((entry) => entry.key === 'no-guild')).toBe(true);
    expect(guilds.reduce((sum, entry) => sum + entry.percentage, 0)).toBeCloseTo(
      100,
      5,
    );
  });

  it('excludes Group Ironman members from the guild distribution', () => {
    const groupPlayer = normalizeGroupRankingPlayer(
      { id: 9, name: 'Groupie', job: 422, level: 285, exp: 1 },
      'Endgame Team',
    );
    const guilds = buildRankingDistribution(
      [groupPlayer, ...players],
      'guild',
    );
    expect(guilds.map((entry) => [entry.label, entry.count])).toEqual([
      ['Ironman', 3],
      ['No guild', 1],
      ['Walao', 1],
    ]);
    expect(guilds.some((entry) => entry.label === 'Endgame Team')).toBe(false);
    expect(guilds.reduce((sum, entry) => sum + entry.percentage, 0)).toBeCloseTo(
      100,
      5,
    );
  });

  it('groups guilds below 1% of solo players into Other while keeping No guild separate', () => {
    const makePlayers = (
      count: number,
      guildName: string,
      startId: number,
    ) =>
      Array.from({ length: count }, (_, index) =>
        player({
          id: startId + index,
          name: `${guildName || 'NoGuild'}${startId + index}`,
          guildName,
        }),
      );
    const largePool = [
      ...makePlayers(390, 'BigGuild', 10000),
      ...makePlayers(4, 'ExactOne', 11000),
      ...makePlayers(3, 'TinyA', 12000),
      ...makePlayers(2, 'TinyB', 13000),
      ...makePlayers(1, '', 14000),
    ];

    const guilds = buildRankingDistribution(largePool, 'guild');

    expect(guilds.map((entry) => [entry.key, entry.label, entry.count])).toEqual([
      ['guild:bigguild', 'BigGuild', 390],
      ['guild:exactone', 'ExactOne', 4],
      ['no-guild', 'No guild', 1],
      [OTHER_GUILDS_KEY, 'Other', 5],
    ]);
    expect(
      guilds.find((entry) => entry.key === OTHER_GUILDS_KEY)?.percentage,
    ).toBeCloseTo(1.25, 5);
    expect(guilds.some((entry) => entry.label === 'TinyA')).toBe(false);
    expect(guilds.some((entry) => entry.label === 'TinyB')).toBe(false);
    expect(guilds.reduce((sum, entry) => sum + entry.percentage, 0)).toBeCloseTo(
      100,
      5,
    );
  });

  it('returns an empty distribution for an empty player list', () => {
    expect(buildRankingDistribution([], 'base-class')).toEqual([]);
    expect(buildRankingDistribution([], 'job')).toEqual([]);
    expect(buildRankingDistribution([], 'guild')).toEqual([]);
    expect(buildRankingLevelDistribution([])).toEqual([]);
  });

  it('builds a descending level distribution from the highest level down to Lv 280', () => {
    const levelPlayers = [
      player({ id: 1, name: 'HighOne', level: 285 }),
      player({ id: 2, name: 'HighTwo', level: 285 }),
      player({ id: 3, name: 'LowOne', level: 280 }),
    ];
    const levels = buildRankingLevelDistribution(levelPlayers);
    expect(levels.map((entry) => entry.label)).toEqual([
      'Lv 285',
      'Lv 284',
      'Lv 283',
      'Lv 282',
      'Lv 281',
      'Lv 280',
    ]);
    expect(levels.map((entry) => entry.count)).toEqual([2, 0, 0, 0, 0, 1]);
    expect(levels[0].percentage).toBeCloseTo((2 / 3) * 100, 5);
    expect(levels.at(-1)?.percentage).toBeCloseTo((1 / 3) * 100, 5);

    const highOnly = [
      player({ id: 1, name: 'HighOne', level: 295 }),
      player({ id: 2, name: 'HighTwo', level: 291 }),
    ];
    expect(
      buildRankingLevelDistribution(highOnly, 291).map((entry) => entry.label),
    ).toEqual(['Lv 295', 'Lv 294', 'Lv 293', 'Lv 292', 'Lv 291']);
  });
});

describe('fetching endgame rankings', () => {
  function responseWith(players: RankingApiPlayer[], totalPages: number): Response {
    return new Response(
      JSON.stringify({
        players,
        pagination: {
          page: 1,
          limit: RANKING_FETCH_LIMIT,
          totalItems: players.length,
          totalPages,
        },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }

  it('fetches 250 rows per mode and stops once a page drops below Lv 280', async () => {
    const hardcorePage1 = Array.from({ length: 250 }, (_, index) =>
      rawPlayer({
        id: index + 1,
        name: `Hard${index + 1}`,
        level: 295,
        exp: 1000 - index,
      }),
    );
    const hardcorePage2 = [
      ...Array.from({ length: 5 }, (_, index) =>
        rawPlayer({
          id: 251 + index,
          name: `HardEnd${index + 1}`,
          level: 280,
        }),
      ),
      ...Array.from({ length: 45 }, (_, index) =>
        rawPlayer({
          id: 256 + index,
          name: `HardLow${index + 1}`,
          level: 279,
        }),
      ),
    ];
    const fallenPage1 = [
      ...Array.from({ length: 10 }, (_, index) =>
        rawPlayer({
          id: 1001 + index,
          name: `Fallen${index + 1}`,
          level: 280,
        }),
      ),
      ...Array.from({ length: 240 }, (_, index) =>
        rawPlayer({
          id: 1011 + index,
          name: `FallenLow${index + 1}`,
          level: 279,
        }),
      ),
    ];

    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      expect(url.pathname).not.toContain('group');
      const mode = url.searchParams.get('mode');
      const page = Number(url.searchParams.get('page'));
      expect(url.searchParams.get('limit')).toBe('250');
      expect(url.searchParams.get('sort')).toBe('level');
      if (mode === 'hardcore') {
        return page === 1
          ? responseWith(hardcorePage1, 3)
          : responseWith(hardcorePage2, 3);
      }
      return responseWith(fallenPage1, 2);
    }) as unknown as typeof fetch;

    const dataset = await fetchEndgameRankings(fetcher);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(dataset.fetchedByMode).toEqual({
      regular: 0,
      hardcore: 300,
      fallen: 250,
      group: 0,
    });
    expect(dataset.players).toHaveLength(265);
    expect(dataset.players.every((entry) => entry.level >= ENDGAME_MIN_LEVEL)).toBe(
      true,
    );
    expect(dataset.players.some((entry) => entry.status === 'fallen')).toBe(true);
  });

  it('fetches regular players with 1000-row pages plus Hardcore and Fallen without group requests', async () => {
    const requests: Array<{
      mode: string | null;
      page: number;
      limit: string | null;
    }> = [];
    const response = (
      players: RankingApiPlayer[],
      totalPages: number,
      limit: number,
    ) =>
      new Response(
        JSON.stringify({
          players,
          pagination: {
            page: 1,
            limit,
            totalItems: players.length,
            totalPages,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      expect(url.pathname).not.toContain('group');
      const mode = url.searchParams.get('mode');
      const page = Number(url.searchParams.get('page'));
      const limit = url.searchParams.get('limit');
      requests.push({ mode, page, limit });
      if (mode === 'normal') {
        expect(limit).toBe(String(REGULAR_RANKING_FETCH_LIMIT));
        if (page === 1) {
          return response(
            [
              rawPlayer({ id: 1, name: 'RegOne', level: 290, ironman_mode: 0 }),
              rawPlayer({ id: 2, name: 'RegTwo', level: 285, ironman_mode: 0 }),
            ],
            3,
            REGULAR_RANKING_FETCH_LIMIT,
          );
        }
        if (page === 2) {
          return response(
            [
              rawPlayer({ id: 3, name: 'RegThree', level: 282, ironman_mode: 0 }),
              rawPlayer({ id: 4, name: 'RegFour', level: 280, ironman_mode: 0 }),
            ],
            3,
            REGULAR_RANKING_FETCH_LIMIT,
          );
        }
        return response(
          [rawPlayer({ id: 5, name: 'RegLow', level: 279, ironman_mode: 0 })],
          3,
          REGULAR_RANKING_FETCH_LIMIT,
        );
      }
      expect(limit).toBe(String(RANKING_FETCH_LIMIT));
      if (mode === 'hardcore') {
        return response(
          [
            rawPlayer({ id: 10, name: 'HardOne', level: 286, ironman_mode: 2 }),
            rawPlayer({ id: 11, name: 'HardLow', level: 279, ironman_mode: 2 }),
          ],
          1,
          RANKING_FETCH_LIMIT,
        );
      }
      return response(
        [
          rawPlayer({ id: 20, name: 'FallenOne', level: 284, ironman_mode: 1 }),
          rawPlayer({ id: 21, name: 'FallenTwo', level: 280, ironman_mode: 1 }),
        ],
        1,
        RANKING_FETCH_LIMIT,
      );
    }) as unknown as typeof fetch;

    const dataset = await fetchRegularRankings(fetcher);

    expect(requests).toEqual([
      { mode: 'normal', page: 1, limit: '1000' },
      { mode: 'hardcore', page: 1, limit: '250' },
      { mode: 'hardcore-fallen', page: 1, limit: '250' },
      { mode: 'normal', page: 2, limit: '1000' },
      { mode: 'normal', page: 3, limit: '1000' },
    ]);
    expect(dataset.fetchedByMode).toEqual({
      regular: 5,
      hardcore: 2,
      fallen: 2,
      group: 0,
    });
    expect(dataset.players).toHaveLength(7);
    expect(
      dataset.players.filter((entry) => entry.status === 'regular'),
    ).toHaveLength(4);
    expect(
      dataset.players.filter((entry) => entry.status === 'hardcore'),
    ).toHaveLength(1);
    expect(
      dataset.players.filter((entry) => entry.status === 'fallen'),
    ).toHaveLength(2);
    expect(
      dataset.players.some((entry) => entry.status === 'group'),
    ).toBe(false);
    expect(
      dataset.players.every((entry) => entry.level >= ENDGAME_MIN_LEVEL),
    ).toBe(true);
  });

  it('filters Regular players separately from Hardcore and Fallen', () => {
    const players = [
      player({ id: 1, name: 'RegularOne', ironman_mode: 0 }, 'regular'),
      player({ id: 2, name: 'HardOne', ironman_mode: 2 }, 'hardcore'),
      player({ id: 3, name: 'FallenOne', ironman_mode: 1 }, 'fallen'),
    ];
    expect(
      filterRankingPlayers(players, { status: 'regular' }).map(
        (entry) => entry.name,
      ),
    ).toEqual(['RegularOne']);
    expect(
      filterRankingPlayers(players, { status: 'all' }).map(
        (entry) => entry.name,
      ),
    ).toEqual(['RegularOne', 'HardOne', 'FallenOne']);
  });

  it('fetches Group Ironman members separately and skips groups that cannot contain Lv 280+', async () => {
    const requested: string[] = [];
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      requested.push(url.toString());
      if (url.pathname.endsWith('/api/rankings/group-ironman')) {
        expect(url.searchParams.get('page')).toBe('1');
        expect(url.searchParams.get('limit')).toBe('100');
        expect(url.searchParams.get('sort')).toBe('average_level');
        return new Response(
          JSON.stringify({
            groups: [
              {
                id: 10,
                group_name: 'Endgame Team',
                member_count: 3,
                total_level: 847,
                average_level: '282.3333',
                leader_id: 501,
                leader_name: 'GroupOne',
                created_days_ago: 5,
              },
              {
                id: 11,
                group_name: 'Low Team',
                member_count: 2,
                total_level: 200,
                average_level: '100.0000',
                leader_name: 'LowOne',
              },
            ],
            pagination: { page: 1, limit: 100, totalItems: 2, totalPages: 1 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.pathname.endsWith('/api/rankings/group/10')) {
        return new Response(
          JSON.stringify({
            group: {
              id: 10,
              group_name: 'Endgame Team',
              leader_id: 501,
              member_count: 3,
              total_level: 847,
              average_level: '282.3333',
              highest_level: 285,
              lowest_level: 279,
              days_active: 5,
              total_bosses_killed: 20,
              total_deaths: 1,
              avg_playtime: 200000,
            },
            members: [
              {
                id: 501,
                name: 'GroupOne',
                job: 422,
                level: 285,
                exp: 1200,
                expPercent: 33.3,
                fame: 4,
                ironman_deaths: 0,
                ironman_bosses_killed: 9,
                ironman_playtime: 123456,
                ironman_start_date: '2026-12-01T00:00:00.000Z',
              },
              {
                id: 502,
                name: 'GroupLow',
                job: 412,
                level: 279,
                exp: 10,
                expPercent: 1,
              },
              {
                id: 503,
                name: 'GroupTwo',
                job: 2412,
                level: 283,
                exp: 999,
                expPercent: 12.5,
              },
            ],
            achievements: [],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.pathname.endsWith('/api/rankings/group/11')) {
        throw new Error('Skipped group detail should not be fetched');
      }
      return responseWith([], 1);
    }) as unknown as typeof fetch;

    const dataset = await fetchGroupIronmanRankings(fetcher);
    expect(requested.some((url) => url.endsWith('/api/rankings/group/10'))).toBe(
      true,
    );
    expect(requested.some((url) => url.endsWith('/api/rankings/group/11'))).toBe(
      false,
    );
    expect(dataset.fetchedByMode).toEqual({
      regular: 0,
      hardcore: 0,
      fallen: 0,
      group: 3,
    });
    expect(
      dataset.players
        .map((entry) => ({
          name: entry.name,
          status: entry.status,
          level: entry.level,
          jobLineId: entry.jobLineId,
          guildName: entry.guildName,
          groupName: entry.groupName,
        }))
        .sort((a, b) => b.level - a.level),
    ).toEqual([
      {
        name: 'GroupOne',
        status: 'group',
        level: 285,
        jobLineId: 'shadower',
        guildName: '',
        groupName: 'Endgame Team',
      },
      {
        name: 'GroupTwo',
        status: 'group',
        level: 283,
        jobLineId: 'phantom',
        guildName: '',
        groupName: 'Endgame Team',
      },
    ]);
    const groupInfo = dataset.players.find(
      (entry) => entry.name === 'GroupOne',
    )?.groupInfo;
    expect(groupInfo).toMatchObject({
      id: 10,
      name: 'Endgame Team',
      leaderName: 'GroupOne',
      memberCount: 3,
      averageLevel: 282.3333,
      totalLevel: 847,
      highestLevel: 285,
      lowestLevel: 279,
      daysActive: 5,
      totalBossesKilled: 20,
      totalDeaths: 1,
      avgPlaytimeMs: 200000,
    });
    expect(groupInfo?.members.map((member) => member.name)).toEqual([
      'GroupOne',
      'GroupLow',
      'GroupTwo',
    ]);
  });

  it('normalizes Group Ironman members as group status without guild data', () => {
    const member = normalizeGroupRankingPlayer(
      {
        id: 501,
        name: 'GroupOne',
        job: 422,
        level: 285,
        exp: 1200,
        expPercent: 33.3,
        ironman_bosses_killed: 9,
        ironman_deaths: 0,
        ironman_playtime: 123456,
        ironman_start_date: '2026-12-01T00:00:00.000Z',
      },
      'Endgame Team',
    );
    expect(member).toMatchObject({
      id: 501,
      status: 'group',
      jobLineId: 'shadower',
      guildName: '',
      groupName: 'Endgame Team',
      bossesKilled: 9,
      playtimeMs: 123456,
      startDate: '2026-12-01T00:00:00.000Z',
    });
  });

  it('throws a helpful error when the API responds with an error status', async () => {
    const fetcher = vi.fn(async () => new Response('error', { status: 503 })) as unknown as typeof fetch;
    await expect(fetchEndgameRankings(fetcher)).rejects.toBeInstanceOf(
      RankingFetchError,
    );
  });
});
