import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  HYPER_BASE_CLASSES,
  HYPER_JOBS,
  HYPER_TIERS,
  getHyperBaseClassLabel,
  getHyperTierLabel,
  type HyperBaseClassId,
  type HyperTier,
} from '../data/hyperItems';
import {
  HYPER_PRICE_CACHE_MS,
  HYPER_PRICE_MANUAL_COOLDOWN_MS,
  getFreeMarketRoom,
  getHyperManualCooldownRemaining,
  isHyperMarketSnapshotFresh,
  loadHyperMarketSnapshot,
  readHyperMarketCache,
  type HyperMarketSnapshot,
  type HyperPriceRow,
} from '../domain/hyperMarket';
import { formatNumber } from '../format';
import { HelpHint } from './HelpHint';

const EMPTY_ROWS: HyperPriceRow[] = [];
const CATEGORY_ORDER = new Map(
  HYPER_BASE_CLASSES.map((baseClass, index) => [baseClass.id, index]),
);
const JOB_ORDER = new Map(
  HYPER_JOBS.map((job, index) => [job.jobId, index]),
);

type SortKey = 'category' | 'median' | 'lowest' | 'listings' | 'stock';
type SortDirection = 'asc' | 'desc';

function formatPriceMagnitude(value: number): string {
  if (value > 0 && value < 0.01) return '<0.01';
  return formatNumber(value, 2);
}

function formatHyperPp(value: number | null): string {
  if (value === null) return '—';
  return `${formatPriceMagnitude(value)} PP`;
}

function formatHyperRange(low: number | null, high: number | null): string {
  if (low === null || high === null) return '—';
  if (low === high) return formatHyperPp(low);
  return `${formatPriceMagnitude(low)}–${formatHyperPp(high)}`;
}

function formatUpdatedLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getSortValue(row: HyperPriceRow, key: SortKey): number | null {
  if (key === 'category') return CATEGORY_ORDER.get(row.baseClass) ?? null;
  if (key === 'median') return row.medianPp;
  if (key === 'lowest') return row.lowestPp;
  if (key === 'listings') return row.listingCount;
  return row.stock;
}

function getJobOrder(row: HyperPriceRow): number {
  return JOB_ORDER.get(row.jobId) ?? Number.MAX_SAFE_INTEGER;
}

function getAriaSort(
  key: SortKey,
  sortKey: SortKey,
  sortDir: SortDirection,
): 'ascending' | 'descending' | 'none' {
  if (key !== sortKey) return 'none';
  return sortDir === 'asc' ? 'ascending' : 'descending';
}

