import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BASE_CLASSES } from '../domain/jobCatalog';
import { formatCharacterPlaytime } from '../domain/characterInfo';
import { formatNumber, formatPercent } from '../format';
import {
  ENDGAME_MIN_LEVEL,
  RANKING_PAGE_SIZE,
  filterRankingPlayers,
  loadEndgameRankings,
  paginateRankingPlayers,
  parseRankingClassOption,
  rankRankingPlayers,
  sortRankingPlayers,
  type RankingDataset,
  type RankingSortKey,
  type RankingStatusFilter,
} from '../domain/rankings';

const STATUS_OPTIONS: Array<{ value: RankingStatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'hardcore', label: 'Hardcore' },
  { value: 'fallen', label: 'Fallen' },
];

const SORT_OPTIONS: Array<{ value: RankingSortKey; label: string }> = [
  { value: 'level', label: 'Level' },
  { value: 'fame', label: 'Fame' },
  { value: 'quests', label: 'Quests' },
  { value: 'bosses', label: 'Boss kills' },
  { value: 'playtime', label: 'Playtime' },
];

export function RankingsTab() {
  const [dataset, setDataset] = useState<RankingDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RankingStatusFilter>('all');
  const [classValue, setClassValue] = useState('all');
  const [sortKey, setSortKey] = useState<RankingSortKey>('level');
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadEndgameRankings({
      forceRefresh: refreshNonce > 0,
      signal: controller.signal,
    })
      .then((nextDataset) => {
        if (cancelled) return;
        setDataset(nextDataset);
        setLoading(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        if (loadError instanceof DOMException && loadError.name === 'AbortError') {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Could not load Ironman rankings. Try again in a moment.',
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshNonce]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, classValue, sortKey]);

  const classFilter = useMemo(
    () => parseRankingClassOption(classValue),
    [classValue],
  );

  const rankedPlayers = useMemo(() => {
    if (!dataset) return [];
    const filtered = filterRankingPlayers(dataset.players, {
      search,
      status: statusFilter,
      classFilter,
    });
    const sorted = sortRankingPlayers(filtered, sortKey);
    return rankRankingPlayers(sorted);
  }, [dataset, search, statusFilter, classFilter, sortKey]);

  const pagination = useMemo(
    () => paginateRankingPlayers(rankedPlayers, page, RANKING_PAGE_SIZE),
    [rankedPlayers, page],
  );

  useEffect(() => {
    if (pagination.page !== page) setPage(pagination.page);
  }, [pagination.page, page]);

  useEffect(() => {
    setPageInput(String(pagination.page));
  }, [pagination.page]);

  const submitPageJump = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const maxPage = Math.max(1, pagination.totalPages);
    const requested = Number.parseInt(pageInput, 10);
    if (!Number.isFinite(requested)) {
      setPageInput(String(pagination.page));
      return;
    }
    const nextPage = Math.min(Math.max(requested, 1), maxPage);
    setPage(nextPage);
    setPageInput(String(nextPage));
  };

  const counts = useMemo(() => {
    const players = dataset?.players ?? [];
    return {
      total: players.length,
      hardcore: players.filter((player) => player.status === 'hardcore').length,
      fallen: players.filter((player) => player.status === 'fallen').length,
    };
  }, [dataset]);

  const pageStart =
    pagination.totalItems === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1;
  const pageEnd = Math.min(
    pagination.page * pagination.pageSize,
    pagination.totalItems,
  );
  const updatedLabel = dataset
    ? new Date(dataset.fetchedAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <section
      className="card rankings-card"
      aria-labelledby="rankings-title"
      aria-busy={loading}
    >
      <div className="card-header rankings-header">
        <div>
          <h2 id="rankings-title">Ironman Rankings</h2>
          <p className="rankings-subtitle">
            Combined Hardcore and Fallen Ironman leaderboard · Lv {ENDGAME_MIN_LEVEL}+
            endgame only
          </p>
        </div>
        <button
          type="button"
          className="secondary-button rankings-refresh-button"
          disabled={loading}
          onClick={() => setRefreshNonce((value) => value + 1)}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="rankings-controls">
        <label className="field rankings-field rankings-search-field">
          <span>Search character</span>
          <input
            type="search"
            value={search}
            placeholder="Search by name"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <div className="field rankings-field rankings-status-field">
          <span>Status</span>
          <div
            className="rankings-status-buttons"
            role="group"
            aria-label="Ironman status filter"
          >
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={[
                  'rankings-status-button',
                  statusFilter === option.value ? 'active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={statusFilter === option.value}
                onClick={() => setStatusFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <label className="field rankings-field">
          <span>Class</span>
          <select
            value={classValue}
            onChange={(event) => setClassValue(event.target.value)}
          >
            <option value="all">All classes</option>
            {BASE_CLASSES.map((baseClass) => (
              <optgroup key={baseClass.id} label={baseClass.label}>
                <option value={`base:${baseClass.id}`}>
                  {baseClass.allLabel}
                </option>
                {baseClass.jobs.map((job) => (
                  <option key={job.id} value={`job:${job.id}`}>
                    {job.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="field rankings-field">
          <span>Sort by</span>
          <select
            value={sortKey}
            onChange={(event) => setSortKey(event.target.value as RankingSortKey)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="rankings-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="secondary-button rankings-refresh-button"
            onClick={() => setRefreshNonce((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {!dataset && loading && (
        <p className="rankings-loading" role="status">
          Loading endgame Ironman rankings…
        </p>
      )}

      {dataset && (
        <>
          <div className="rankings-summary" aria-live="polite">
            <p>
              <strong>{formatNumber(pagination.totalItems, 0)}</strong> matching of{' '}
              <strong>{formatNumber(counts.total, 0)}</strong> Lv {ENDGAME_MIN_LEVEL}+
              Ironmen
            </p>
            <p className="rankings-meta">
              Source: KuroMS public rankings · Pool: {formatNumber(counts.hardcore, 0)}{' '}
              Hardcore · {formatNumber(counts.fallen, 0)} Fallen · updated{' '}
              {updatedLabel ?? '—'}
            </p>
          </div>

          {pagination.pageItems.length === 0 ? (
            <p className="rankings-empty">
              No Lv {ENDGAME_MIN_LEVEL}+ Ironmen match these filters.
            </p>
          ) : (
            <div className="table-wrap rankings-table-wrap">
              <table className="rankings-table" aria-label="Ironman rankings">
                <thead>
                  <tr>
                    <th scope="col" className="num rankings-col-rank">
                      #
                    </th>
                    <th scope="col">Character</th>
                    <th scope="col">Status</th>
                    <th scope="col">Job</th>
                    <th scope="col" className="num">
                      Level
                    </th>
                    <th scope="col" className="num">
                      EXP
                    </th>
                    <th scope="col" className="num">
                      Fame
                    </th>
                    <th scope="col" className="num">
                      Quests
                    </th>
                    <th scope="col" className="num">
                      Boss kills
                    </th>
                    <th scope="col" className="num">
                      Playtime
                    </th>
                    <th scope="col">Guild</th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.pageItems.map((player) => (
                    <tr key={`${player.status}-${player.id}`}>
                      <td className="num rankings-rank">{player.rank}</td>
                      <td>
                        <strong className="rankings-name">{player.name}</strong>
                      </td>
                      <td>
                        <span
                          className={`rankings-status-badge is-${player.status}`}
                          title={
                            player.status === 'hardcore'
                              ? 'Hardcore Ironman'
                              : `Fallen Ironman · ${formatNumber(player.deaths, 0)} deaths`
                          }
                        >
                          {player.status === 'hardcore' ? 'Hardcore' : 'Fallen'}
                        </span>
                      </td>
                      <td>{player.currentJobLabel}</td>
                      <td className="num">{formatNumber(player.level, 0)}</td>
                      <td className="num">{formatPercent(player.expPercent, 2)}</td>
                      <td className="num">{formatNumber(player.fame, 0)}</td>
                      <td className="num">
                        {formatNumber(player.questsCompleted, 0)}
                      </td>
                      <td className="num">
                        {formatNumber(player.bossesKilled, 0)}
                      </td>
                      <td className="num">
                        {formatCharacterPlaytime(player.playtimeMs)}
                      </td>
                      <td>{player.guildName || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="rankings-pagination">
            <span className="rankings-page-info">
              {pagination.totalItems === 0
                ? 'No results'
                : `Showing ${formatNumber(pageStart, 0)}–${formatNumber(pageEnd, 0)} of ${formatNumber(pagination.totalItems, 0)}`}
            </span>
            <div className="rankings-page-buttons">
              <button
                type="button"
                className="secondary-button rankings-page-button"
                disabled={pagination.page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {Math.max(1, pagination.totalPages)}
              </span>
              <button
                type="button"
                className="secondary-button rankings-page-button"
                disabled={
                  pagination.totalPages === 0 ||
                  pagination.page >= pagination.totalPages ||
                  loading
                }
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
              <form className="rankings-page-jump" onSubmit={submitPageJump}>
                <label>
                  <span>Go to page</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, pagination.totalPages)}
                    step={1}
                    value={pageInput}
                    disabled={pagination.totalPages <= 1}
                    aria-label="Page number"
                    onChange={(event) => setPageInput(event.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  className="secondary-button rankings-page-button"
                  disabled={pagination.totalPages <= 1 || loading}
                >
                  Go
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
