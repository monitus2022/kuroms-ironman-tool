// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRankingsCache } from '../domain/rankings';
import { RankingsTab } from './RankingsTab';

afterEach(cleanup);

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

const rawSoloPlayer = {
  id: 1,
  name: 'SoloOne',
  level: 285,
  exp: 500,
  expPercent: 40,
  job: 422,
  fame: 1,
  guildName: 'GuildA',
  ironman_mode: 2,
  ironman_deaths: 0,
  ironman_bosses_killed: 5,
  ironman_playtime: 1000,
  ironman_start_date: null,
  quests_completed: 2,
};

let fetchedUrls: string[] = [];

describe('RankingsTab Group Ironman integration', () => {
  beforeEach(() => {
    clearRankingsCache();
    window.scrollTo = vi.fn();
    fetchedUrls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input));
        fetchedUrls.push(url.toString());
        if (url.pathname.endsWith('/group-ironman')) {
          return jsonResponse({
            groups: [
              {
                id: 10,
                group_name: 'Team A',
                member_count: 1,
                total_level: 285,
                average_level: '285.0000',
                leader_name: 'GroupOne',
              },
            ],
            pagination: { page: 1, limit: 100, totalItems: 1, totalPages: 1 },
          });
        }
        if (url.pathname.endsWith('/group/10')) {
          return jsonResponse({
            group: {
              id: 10,
              group_name: 'Team A',
              leader_id: 501,
              member_count: 1,
              total_level: 285,
              average_level: '285.0000',
              highest_level: 285,
              lowest_level: 285,
              days_active: 3,
              total_bosses_killed: 11,
              total_deaths: 0,
              avg_playtime: 2000,
            },
            members: [
              {
                id: 501,
                name: 'GroupOne',
                job: 422,
                level: 285,
                exp: 800,
                expPercent: 55,
                ironman_bosses_killed: 11,
                ironman_deaths: 0,
                ironman_playtime: 2000,
                ironman_start_date: null,
                is_leader: 1,
              },
            ],
            achievements: [],
          });
        }
        const mode = url.searchParams.get('mode');
        return jsonResponse({
          players: mode === 'hardcore' ? [rawSoloPlayer] : [],
          pagination: { page: 1, limit: 250, totalItems: 1, totalPages: 1 },
        });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps Group Ironman off by default, then fetches and merges it on toggle', async () => {
    render(<RankingsTab onLookupCharacter={vi.fn()} />);
    expect(await screen.findByText('SoloOne')).toBeTruthy();
    expect(screen.queryByText('GroupOne')).toBeNull();
    const toggle = screen.getByRole('button', {
      name: /^Include Group Ironman/,
    });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(fetchedUrls.some((url) => url.includes('group-ironman'))).toBe(false);
    expect(
      screen.queryByRole('button', { name: 'Group Ironman' }),
    ).toBeNull();

    fireEvent.click(toggle);
    expect(await screen.findByText('GroupOne')).toBeTruthy();
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(fetchedUrls.some((url) => url.includes('group-ironman'))).toBe(true);

    const rows = Array.from(document.querySelectorAll('.rankings-table tbody tr'));
    const soloRow = rows.find((row) => row.textContent?.includes('SoloOne'));
    const groupRow = rows.find((row) => row.textContent?.includes('GroupOne'));
    expect(soloRow).toBeTruthy();
    expect(groupRow).toBeTruthy();
    expect(
      within(soloRow as HTMLElement).getByRole('button', {
        name: 'Look up SoloOne in Character Lookup',
      }),
    ).toBeTruthy();
    expect(
      within(groupRow as HTMLElement).queryByRole('button', {
        name: /Look up/,
      }),
    ).toBeNull();
    expect(
      within(groupRow as HTMLElement).getByRole('button', {
        name: 'Show Ironman group details for Team A',
      }).className,
    ).toContain('rankings-group-link');

    fireEvent.click(
      within(groupRow as HTMLElement).getByRole('button', {
        name: 'Show Ironman group details for Team A',
      }),
    );
    const dialog = screen.getByRole('dialog', {
      name: 'Team A Ironman group details',
    });
    expect(within(dialog).getByText('Leader')).toBeTruthy();
    expect(within(dialog).getByText('11')).toBeTruthy();
    expect(within(dialog).getByRole('columnheader', { name: 'IGN' })).toBeTruthy();
    expect(within(dialog).getByRole('cell', { name: 'GroupOne' })).toBeTruthy();
    expect(within(dialog).getByRole('cell', { name: '285' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Team A Ironman group details' }),
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Group Ironman' }));
    expect(screen.queryByText('SoloOne')).toBeNull();
    expect(screen.getByText('GroupOne')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /View infographics/ }));
    expect(screen.getByRole('heading', { name: 'Guild distribution' })).toBeTruthy();
    expect(
      screen.getByText('No solo guild data for the current filters.'),
    ).toBeTruthy();
  });
});
