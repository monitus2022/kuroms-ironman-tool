import {
  HYPER_JOBS,
  HYPER_TIERS,
  getHyperItemId,
  getHyperTierLabel,
  isHyperBaseClassId,
  type HyperBaseClassId,
  type HyperJobDef,
  type HyperTier,
} from '../data/hyperItems';

export const HYPER_MARKET_API_URL = 'https://playkuro.com/api/market/owl-search';
export const HYPER_PRICE_CACHE_MS = 15 * 60_000;
export const HYPER_PRICE_MANUAL_COOLDOWN_MS = 30_000;
export const HYPER_PRICE_TIMEOUT_MS = 20_000;
export const HYPER_PRICE_CACHE_STORAGE_KEY = 'kuroms-regular-hyper-prices-v1';
export const FREE_MARKET_MAP_ID_BASE = 910_000_000;
export const FREE_MARKET_ROOM_COUNT = 22;

const HYPER_PRICE_CACHE_VERSION = 2;

export interface HyperMarketListing {
  shopOwner: string;
  channel: number | null;
  mapId: number | null;
  unitPrice: number;
  stock: number;
}

export interface HyperPriceRow {
  jobId: string;
  job: string;
  baseClass: HyperBaseClassId;
  tier: HyperTier;
  itemId: number;
  medianPp: number | null;
  lowestPp: number | null;
  p25Pp: number | null;
  p75Pp: number | null;
  listingCount: number;
  shopCount: number;
  stock: number;
  listings: HyperMarketListing[];
}

export interface HyperMarketSnapshot {
  fetchedAt: number;
  tiers: Record<HyperTier, HyperPriceRow[]>;
}

export class HyperMarketFetchError extends Error {
  status?: number;
  code?: string;

  constructor(message: string, options?: { status?: number; code?: string }) {
    super(message);
    this.name = 'HyperMarketFetchError';
    this.status = options?.status;
    this.code = options?.code;
  }
}

interface HyperJobIndexEntry {
  job: HyperJobDef;
  tier: HyperTier;
  itemId: number;
}

