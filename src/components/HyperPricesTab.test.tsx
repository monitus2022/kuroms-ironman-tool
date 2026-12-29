// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HYPER_BASE_CLASSES,
  HYPER_JOBS,
} from '../data/hyperItems';
import {
  HYPER_PRICE_CACHE_STORAGE_KEY,
  aggregateHyperMarket,
  clearHyperMarketCache,
  writeHyperMarketCache,
} from '../domain/hyperMarket';
import { HyperPricesTab } from './HyperPricesTab';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function listingRow(overrides: Record<string, unknown> = {}) {
  return {
    itemId: 4037000,
    itemName: "Hero's Hyper 1",
    bundles: 5,
    price: 100,
    pricePerBundle: 100,
    currency: 'PERFECT_PITCH',
    quantityPerBundle: 1,
    shopOwner: 'ShopA',
    shopType: 'hired',
    mapId: 910000001,
    channel: 1,
    ...overrides,
  };
}

function heroSnapshot(fetchedAt: number, pricePerBundle: number) {
  return aggregateHyperMarket(
    {
      1: [
        listingRow({
          shopOwner: 'CachedShop',
          pricePerBundle,
          price: pricePerBundle,
        }),
      ],
      2: [],
      3: [],
    },
    fetchedAt,
  );
}

beforeEach(() => {
  clearHyperMarketCache();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  clearHyperMarketCache();
  vi.unstubAllGlobals();
});