export function HyperPricesTab() {
  const [snapshot, setSnapshot] = useState<HyperMarketSnapshot | null>(() =>
    readHyperMarketCache(),
  );
  const [loading, setLoading] = useState(
    () => !snapshot || !isHyperMarketSnapshotFresh(snapshot),
  );
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [selectedTier, setSelectedTier] = useState<HyperTier>(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    HyperBaseClassId | 'all'
  >('all');
  const [sortKey, setSortKey] = useState<SortKey>('category');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [expandedItemId, setExpandedItemId] = useState<number | null>(null);

  useEffect(() => {
    if (refreshNonce === 0 && snapshot && isHyperMarketSnapshotFresh(snapshot)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadHyperMarketSnapshot({ forceRefresh: refreshNonce > 0 })
      .then((nextSnapshot) => {
        if (cancelled) return;
        setSnapshot(nextSnapshot);
        setClock(Date.now());
        setLoading(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        if (
          loadError instanceof DOMException &&
          loadError.name === 'AbortError'
        ) {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Could not load Hyper prices. Try again in a moment.',
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshNonce]);

  useEffect(() => {
    if (!snapshot) return;
    const until = snapshot.fetchedAt + HYPER_PRICE_MANUAL_COOLDOWN_MS;
    if (Date.now() >= until) return;
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      setClock(now);
      if (now >= until) window.clearInterval(intervalId);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [snapshot]);

  const tierRows = snapshot ? snapshot.tiers[selectedTier] : EMPTY_ROWS;
  const visibleRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const filtered = tierRows.filter(
      (row) =>
        (categoryFilter === 'all' || row.baseClass === categoryFilter) &&
        (!normalizedSearch || row.job.toLowerCase().includes(normalizedSearch)),
    );
    const direction = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const aValue = getSortValue(a, sortKey);
      const bValue = getSortValue(b, sortKey);
      if (aValue === null && bValue === null) {
        return getJobOrder(a) - getJobOrder(b);
      }
      if (aValue === null) return 1;
      if (bValue === null) return -1;
      if (aValue !== bValue) return (aValue - bValue) * direction;
      return getJobOrder(a) - getJobOrder(b);
    });
  }, [tierRows, search, categoryFilter, sortKey, sortDir]);

  const activeJobs = tierRows.filter((row) => row.listingCount > 0).length;
  const totalListings = tierRows.reduce((sum, row) => sum + row.listingCount, 0);
  const totalShops = new Set(
    tierRows.flatMap((row) =>
      row.listings.map(
        (listing) =>
          `${listing.shopOwner}|${listing.channel ?? ''}|${listing.mapId ?? ''}`,
      ),
    ),
  ).size;

  const cooldownMs = getHyperManualCooldownRemaining(snapshot, clock);
  const cooldownSeconds = Math.ceil(cooldownMs / 1000);
  const refreshDisabled = loading || cooldownSeconds > 0;
  const refreshLabel = loading
    ? 'Refreshing…'
    : cooldownSeconds > 0
      ? `Refresh in ${cooldownSeconds}s`
      : 'Refresh prices';

  const triggerRefresh = () => {
    if (refreshDisabled) return;
    setRefreshNonce((value) => value + 1);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((previous) => (previous === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const renderSortButton = (key: SortKey, label: string) => (
    <button
      type="button"
      className={`hyper-sort-button${sortKey === key ? ' active' : ''}`}
      onClick={() => handleSort(key)}
    >
      <span>{label}</span>
      <span className="hyper-sort-arrow" aria-hidden="true">
        {sortKey === key ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
      </span>
    </button>
  );

  return (
    <section
      className="card hyper-prices-card"
      aria-labelledby="hyper-prices-title"
      aria-busy={loading}
    >
      <div className="card-header hyper-prices-header">
        <div>
          <div className="card-title">
            <h2 id="hyper-prices-title">Hyper ETC Prices</h2>
            <HelpHint text="Current active Perfect Pitch listings from KuroMS Market for every job's Hyper 1, 2, and 3 ETC. Category is the job's base class in the fixed order Warrior, Magician, Bowman, Thief, Pirate; rows default to that category order, then job ID order. Typical price is the median across listings; Lowest is the cheapest active unit listing; P25–P75 is the middle half of listings and is shown when at least 3 exist. Unit price = bundle price ÷ bundle quantity. Duplicate rows from the same shop at the same unit price are combined so one shop does not skew the median. FM Room is derived from the KuroMS Market map ID (910000000 + room) and matches KuroMS Market's displayed FM1–FM22 labels. All 40 jobs stay listed even when they have no active listings. Only current active listings are shown; price history is not stored." />
          </div>
          <p className="hyper-prices-subtitle">
            Current Perfect Pitch listings for all 40 jobs · Hyper 1/2/3 ·
            regular server
          </p>
        </div>
        <div className="hyper-header-actions">
          <span className="badge">PP only</span>
          <button
            type="button"
            className="secondary-button hyper-refresh-button"
            disabled={refreshDisabled}
            title={
              cooldownSeconds > 0
                ? `Manual refresh is available again in ${cooldownSeconds}s`
                : `Bypass the ${HYPER_PRICE_CACHE_MS / 60_000}-minute cache and fetch fresh KuroMS Market listings`
            }
            onClick={triggerRefresh}
          >
            {refreshLabel}
          </button>
        </div>
      </div>

      {error && (
        <div className="hyper-error" role="alert">
          <p>
            {snapshot
              ? `Could not refresh prices: ${error} Showing cached prices from ${formatUpdatedLabel(snapshot.fetchedAt)}.`
              : error}
          </p>
          <button
            type="button"
            className="secondary-button hyper-retry-button"
            onClick={() => setRefreshNonce((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {!snapshot && loading && (
        <p className="hyper-loading" role="status">
          Loading Hyper prices…
        </p>
      )}

      {snapshot && (
        <>
          <div className="hyper-controls">
            <label className="field hyper-search-field">
              <span>Search job</span>
              <input
                type="search"
                value={search}
                placeholder="e.g. Hero, Bishop, Adele"
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label className="field hyper-category-field">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(
                    event.target.value as HyperBaseClassId | 'all',
                  )
                }
              >
                <option value="all">All categories</option>
                {HYPER_BASE_CLASSES.map((baseClass) => (
                  <option key={baseClass.id} value={baseClass.id}>
                    {baseClass.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="field hyper-tier-field">
              <span>Hyper tier</span>
              <div
                className="hyper-tier-tabs"
                role="group"
                aria-label="Hyper tier"
              >
                {HYPER_TIERS.map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={`hyper-tier-button${
                      selectedTier === tier ? ' active' : ''
                    }`}
                    aria-pressed={selectedTier === tier}
                    onClick={() => {
                      setSelectedTier(tier);
                      setExpandedItemId(null);
                    }}
                  >
                    {getHyperTierLabel(tier)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="hyper-summary" aria-live="polite">
            <p>
              <strong>{formatNumber(activeJobs, 0)}</strong> of{' '}
              {HYPER_JOBS.length} jobs listed ·{' '}
              <strong>{formatNumber(totalListings, 0)}</strong> listings ·{' '}
              <strong>{formatNumber(totalShops, 0)}</strong> shops
            </p>
            <p className="hyper-meta">
              Updated {formatUpdatedLabel(snapshot.fetchedAt)} · auto-refreshes
              every {HYPER_PRICE_CACHE_MS / 60_000} min
              {loading ? ' · refreshing…' : ''}
            </p>
          </div>

          <p className="hyper-methodology">
            Typical price is the median of active PP listings; duplicate
            same-shop rows at the same price are combined. Range (P25–P75)
            appears with at least 3 listings. Category is the job&apos;s base
            class. Default order is Category (Warrior → Pirate), then job order.
          </p>

          {visibleRows.length === 0 ? (
            <p className="hyper-empty">
              No jobs match
              {search.trim() ? ` “${search.trim()}”` : ''}
              {categoryFilter !== 'all'
                ? ` in ${getHyperBaseClassLabel(categoryFilter)}`
                : ''}
              .
            </p>
          ) : (
            <div className="table-wrap hyper-table-wrap">
              <table
                className="hyper-price-table"
                aria-label={`Hyper ETC prices for ${getHyperTierLabel(selectedTier)}`}
              >
                <thead>
                  <tr>
                    <th scope="col">Job</th>
                    <th
                      scope="col"
                      aria-sort={getAriaSort('category', sortKey, sortDir)}
                    >
                      {renderSortButton('category', 'Category')}
                    </th>
                    <th
                      scope="col"
                      className="num"
                      aria-sort={getAriaSort('median', sortKey, sortDir)}
                    >
                      {renderSortButton('median', 'Typical (median PP)')}
                    </th>
                    <th
                      scope="col"
                      className="num"
                      aria-sort={getAriaSort('lowest', sortKey, sortDir)}
                    >
                      {renderSortButton('lowest', 'Lowest PP')}
                    </th>
                    <th scope="col" className="num">
                      Range (P25–P75)
                    </th>
                    <th
                      scope="col"
                      className="num"
                      aria-sort={getAriaSort('listings', sortKey, sortDir)}
                    >
                      {renderSortButton('listings', 'Listings / Shops')}
                    </th>
                    <th
                      scope="col"
                      className="num"
                      aria-sort={getAriaSort('stock', sortKey, sortDir)}
                    >
                      {renderSortButton('stock', 'Stock')}
                    </th>
                    <th scope="col" className="hyper-details-heading">
                      Listings
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => {
                    const isEmpty = row.listingCount === 0;
                    const expanded = expandedItemId === row.itemId;
                    const listingsId = `hyper-listings-${row.itemId}`;
                    return (
                      <Fragment key={row.itemId}>
                        <tr
                          className={`hyper-price-row${isEmpty ? ' is-empty' : ''}`}
                        >
                          <th scope="row" className="hyper-job-cell">
                            {row.job}
                          </th>
                          <td>
                            <span
                              className={`hyper-category-badge is-${row.baseClass}`}
                            >
                              {getHyperBaseClassLabel(row.baseClass)}
                            </span>
                          </td>
                          <td className="num hyper-median-cell">
                            {row.medianPp !== null ? (
                              <strong>{formatHyperPp(row.medianPp)}</strong>
                            ) : (
                              <span className="hyper-no-listings">
                                No active listings
                              </span>
                            )}
                          </td>
                          <td className="num">
                            {formatHyperPp(row.lowestPp)}
                          </td>
                          <td className="num">
                            {formatHyperRange(row.p25Pp, row.p75Pp)}
                          </td>
                          <td className="num">
                            {isEmpty
                              ? '—'
                              : `${formatNumber(row.listingCount, 0)} listing${
                                  row.listingCount === 1 ? '' : 's'
                                } · ${formatNumber(row.shopCount, 0)} shop${
                                  row.shopCount === 1 ? '' : 's'
                                }`}
                          </td>
                          <td className="num">
                            {row.stock > 0
                              ? formatNumber(row.stock, 0)
                              : '—'}
                          </td>
                          <td className="hyper-details-cell">
                            {isEmpty ? (
                              '—'
                            ) : (
                              <button
                                type="button"
                                className="secondary-button hyper-expand-button"
                                aria-expanded={expanded}
                                aria-controls={listingsId}
                                aria-label={`${
                                  expanded ? 'Hide' : 'Show'
                                } active listings for ${row.job} ${getHyperTierLabel(
                                  row.tier,
                                )}`}
                                onClick={() =>
                                  setExpandedItemId(expanded ? null : row.itemId)
                                }
                              >
                                {expanded ? 'Hide' : 'Listings'}
                              </button>
                            )}
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="hyper-listings-row" id={listingsId}>
                            <td colSpan={8}>
                              <div className="hyper-listings-panel">
                                <div className="hyper-listings-head">
                                  <strong>
                                    {row.job} ·{' '}
                                    {getHyperTierLabel(row.tier)} active
                                    listings
                                  </strong>
                                  <span>
                                    {formatNumber(row.listingCount, 0)} listing
                                    {row.listingCount === 1 ? '' : 's'} from{' '}
                                    {formatNumber(row.shopCount, 0)} shop
                                    {row.shopCount === 1 ? '' : 's'} ·{' '}
                                    {formatNumber(row.stock, 0)} units
                                  </span>
                                </div>
                                <div className="table-wrap hyper-listings-wrap">
                                  <table
                                    className="hyper-listings-table"
                                    aria-label={`${row.job} ${getHyperTierLabel(
                                      row.tier,
                                    )} active listings`}
                                  >
                                    <thead>
                                      <tr>
                                        <th scope="col" className="num">
                                          Unit price
                                        </th>
                                        <th scope="col" className="num">
                                          Stock
                                        </th>
                                        <th scope="col">Shop</th>
                                        <th scope="col" className="num">
                                          Channel
                                        </th>
                                        <th
                                          scope="col"
                                          className="num"
                                          title="Derived from KuroMS Market map IDs 910000001–910000022, displayed as FM1–FM22 on KuroMS Market"
                                        >
                                          FM Room
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {row.listings.map((listing) => {
                                        const room = getFreeMarketRoom(
                                          listing.mapId,
                                        );
                                        return (
                                          <tr
                                            key={`${listing.shopOwner}|${listing.channel ?? ''}|${listing.mapId ?? ''}|${listing.unitPrice}`}
                                          >
                                            <td className="num">
                                              <strong>
                                                {formatHyperPp(listing.unitPrice)}
                                              </strong>
                                            </td>
                                            <td className="num">
                                              {formatNumber(listing.stock, 0)}
                                            </td>
                                            <td>{listing.shopOwner}</td>
                                            <td className="num">
                                              {listing.channel ?? '—'}
                                            </td>
                                            <td
                                              className="num"
                                              title={
                                                listing.mapId !== null
                                                  ? `KuroMS map ID ${listing.mapId}`
                                                  : undefined
                                              }
                                            >
                                              {room !== null
                                                ? `FM${room}`
                                                : listing.mapId !== null
                                                  ? `Map ${formatNumber(listing.mapId, 0)}`
                                                  : '—'}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
