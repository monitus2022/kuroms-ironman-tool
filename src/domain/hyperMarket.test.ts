import { afterEach, describe, expect, it, vi } from 'vitest';
import { HYPER_BASE_CLASSES, HYPER_JOBS } from '../data/hyperItems';
import {
  HYPER_MARKET_API_URL,
  HYPER_PRICE_CACHE_MS,
  HYPER_PRICE_MANUAL_COOLDOWN_MS,
  HYPER_PRICE_TIMEOUT_MS,
  HyperMarketFetchError,
  aggregateHyperMarket,
  clearHyperMarketCache,
  fetchHyperMarketSnapshot,
  getFreeMarketRoom,
  getHyperManualCooldownRemaining,
  isHyperMarketSnapshotFresh,
  loadHyperMarketSnapshot,
  readHyperMarketCache,
  writeHyperMarketCache,
  type HyperMarketSnapshot,
} from './hyperMarket';

interface FakeStorage extends Storage {
  data: Map<string, string>;
}

function fakeStorage(initial: Record<string, string> = {}): FakeStorage {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size;
    },
  };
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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function emptySnapshot(fetchedAt: number): HyperMarketSnapshot {
  return aggregateHyperMarket({ 1: [], 2: [], 3: [] }, fetchedAt);
}

afterEach(() => {
  clearHyperMarketCache(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('aggregateHyperMarket', () => {
  it('keeps the required fixed base-class category order', () => {
    expect(HYPER_BASE_CLASSES).toEqual([
      { id: 'warrior', label: 'Warrior' },
      { id: 'magician', label: 'Magician' },
      { id: 'bowman', label: 'Bowman' },
      { id: 'thief', label: 'Thief' },
      { id: 'pirate', label: 'Pirate' },
    ]);
  });

  it('maps Free Market room IDs the same way as KuroMS Market', () => {
    expect(getFreeMarketRoom(910000001)).toBe(1);
    expect(getFreeMarketRoom(910000002)).toBe(2);
    expect(getFreeMarketRoom(910000020)).toBe(20);
    expect(getFreeMarketRoom(910000022)).toBe(22);
    expect(getFreeMarketRoom(910000000)).toBeNull();
    expect(getFreeMarketRoom(910000023)).toBeNull();
    expect(getFreeMarketRoom(null)).toBeNull();
  });

  it('keeps all jobs, computes median and quartiles, and combines duplicate shop rows', () => {
    const snapshot = aggregateHyperMarket(
      {
        1: [
          listingRow({ shopOwner: 'ShopA', bundles: 5, pricePerBundle: 100 }),
          listingRow({ shopOwner: 'ShopA', bundles: 2, pricePerBundle: 100 }),
          listingRow({ shopOwner: 'ShopB', bundles: 4, pricePerBundle: 50 }),
          listingRow({ shopOwner: 'ShopC', bundles: 2, pricePerBundle: 30 }),
          listingRow({
            shopOwner: 'MesoShop',
            currency: 'MESO',
            pricePerBundle: 1,
          }),
          listingRow({ shopOwner: 'ZeroQty', quantityPerBundle: 0 }),
          listingRow({ itemId: 9999999, shopOwner: 'UnknownItem' }),
        ],
        2: [
          // Hero Hyper 1 ID appears under the wrong tier query and must be ignored.
          listingRow({ shopOwner: 'WrongTier' }),
        ],
        3: [
          listingRow({
            itemId: 4037065,
            itemName: "FP Mage's Hyper 3",
            shopOwner: 'BulkShop',
            bundles: 1,
            pricePerBundle: 18000,
            quantityPerBundle: 10000,
          }),
        ],
      },
      123456,
    );

    expect(snapshot.fetchedAt).toBe(123456);
    expect(snapshot.tiers[1]).toHaveLength(HYPER_JOBS.length);
    expect(snapshot.tiers[2]).toHaveLength(HYPER_JOBS.length);
    expect(snapshot.tiers[3]).toHaveLength(HYPER_JOBS.length);

    const hero = snapshot.tiers[1].find((row) => row.jobId === 'hero');
    expect(hero).toMatchObject({
      tier: 1,
      baseClass: 'warrior',
      itemId: 4037000,
      medianPp: 50,
      lowestPp: 30,
      p25Pp: 40,
      p75Pp: 75,
      listingCount: 3,
      shopCount: 3,
      stock: 13,
    });
    expect(hero?.listings.map((listing) => listing.unitPrice)).toEqual([
      30, 50, 100,
    ]);
    expect(
      hero?.listings.find((listing) => listing.shopOwner === 'ShopA')?.stock,
    ).toBe(7);
    expect(hero?.listings.some((listing) => listing.shopOwner === 'MesoShop')).toBe(
      false,
    );

    const paladin = snapshot.tiers[1].find((row) => row.jobId === 'paladin');
    expect(paladin).toMatchObject({
      medianPp: null,
      lowestPp: null,
      p25Pp: null,
      p75Pp: null,
      listingCount: 0,
      shopCount: 0,
      stock: 0,
    });
    expect(paladin?.listings).toEqual([]);

    const heroHyper2 = snapshot.tiers[2].find((row) => row.jobId === 'hero');
    expect(heroHyper2?.listingCount).toBe(0);

    const fpHyper3 = snapshot.tiers[3].find((row) => row.jobId === 'fp-arch-mage');
    expect(fpHyper3).toMatchObject({
      baseClass: 'magician',
      medianPp: 1.8,
      lowestPp: 1.8,
      p25Pp: null,
      p75Pp: null,
      listingCount: 1,
      shopCount: 1,
      stock: 10000,
    });
    expect(fpHyper3?.listings[0].unitPrice).toBe(1.8);
  });
});

describe('fetchHyperMarketSnapshot', () => {
  it('posts the three Hyper searches and aggregates their rows', async () => {
    const bodies: Array<Record<string, unknown>> = [];
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)));
      const itemName = String(bodies[bodies.length - 1].itemName);
      return jsonResponse({
        success: true,
        source: 'game_server',
        total: itemName === 'Hyper 1' ? 1 : 0,
        data:
          itemName === 'Hyper 1'
            ? [listingRow({ pricePerBundle: 25, price: 25, bundles: 3 })]
            : [],
      });
    }) as unknown as typeof fetch;

    const snapshot = await fetchHyperMarketSnapshot({
      fetcher,
      now: () => 999,
    });

    expect(fetcher).toHaveBeenCalledTimes(3);
    for (const call of (fetcher as unknown as ReturnType<typeof vi.fn>).mock.calls) {
      expect(call[0]).toBe(HYPER_MARKET_API_URL);
      expect((call[1] as RequestInit).method).toBe('POST');
    }
    expect(bodies).toEqual([
      {
        itemName: 'Hyper 1',
        itemId: null,
        minPrice: null,
        maxPrice: null,
        sortBy: 'relevance',
      },
      {
        itemName: 'Hyper 2',
        itemId: null,
        minPrice: null,
        maxPrice: null,
        sortBy: 'relevance',
      },
      {
        itemName: 'Hyper 3',
        itemId: null,
        minPrice: null,
        maxPrice: null,
        sortBy: 'relevance',
      },
    ]);
    expect(snapshot.fetchedAt).toBe(999);
    expect(snapshot.tiers[1].find((row) => row.jobId === 'hero')).toMatchObject({
      medianPp: 25,
      listingCount: 1,
      stock: 3,
    });
  });

  it('turns network, HTTP, API-code, malformed, and timeout failures into clear errors', async () => {
    const networkFetcher = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    await expect(
      fetchHyperMarketSnapshot({ fetcher: networkFetcher }),
    ).rejects.toThrow('Could not reach the KuroMS market service');

    const httpFetcher = vi.fn(async () =>
      jsonResponse({ success: false }, 503),
    ) as unknown as typeof fetch;
    await expect(
      fetchHyperMarketSnapshot({ fetcher: httpFetcher }),
    ).rejects.toMatchObject({
      message: expect.stringContaining('HTTP 503'),
      status: 503,
    });

    const broadFetcher = vi.fn(async () =>
      jsonResponse({ success: false, code: 'MARKET_SEARCH_TOO_BROAD' }),
    ) as unknown as typeof fetch;
    await expect(
      fetchHyperMarketSnapshot({ fetcher: broadFetcher }),
    ).rejects.toMatchObject({
      message: expect.stringContaining('too broad'),
      code: 'MARKET_SEARCH_TOO_BROAD',
    });

    const malformedFetcher = vi.fn(async () =>
      jsonResponse({ success: true, data: 'not-an-array' }),
    ) as unknown as typeof fetch;
    await expect(
      fetchHyperMarketSnapshot({ fetcher: malformedFetcher }),
    ).rejects.toBeInstanceOf(HyperMarketFetchError);

    vi.useFakeTimers();
    const hangingFetcher = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    ) as unknown as typeof fetch;
    const pending = fetchHyperMarketSnapshot({ fetcher: hangingFetcher });
    const assertion = expect(pending).rejects.toThrow('took too long to respond');
    await vi.advanceTimersByTimeAsync(HYPER_PRICE_TIMEOUT_MS);
    await assertion;
  });
});