const HYPER_JOB_INDEX = new Map<number, HyperJobIndexEntry>(
  HYPER_JOBS.flatMap((job) =>
    HYPER_TIERS.map((tier) => {
      const itemId = Number(getHyperItemId(job, tier));
      return [itemId, { job, tier, itemId }] as const;
    }),
  ),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function positiveNumber(value: unknown): number | null {
  const parsed = finiteNumber(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

function optionalInteger(value: unknown): number | null {
  const parsed = finiteNumber(value);
  return parsed !== null && Number.isInteger(parsed) ? parsed : null;
}

function computeQuantile(sorted: number[], fraction: number): number | null {
  if (sorted.length === 0) return null;
  if (sorted.length === 1) return sorted[0];
  const position = (sorted.length - 1) * fraction;
  const base = Math.floor(position);
  const rest = position - base;
  const lower = sorted[base];
  const upper = sorted[Math.min(base + 1, sorted.length - 1)];
  return lower + (upper - lower) * rest;
}

function buildPriceRow(
  job: HyperJobDef,
  tier: HyperTier,
  listings: HyperMarketListing[],
): HyperPriceRow {
  const itemId = Number(getHyperItemId(job, tier));
  const sortedListings = [...listings].sort(
    (a, b) =>
      a.unitPrice - b.unitPrice ||
      a.shopOwner.localeCompare(b.shopOwner) ||
      (a.channel ?? 0) - (b.channel ?? 0) ||
      (a.mapId ?? 0) - (b.mapId ?? 0),
  );
  const prices = sortedListings
    .map((listing) => listing.unitPrice)
    .sort((a, b) => a - b);
  const shopKeys = new Set(
    sortedListings.map(
      (listing) =>
        `${listing.shopOwner}|${listing.channel ?? ''}|${listing.mapId ?? ''}`,
    ),
  );
  return {
    jobId: job.jobId,
    job: job.job,
    baseClass: job.baseClass,
    tier,
    itemId,
    medianPp: computeQuantile(prices, 0.5),
    lowestPp: prices[0] ?? null,
    p25Pp: prices.length >= 3 ? computeQuantile(prices, 0.25) : null,
    p75Pp: prices.length >= 3 ? computeQuantile(prices, 0.75) : null,
    listingCount: sortedListings.length,
    shopCount: shopKeys.size,
    stock: sortedListings.reduce((sum, listing) => sum + listing.stock, 0),
    listings: sortedListings,
  };
}

/**
 * Aggregate raw KuroMS Market owl-search rows into one fixed row per job/tier.
 * Only Perfect Pitch listings for the curated Hyper item IDs are counted.
 * Repeated rows from the same shop at the same unit price are combined.
 */
export function aggregateHyperMarket(
  rowsByTier: Record<HyperTier, unknown[]>,
  fetchedAt: number,
): HyperMarketSnapshot {
  const groupedByJob = new Map<string, Map<string, HyperMarketListing>>();

  for (const tier of HYPER_TIERS) {
    const rows = rowsByTier[tier];
    if (!Array.isArray(rows)) continue;
    for (const raw of rows) {
      if (!isRecord(raw) || raw.currency !== 'PERFECT_PITCH') continue;
      const itemId = finiteNumber(raw.itemId);
      if (itemId === null) continue;
      const indexEntry = HYPER_JOB_INDEX.get(itemId);
      if (!indexEntry || indexEntry.tier !== tier) continue;

      const pricePerBundle =
        positiveNumber(raw.pricePerBundle) ?? positiveNumber(raw.price);
      const quantityPerBundle = positiveNumber(raw.quantityPerBundle);
      const bundles = positiveNumber(raw.bundles);
      if (
        pricePerBundle === null ||
        quantityPerBundle === null ||
        bundles === null
      ) {
        continue;
      }

      const unitPrice = pricePerBundle / quantityPerBundle;
      const stock = bundles * quantityPerBundle;
      if (!Number.isFinite(unitPrice) || !Number.isFinite(stock)) continue;

      const shopOwner =
        typeof raw.shopOwner === 'string' && raw.shopOwner.trim()
          ? raw.shopOwner.trim()
          : 'Unknown shop';
      const channel = optionalInteger(raw.channel);
      const mapId = optionalInteger(raw.mapId);
      const jobKey = `${tier}:${itemId}`;
      const listingKey = `${shopOwner}|${channel ?? ''}|${mapId ?? ''}|${unitPrice.toFixed(6)}`;
      let jobListings = groupedByJob.get(jobKey);
      if (!jobListings) {
        jobListings = new Map<string, HyperMarketListing>();
        groupedByJob.set(jobKey, jobListings);
      }
      const existing = jobListings.get(listingKey);
      if (existing) {
        existing.stock += stock;
        existing.unitPrice = unitPrice;
        existing.channel = channel;
        existing.mapId = mapId;
      } else {
        jobListings.set(listingKey, {
          shopOwner,
          channel,
          mapId,
          unitPrice,
          stock,
        });
      }
    }
  }

  const tiers = {} as Record<HyperTier, HyperPriceRow[]>;
  for (const tier of HYPER_TIERS) {
    tiers[tier] = HYPER_JOBS.map((job) => {
      const itemId = Number(getHyperItemId(job, tier));
      const listings = groupedByJob.get(`${tier}:${itemId}`);
      return buildPriceRow(job, tier, listings ? [...listings.values()] : []);
    });
  }
  return { fetchedAt, tiers };
}

interface OwlSearchPayload {
  success?: unknown;
  data?: unknown;
  code?: unknown;
}

function getPayloadErrorCode(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined;
  const code = (payload as OwlSearchPayload).code;
  return typeof code === 'string' && code.trim() ? code.trim() : undefined;
}

async function fetchTierRows(
  tier: HyperTier,
  fetcher: typeof fetch,
  signal: AbortSignal,
): Promise<unknown[]> {
  let response: Response;
  try {
    response = await fetcher(HYPER_MARKET_API_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        itemName: getHyperTierLabel(tier),
        itemId: null,
        minPrice: null,
        maxPrice: null,
        sortBy: 'relevance',
      }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new HyperMarketFetchError(
      'Could not reach the KuroMS market service. Check your connection and try again.',
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    // Non-JSON error bodies are handled by the status/unexpected checks below.
  }

  const code = getPayloadErrorCode(payload);
  if (!response.ok) {
    throw new HyperMarketFetchError(
      `The KuroMS market service returned HTTP ${response.status}. Try again later.`,
      { status: response.status, code },
    );
  }

  if (!isRecord(payload)) {
    throw new HyperMarketFetchError(
      'The KuroMS market service returned an unexpected response.',
    );
  }
  const searchPayload = payload as OwlSearchPayload;
  if (searchPayload.success !== true || !Array.isArray(searchPayload.data)) {
    if (code === 'MARKET_SEARCH_TOO_BROAD') {
      throw new HyperMarketFetchError(
        'KuroMS Market rejected the Hyper search as too broad. Try again later.',
        { code },
      );
    }
    throw new HyperMarketFetchError(
      code
        ? `KuroMS Market returned an error (${code}). Try again in a moment.`
        : 'The KuroMS market service returned an unexpected response.',
      { code },
    );
  }
  return searchPayload.data;
}

export async function fetchHyperMarketSnapshot(options?: {
  fetcher?: typeof fetch;
  signal?: AbortSignal;
  now?: () => number;
}): Promise<HyperMarketSnapshot> {
  const fetcher = options?.fetcher ?? fetch;
  const now = options?.now ?? Date.now;
  const externalSignal = options?.signal;
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, HYPER_PRICE_TIMEOUT_MS);
  const abortFromCaller = () => controller.abort();
  if (externalSignal?.aborted) {
    controller.abort();
  } else {
    externalSignal?.addEventListener('abort', abortFromCaller, { once: true });
  }

  try {
    const [hyper1, hyper2, hyper3] = await Promise.all(
      HYPER_TIERS.map((tier) => fetchTierRows(tier, fetcher, controller.signal)),
    );
    return aggregateHyperMarket(
      { 1: hyper1, 2: hyper2, 3: hyper3 },
      now(),
    );
  } catch (error) {
    if (timedOut) {
      throw new HyperMarketFetchError(
        'KuroMS Market took too long to respond. Try again in a moment.',
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortFromCaller);
  }
}

function isNullableFiniteNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

function isHyperMarketListing(value: unknown): value is HyperMarketListing {
  if (!isRecord(value)) return false;
  return (
    typeof value.shopOwner === 'string' &&
    isNullableFiniteNumber(value.channel) &&
    isNullableFiniteNumber(value.mapId) &&
    typeof value.unitPrice === 'number' &&
    Number.isFinite(value.unitPrice) &&
    typeof value.stock === 'number' &&
    Number.isFinite(value.stock)
  );
}

function isHyperPriceRow(value: unknown, tier: HyperTier): value is HyperPriceRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.jobId === 'string' &&
    typeof value.job === 'string' &&
    isHyperBaseClassId(value.baseClass) &&
    value.tier === tier &&
    typeof value.itemId === 'number' &&
    Number.isFinite(value.itemId) &&
    isNullableFiniteNumber(value.medianPp) &&
    isNullableFiniteNumber(value.lowestPp) &&
    isNullableFiniteNumber(value.p25Pp) &&
    isNullableFiniteNumber(value.p75Pp) &&
    typeof value.listingCount === 'number' &&
    Number.isFinite(value.listingCount) &&
    typeof value.shopCount === 'number' &&
    Number.isFinite(value.shopCount) &&
    typeof value.stock === 'number' &&
    Number.isFinite(value.stock) &&
    Array.isArray(value.listings) &&
    value.listings.every(isHyperMarketListing)
  );
}

export function isHyperMarketSnapshot(value: unknown): value is HyperMarketSnapshot {
  if (!isRecord(value) || typeof value.fetchedAt !== 'number' || !Number.isFinite(value.fetchedAt)) {
    return false;
  }
  if (!isRecord(value.tiers)) return false;
  const tiers = value.tiers;
  return HYPER_TIERS.every((tier) => {
    const rows = tiers[tier];
    return Array.isArray(rows) && rows.every((row) => isHyperPriceRow(row, tier));
  });
}

export function isHyperMarketSnapshotFresh(
  snapshot: HyperMarketSnapshot,
  now = Date.now(),
): boolean {
  const age = now - snapshot.fetchedAt;
  return age >= 0 && age < HYPER_PRICE_CACHE_MS;
}

export function getHyperManualCooldownRemaining(
  snapshot: HyperMarketSnapshot | null,
  now = Date.now(),
): number {
  if (!snapshot) return 0;
  return Math.max(0, snapshot.fetchedAt + HYPER_PRICE_MANUAL_COOLDOWN_MS - now);
}

/**
 * KuroMS Market displays Free Market rooms as FM1–FM22 for mapIds
 * 910000001–910000022 (verified against the live market UI).
 */
export function getFreeMarketRoom(mapId: number | null): number | null {
  if (mapId === null || !Number.isInteger(mapId)) return null;
  const room = mapId - FREE_MARKET_MAP_ID_BASE;
  return room >= 1 && room <= FREE_MARKET_ROOM_COUNT ? room : null;
}

interface StoredHyperPriceCache {
  version: number;
  snapshot: HyperMarketSnapshot;
}

let memoryCache: HyperMarketSnapshot | null = null;
let inFlightSnapshot: Promise<HyperMarketSnapshot> | null = null;

type CacheReader = Pick<Storage, 'getItem'>;
type CacheWriter = Pick<Storage, 'setItem'>;
type CacheRemover = Pick<Storage, 'removeItem'>;

function resolveStorage<T>(storage: T | null | undefined): T | null {
  if (storage !== undefined) return storage;
  try {
    return (globalThis.localStorage as T | undefined) ?? null;
  } catch {
    return null;
  }
}

export function readHyperMarketCache(
  storage?: CacheReader | null,
): HyperMarketSnapshot | null {
  if (memoryCache) return memoryCache;
  const store = resolveStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(HYPER_PRICE_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      parsed.version !== HYPER_PRICE_CACHE_VERSION ||
      !isHyperMarketSnapshot(parsed.snapshot)
    ) {
      return null;
    }
    memoryCache = parsed.snapshot;
    return parsed.snapshot;
  } catch {
    return null;
  }
}

export function writeHyperMarketCache(
  snapshot: HyperMarketSnapshot,
  storage?: CacheWriter | null,
): void {
  memoryCache = snapshot;
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    const payload: StoredHyperPriceCache = {
      version: HYPER_PRICE_CACHE_VERSION,
      snapshot,
    };
    store.setItem(HYPER_PRICE_CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage failures (private browsing / quota / blocked storage).
  }
}

export function clearHyperMarketCache(storage?: CacheRemover | null): void {
  memoryCache = null;
  inFlightSnapshot = null;
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(HYPER_PRICE_CACHE_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export async function loadHyperMarketSnapshot(options?: {
  forceRefresh?: boolean;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
  now?: () => number;
  storage?: (CacheReader & CacheWriter) | null;
}): Promise<HyperMarketSnapshot> {
  const now = options?.now ?? Date.now;
  const cached = readHyperMarketCache(options?.storage);
  if (
    !options?.forceRefresh &&
    cached &&
    isHyperMarketSnapshotFresh(cached, now())
  ) {
    return cached;
  }
  if (inFlightSnapshot) return inFlightSnapshot;
  const request = fetchHyperMarketSnapshot({
    fetcher: options?.fetcher,
    signal: options?.signal,
    now,
  }).then((snapshot) => {
    writeHyperMarketCache(snapshot, options?.storage);
    return snapshot;
  });
  inFlightSnapshot = request;
  try {
    return await request;
  } finally {
    if (inFlightSnapshot === request) inFlightSnapshot = null;
  }
}