describe('HyperPricesTab', () => {
  it('keeps all 40 jobs visible, shows price stats, expands listings, filters, switches tiers, and reuses cache', async () => {
    const hyper1Rows = [
      listingRow({ shopOwner: 'ShopA', bundles: 5, pricePerBundle: 100 }),
      listingRow({ shopOwner: 'ShopA', bundles: 2, pricePerBundle: 100 }),
      listingRow({
        shopOwner: 'ShopB',
        bundles: 4,
        pricePerBundle: 50,
        mapId: 910000020,
      }),
      listingRow({
        shopOwner: 'ShopC',
        bundles: 2,
        pricePerBundle: 30,
        mapId: 910000002,
      }),
      listingRow({
        shopOwner: 'MesoShop',
        currency: 'MESO',
        pricePerBundle: 1,
      }),
    ];
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as { itemName: string };
        return jsonResponse({
          success: true,
          data: body.itemName === 'Hyper 1' ? hyper1Rows : [],
        });
      },
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<HyperPricesTab />);

    expect(await screen.findByText('50 PP')).toBeTruthy();
    const table = screen.getByRole('table', {
      name: 'Hyper ETC prices for Hyper 1',
    });
    expect(within(table).getAllByRole('row')).toHaveLength(41);
    expect(screen.getAllByText('No active listings')).toHaveLength(39);

    const expectedAscendingJobOrder = HYPER_BASE_CLASSES.flatMap((baseClass) =>
      HYPER_JOBS.filter((job) => job.baseClass === baseClass.id).map(
        (job) => job.job,
      ),
    );
    const rowJobLabels = () =>
      within(
        screen.getByRole('table', { name: 'Hyper ETC prices for Hyper 1' }),
      )
        .getAllByRole('rowheader')
        .map((header) => header.textContent);
    expect(rowJobLabels()).toEqual(expectedAscendingJobOrder);
    expect(
      screen
        .getByRole('columnheader', { name: 'Category' })
        .getAttribute('aria-sort'),
    ).toBe('ascending');

    fireEvent.click(screen.getByRole('button', { name: 'Category' }));
    const expectedDescendingJobOrder = [...HYPER_BASE_CLASSES]
      .reverse()
      .flatMap((baseClass) =>
        HYPER_JOBS.filter((job) => job.baseClass === baseClass.id).map(
          (job) => job.job,
        ),
      );
    expect(rowJobLabels()).toEqual(expectedDescendingJobOrder);
    expect(
      screen
        .getByRole('columnheader', { name: 'Category' })
        .getAttribute('aria-sort'),
    ).toBe('descending');
    fireEvent.click(screen.getByRole('button', { name: 'Category' }));
    expect(rowJobLabels()).toEqual(expectedAscendingJobOrder);

    const heroRow = screen.getByRole('rowheader', { name: 'Hero' }).closest('tr');
    expect(heroRow).not.toBeNull();
    expect(within(heroRow as HTMLElement).getByText('50 PP')).toBeTruthy();
    expect(within(heroRow as HTMLElement).getByText('30 PP')).toBeTruthy();
    expect(within(heroRow as HTMLElement).getByText('100 PP')).toBeTruthy();
    expect(
      within(heroRow as HTMLElement).getByText('3 listings'),
    ).toBeTruthy();
    expect(within(heroRow as HTMLElement).getByText('Warrior')).toBeTruthy();
    expect(within(heroRow as HTMLElement).getByText('13')).toBeTruthy();
    expect(
      document.querySelector('.hyper-summary')?.textContent?.replace(/\s+/g, ' '),
    ).toContain('1 of 40 jobs listed · 3 listings');
    expect(
      within(table).getByRole('columnheader', { name: 'Maximum PP' }),
    ).toBeTruthy();
    expect(
      within(table).queryByRole('columnheader', { name: 'Listings / Shops' }),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const search = screen.getByLabelText('Search job');
    fireEvent.change(search, { target: { value: 'hero' } });
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    fireEvent.change(search, { target: { value: 'no-such-job' } });
    expect(screen.getByText('No jobs match “no-such-job”.')).toBeTruthy();
    fireEvent.change(search, { target: { value: '' } });
    expect(
      within(
        screen.getByRole('table', { name: 'Hyper ETC prices for Hyper 1' }),
      ).getAllByRole('row'),
    ).toHaveLength(41);

    const categorySelect = screen.getByLabelText('Category');
    fireEvent.change(categorySelect, { target: { value: 'pirate' } });
    const pirateTable = screen.getByRole('table', {
      name: 'Hyper ETC prices for Hyper 1',
    });
    expect(within(pirateTable).getAllByRole('row')).toHaveLength(9);
    expect(
      within(pirateTable).queryByRole('rowheader', { name: 'Hero' }),
    ).toBeNull();
    expect(
      within(pirateTable).getByRole('rowheader', { name: 'Angelic Buster' }),
    ).toBeTruthy();
    expect(
      within(pirateTable).getByRole('rowheader', { name: 'Buccaneer' }),
    ).toBeTruthy();
    fireEvent.change(categorySelect, { target: { value: 'all' } });
    expect(
      within(
        screen.getByRole('table', { name: 'Hyper ETC prices for Hyper 1' }),
      ).getAllByRole('row'),
    ).toHaveLength(41);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show active listings for Hero Hyper 1',
      }),
    );
    const listingsTable = screen.getByRole('table', {
      name: 'Hero Hyper 1 active listings',
    });
    expect(within(listingsTable).getByText('ShopA')).toBeTruthy();
    expect(within(listingsTable).getByText('ShopB')).toBeTruthy();
    expect(within(listingsTable).getByText('ShopC')).toBeTruthy();
    expect(within(listingsTable).getByText('FM1')).toBeTruthy();
    expect(within(listingsTable).getByText('FM20')).toBeTruthy();
    expect(within(listingsTable).getByText('FM2')).toBeTruthy();
    expect(within(listingsTable).queryByText('MesoShop')).toBeNull();
    expect(
      within(listingsTable).getByRole('columnheader', { name: 'FM Room' }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hyper 2' }));
    const hyper2Table = screen.getByRole('table', {
      name: 'Hyper ETC prices for Hyper 2',
    });
    expect(within(hyper2Table).getAllByRole('row')).toHaveLength(41);
    expect(within(hyper2Table).getAllByText('No active listings')).toHaveLength(
      40,
    );

    cleanup();
    render(<HyperPricesTab />);
    expect(await screen.findByText('50 PP')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('uses a fresh cached snapshot without fetching, then refreshes manually after the cooldown', async () => {
    writeHyperMarketCache(heroSnapshot(Date.now() - 5 * 60_000, 30));
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        success: true,
        data: [
          listingRow({
            shopOwner: 'FreshShop',
            pricePerBundle: 60,
            price: 60,
          }),
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<HyperPricesTab />);
    expect(screen.getByRole('table', { name: 'Hyper ETC prices for Hyper 1' })).toBeTruthy();
    expect(document.querySelector('.hyper-median-cell')?.textContent).toContain(
      '30 PP',
    );
    expect(fetchMock).not.toHaveBeenCalled();

    const refreshButton = screen.getByRole('button', { name: 'Refresh prices' });
    expect((refreshButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(refreshButton);

    await waitFor(() =>
      expect(document.querySelector('.hyper-median-cell')?.textContent).toContain(
        '60 PP',
      ),
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const coolingButton = screen.getByRole('button', { name: /Refresh in \d+s/ });
    expect((coolingButton as HTMLButtonElement).disabled).toBe(true);
    expect(window.localStorage.getItem(HYPER_PRICE_CACHE_STORAGE_KEY)).toContain(
      'FreshShop',
    );
  });

  it('shows a retryable error when the first load fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    render(<HyperPricesTab />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      'Could not reach the KuroMS market service',
    );
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('keeps stale cached prices visible when a refresh fails', async () => {
    writeHyperMarketCache(heroSnapshot(Date.now() - 20 * 60_000, 30));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    render(<HyperPricesTab />);
    expect(document.querySelector('.hyper-median-cell')?.textContent).toContain(
      '30 PP',
    );
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Showing cached prices from');
    expect(alert.textContent).toContain('Could not refresh prices');
    expect(document.querySelector('.hyper-median-cell')?.textContent).toContain(
      '30 PP',
    );
  });
});