describe('Hyper market cache', () => {
  it('round-trips snapshots through storage and treats corrupt or old entries as missing', () => {
    const storage = fakeStorage();
    const snapshot = emptySnapshot(1000);

    writeHyperMarketCache(snapshot, storage);
    clearHyperMarketCache(null);
    expect(readHyperMarketCache(storage)).toEqual(snapshot);

    storage.setItem('kuroms-regular-hyper-prices-v1', '{not json');
    clearHyperMarketCache(null);
    expect(readHyperMarketCache(storage)).toBeNull();

    storage.setItem(
      'kuroms-regular-hyper-prices-v1',
      JSON.stringify({ version: 99, snapshot }),
    );
    clearHyperMarketCache(null);
    expect(readHyperMarketCache(storage)).toBeNull();
  });

  it('uses fresh cache, refetches stale cache, and bypasses cache on forceRefresh', async () => {
    const storage = fakeStorage();
    const cached = emptySnapshot(1_000_000);
    writeHyperMarketCache(cached, storage);
    clearHyperMarketCache(null);

    const fetcherMock = vi.fn(async () =>
      jsonResponse({ success: true, data: [] }),
    );
    const fetcher = fetcherMock as unknown as typeof fetch;

    const fresh = await loadHyperMarketSnapshot({
      storage,
      fetcher,
      now: () => 1_000_000 + HYPER_PRICE_CACHE_MS - 1,
    });
    expect(fresh).toEqual(cached);
    expect(fetcherMock).not.toHaveBeenCalled();

    const staleNow = 1_000_000 + HYPER_PRICE_CACHE_MS;
    const refreshed = await loadHyperMarketSnapshot({
      storage,
      fetcher,
      now: () => staleNow,
    });
    expect(fetcherMock).toHaveBeenCalledTimes(3);
    expect(refreshed.fetchedAt).toBe(staleNow);

    fetcherMock.mockClear();
    const forcedNow = staleNow + 1000;
    const forced = await loadHyperMarketSnapshot({
      storage,
      fetcher,
      forceRefresh: true,
      now: () => forcedNow,
    });
    expect(fetcherMock).toHaveBeenCalledTimes(3);
    expect(forced.fetchedAt).toBe(forcedNow);
  });

  it('reports freshness and manual cooldown boundaries', () => {
    const snapshot = emptySnapshot(1_000_000);
    expect(isHyperMarketSnapshotFresh(snapshot, 1_000_000)).toBe(true);
    expect(
      isHyperMarketSnapshotFresh(
        snapshot,
        1_000_000 + HYPER_PRICE_CACHE_MS - 1,
      ),
    ).toBe(true);
    expect(
      isHyperMarketSnapshotFresh(snapshot, 1_000_000 + HYPER_PRICE_CACHE_MS),
    ).toBe(false);
    expect(isHyperMarketSnapshotFresh(snapshot, 999_999)).toBe(false);

    expect(getHyperManualCooldownRemaining(null, 1_000_000)).toBe(0);
    expect(getHyperManualCooldownRemaining(snapshot, 1_000_000)).toBe(
      HYPER_PRICE_MANUAL_COOLDOWN_MS,
    );
    expect(
      getHyperManualCooldownRemaining(
        snapshot,
        1_000_000 + HYPER_PRICE_MANUAL_COOLDOWN_MS,
      ),
    ).toBe(0);
  });
});
