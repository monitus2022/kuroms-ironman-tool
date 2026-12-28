import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { BASE_CLASSES } from '../domain/jobCatalog';
import { RankingsGroupButton } from './RankingsGroupButton';
import { formatCharacterPlaytime } from '../domain/characterInfo';
import { formatNumber, formatPercent } from '../format';
import {
  ENDGAME_MIN_LEVEL,
  RANKING_PAGE_SIZE,
  buildRankingDistribution,
  buildRankingLevelDistribution,
  filterRankingPlayers,
  loadEndgameRankings,
  loadGroupIronmanRankings,
  paginateRankingPlayers,
  parseRankingClassOption,
  rankRankingPlayers,
  sortRankingPlayers,
  type RankingDataset,
  type RankingDistributionEntry,
  type RankingStatusFilter,
} from '../domain/rankings';

const STATUS_OPTIONS: Array<{ value: RankingStatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'hardcore', label: 'Hardcore' },
  { value: 'fallen', label: 'Fallen' },
  { value: 'group', label: 'Group Ironman' },
];

const LEVEL_OPTIONS: Array<{ value: number; label: string }> = [
  { value: ENDGAME_MIN_LEVEL, label: `Lv ${ENDGAME_MIN_LEVEL}+` },
  { value: 291, label: 'Lv 291+' },
];

function RankingChartList({
  entries,
  tone,
  ariaLabel,
}: {
  entries: RankingDistributionEntry[];
  tone: 'job' | 'guild' | 'level';
  ariaLabel: string;
}) {
  const maxCount = entries.reduce(
    (maximum, entry) => Math.max(maximum, entry.count),
    0,
  );
  return (
    <ul className="rankings-chart-list" aria-label={ariaLabel}>
      {entries.map((entry) => {
        const width = maxCount > 0 ? (entry.count / maxCount) * 100 : 0;
        const fillClass =
          tone === 'guild'
            ? entry.key === 'no-guild'
              ? 'is-no-guild'
              : 'is-guild'
            : tone === 'level'
              ? 'is-level'
              : `is-${entry.baseClassId ?? 'other'}`;
        return (
          <li className="rankings-chart-row" key={entry.key}>
            <span className="rankings-chart-label" title={entry.label}>
              {entry.label}
            </span>
            <span className="rankings-chart-track" aria-hidden="true">
              {entry.count > 0 && (
                <span
                  className={`rankings-chart-fill ${fillClass}`}
                  style={{ width: `${width}%` }}
                />
              )}
            </span>
            <span
              className="rankings-chart-value"
              aria-label={`${formatNumber(entry.count, 0)} ${
                entry.count === 1 ? 'player' : 'players'
              }, ${formatPercent(entry.percentage, 1)}`}
            >
              {formatNumber(entry.count, 0)}{' '}
              <small>{formatPercent(entry.percentage, 1)}</small>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

interface RankingsTabProps {
  onLookupCharacter: (ign: string, playerId?: number) => void;
}

export function RankingsTab({ onLookupCharacter }: RankingsTabProps) {
  const [dataset, setDataset] = useState<RankingDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [includeGroupIronman, setIncludeGroupIronman] = useState(false);
  const [groupDataset, setGroupDataset] = useState<RankingDataset | null>(null);
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [groupNonce, setGroupNonce] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RankingStatusFilter>('all');
  const [minLevel, setMinLevel] = useState(ENDGAME_MIN_LEVEL);
  const [classValue, setClassValue] = useState('all');
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const classPickerRef = useRef<HTMLDivElement>(null);
  const classPickerButtonRef = useRef<HTMLButtonElement>(null);
  const [rankingsView, setRankingsView] = useState<'leaderboard' | 'infographics'>(
    'leaderboard',
  );
  const [jobChartMode, setJobChartMode] = useState<'base-class' | 'job'>(
    'job',
  );
  const [showAllJobs, setShowAllJobs] = useState(false);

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
    if (!includeGroupIronman) {
      setGroupLoading(false);
      setGroupError(null);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    setGroupLoading(true);
    setGroupError(null);
    loadGroupIronmanRankings({
      forceRefresh: groupNonce > 0 || refreshNonce > 0,
      signal: controller.signal,
    })
      .then((nextDataset) => {
        if (cancelled) return;
        setGroupDataset(nextDataset);
        setGroupLoading(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        if (loadError instanceof DOMException && loadError.name === 'AbortError') {
          return;
        }
        setGroupError(
          loadError instanceof Error
            ? loadError.message
            : 'Could not load Group Ironman rankings. Try again in a moment.',
        );
        setGroupLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [includeGroupIronman, groupNonce, refreshNonce]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, minLevel, classValue, includeGroupIronman]);

  useEffect(() => {
    setShowAllJobs(false);
  }, [search, statusFilter, minLevel, classValue, jobChartMode]);

  useEffect(() => {
    if (!classMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !classPickerRef.current?.contains(event.target)
      ) {
        setClassMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setClassMenuOpen(false);
        classPickerButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [classMenuOpen]);

  const chooseClassOption = (value: string) => {
    setClassValue(value);
    setClassMenuOpen(false);
  };

  const classFilter = useMemo(
    () => parseRankingClassOption(classValue),
    [classValue],
  );

  const toggleGroupIronman = () => {
    const next = !includeGroupIronman;
    setIncludeGroupIronman(next);
    if (!next && statusFilter === 'group') {
      setStatusFilter('all');
    }
  };

  const allPlayers = useMemo(() => {
    if (!dataset) return [];
    if (!includeGroupIronman || !groupDataset) return dataset.players;
    return [...dataset.players, ...groupDataset.players];
  }, [dataset, includeGroupIronman, groupDataset]);

  const rankedPlayers = useMemo(() => {
    if (!dataset) return [];
    const filtered = filterRankingPlayers(allPlayers, {
      search,
      status: statusFilter,
      classFilter,
      minLevel,
    });
    const sorted = sortRankingPlayers(filtered, 'level');
    return rankRankingPlayers(sorted);
  }, [dataset, allPlayers, search, statusFilter, classFilter, minLevel]);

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
    return {
      total: allPlayers.length,
      hardcore: allPlayers.filter((player) => player.status === 'hardcore').length,
      fallen: allPlayers.filter((player) => player.status === 'fallen').length,
      group: allPlayers.filter((player) => player.status === 'group').length,
    };
  }, [allPlayers]);

  const filteredCounts = useMemo(
    () => ({
      total: rankedPlayers.length,
      hardcore: rankedPlayers.filter((player) => player.status === 'hardcore')
        .length,
      fallen: rankedPlayers.filter((player) => player.status === 'fallen').length,
      group: rankedPlayers.filter((player) => player.status === 'group').length,
    }),
    [rankedPlayers],
  );

  const baseClassDistribution = useMemo(
    () => buildRankingDistribution(rankedPlayers, 'base-class'),
    [rankedPlayers],
  );
  const jobDistribution = useMemo(
    () => buildRankingDistribution(rankedPlayers, 'job'),
    [rankedPlayers],
  );
  const guildDistribution = useMemo(
    () => buildRankingDistribution(rankedPlayers, 'guild'),
    [rankedPlayers],
  );
  const levelDistribution = useMemo(
    () => buildRankingLevelDistribution(rankedPlayers, minLevel),
    [rankedPlayers, minLevel],
  );
  const highestLevelLabel = levelDistribution[0]?.label ?? `Lv ${minLevel}`;
  const noGuildCount =
    guildDistribution.find((entry) => entry.key === 'no-guild')?.count ?? 0;

  const selectedClassLabel = useMemo(() => {
    if (classValue.startsWith('base:')) {
      const id = classValue.slice('base:'.length);
      return BASE_CLASSES.find((baseClass) => baseClass.id === id)?.allLabel ??
        'Selected class';
    }
    if (classValue.startsWith('job:')) {
      const id = classValue.slice('job:'.length);
      for (const baseClass of BASE_CLASSES) {
        const job = baseClass.jobs.find((entry) => entry.id === id);
        if (job) return job.label;
      }
    }
    return 'All classes';
  }, [classValue]);

  const effectiveJobChartMode =
    classFilter.kind === 'all' ? jobChartMode : 'job';
  const visibleJobEntries =
    effectiveJobChartMode === 'job' && !showAllJobs
      ? jobDistribution.slice(0, 10)
      : effectiveJobChartMode === 'job'
        ? jobDistribution
        : baseClassDistribution;
  const jobChartSubtitle =
    classFilter.kind === 'all'
      ? effectiveJobChartMode === 'base-class'
        ? `By base class · ${formatNumber(filteredCounts.total, 0)} Ironmen`
        : `By individual job · ${formatNumber(jobDistribution.length, 0)} job lines`
      : `Within ${selectedClassLabel} · ${formatNumber(filteredCounts.total, 0)} Ironmen`;

  const switchRankingsView = (nextView: 'leaderboard' | 'infographics') => {
    setRankingsView(nextView);
    window.scrollTo(0, 0);
  };

  const pageStart =
    pagination.totalItems === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1;
  const pageEnd = Math.min(
    pagination.page * pagination.pageSize,
    pagination.totalItems,
  );
  const updatedAt =
    dataset && includeGroupIronman && groupDataset
      ? Math.max(dataset.fetchedAt, groupDataset.fetchedAt)
      : dataset?.fetchedAt;
  const updatedLabel = updatedAt
    ? new Date(updatedAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;
  const visibleStatusOptions = STATUS_OPTIONS.filter(
    (option) => option.value !== 'group' || includeGroupIronman,
  );

  return (
    <section
      className="card rankings-card"
      aria-labelledby="rankings-title"
      aria-busy={loading || (includeGroupIronman && groupLoading)}
    >
      <div className="card-header rankings-header">
        <div>
          <h2 id="rankings-title">
            {rankingsView === 'infographics'
              ? 'Ironman Infographics'
              : 'Ironman Rankings'}
          </h2>
          <p className="rankings-subtitle">
            {rankingsView === 'infographics'
              ? `Lv ${ENDGAME_MIN_LEVEL}+ endgame Ironmen · job and guild distribution`
              : includeGroupIronman
                ? `Combined Hardcore, Fallen, and Group Ironman leaderboard · Lv ${ENDGAME_MIN_LEVEL}+ endgame only`
                : `Combined Hardcore and Fallen leaderboard · Lv ${ENDGAME_MIN_LEVEL}+ endgame only`}
          </p>
        </div>
        <div className="rankings-header-actions">
          <button
            type="button"
            className={`secondary-button rankings-group-toggle-button${
              includeGroupIronman ? ' active' : ''
            }`}
            aria-pressed={includeGroupIronman}
            title="Load Group Ironman teams and combine them with the leaderboard (off by default to keep loading fast)"
            onClick={toggleGroupIronman}
          >
            Include Group Ironman
            <span className="rankings-group-toggle-state">
              {includeGroupIronman ? 'On' : 'Off'}
            </span>
          </button>
          {rankingsView === 'infographics' ? (
            <button
              type="button"
              className="secondary-button rankings-view-button"
              onClick={() => switchRankingsView('leaderboard')}
            >
              ← Back to leaderboard
            </button>
          ) : (
            <button
              type="button"
              className="secondary-button rankings-view-button"
              onClick={() => switchRankingsView('infographics')}
            >
              <svg
                className="rankings-view-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M4 20V11h4v9H4Zm6 0V4h4v16h-4Zm6 0v-6h4v6h-4Z"
                  fill="currentColor"
                />
              </svg>
              View infographics
            </button>
          )}
          <button
            type="button"
            className="secondary-button rankings-refresh-button"
            disabled={loading}
            onClick={() => setRefreshNonce((value) => value + 1)}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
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
            {visibleStatusOptions.map((option) => (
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

        <div className="field rankings-field rankings-level-field">
          <span>Level</span>
          <div
            className="rankings-status-buttons"
            role="group"
            aria-label="Minimum character level"
          >
            {LEVEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={[
                  'rankings-status-button',
                  minLevel === option.value ? 'active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={minLevel === option.value}
                onClick={() => setMinLevel(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field rankings-field rankings-class-field">
          <span>Class</span>
          <div className="rankings-class-picker" ref={classPickerRef}>
            <button
              ref={classPickerButtonRef}
              type="button"
              className="rankings-class-button"
              aria-haspopup="listbox"
              aria-expanded={classMenuOpen}
              aria-controls="rankings-class-menu"
              onClick={() => setClassMenuOpen((open) => !open)}
            >
              <span>{selectedClassLabel}</span>
              <svg
                className="guides-menu-chevron"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="m6 9 6 6 6-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {classMenuOpen && (
              <div
                className="rankings-class-menu"
                id="rankings-class-menu"
                role="listbox"
                aria-label="Class filter"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={classValue === 'all'}
                  className={`rankings-class-option${classValue === 'all' ? ' active' : ''}`}
                  onClick={() => chooseClassOption('all')}
                >
                  All classes
                </button>
                {BASE_CLASSES.map((baseClass) => (
                  <div
                    className="rankings-class-group"
                    role="group"
                    aria-label={baseClass.label}
                    key={baseClass.id}
                  >
                    <span className="rankings-class-group-heading">
                      {baseClass.label}
                    </span>
                    <button
                      type="button"
                      role="option"
                      aria-selected={classValue === `base:${baseClass.id}`}
                      className={`rankings-class-option${
                        classValue === `base:${baseClass.id}` ? ' active' : ''
                      }`}
                      onClick={() => chooseClassOption(`base:${baseClass.id}`)}
                    >
                      {baseClass.allLabel}
                    </button>
                    {baseClass.jobs.map((job) => (
                      <button
                        key={job.id}
                        type="button"
                        role="option"
                        aria-selected={classValue === `job:${job.id}`}
                        className={`rankings-class-option rankings-class-job-option${
                          classValue === `job:${job.id}` ? ' active' : ''
                        }`}
                        onClick={() => chooseClassOption(`job:${job.id}`)}
                      >
                        {job.label}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="character-info-group-note rankings-group-note" role="note">
        <strong>Group Ironman:</strong> Off by default so the leaderboard loads
        quickly. Toggle <strong>Include Group Ironman</strong> to fetch group
        details and combine them with the current view. KuroMS does not expose
        public guild or gear/equipment information for Group Ironman players;
        their italic Ironman group name is shown in the Guild / Ironman Group
        column and opens group details when clicked, the guild chart covers solo
        players only, and Look up is unavailable.
      </p>

      {includeGroupIronman && groupLoading && (
        <p className="rankings-loading rankings-group-loading" role="status">
          Loading Group Ironman rankings…
        </p>
      )}

      {includeGroupIronman && groupError && (
        <div className="rankings-error rankings-group-error" role="alert">
          <p>{groupError}</p>
          <button
            type="button"
            className="secondary-button rankings-refresh-button"
            onClick={() => setGroupNonce((value) => value + 1)}
          >
            Retry Group Ironman
          </button>
        </div>
      )}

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

      {dataset && rankingsView === 'leaderboard' && (
        <>
          <div className="rankings-summary" aria-live="polite">
            <p>
              <strong>{formatNumber(pagination.totalItems, 0)}</strong> matching of{' '}
              <strong>{formatNumber(counts.total, 0)}</strong> Lv {ENDGAME_MIN_LEVEL}+
              Ironmen
            </p>
            <p className="rankings-meta">
              Source: KuroMS public rankings · Pool: {formatNumber(counts.hardcore, 0)}{' '}
              Hardcore · {formatNumber(counts.fallen, 0)} Fallen
              {includeGroupIronman
                ? ` · ${formatNumber(counts.group, 0)} Group Ironman`
                : ''}{' '}
              · updated {updatedLabel ?? '—'}
            </p>
          </div>

          {pagination.pageItems.length === 0 ? (
            <p className="rankings-empty">
              No Lv {minLevel}+ Ironmen match these filters.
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
                      Playtime
                    </th>
                    <th scope="col">Guild / Ironman Group</th>
                    <th scope="col">Lookup</th>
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
                              : player.status === 'fallen'
                                ? `Fallen Ironman · ${formatNumber(player.deaths, 0)} deaths`
                                : 'Group Ironman · no public character card'
                          }
                        >
                          {player.status === 'hardcore'
                            ? 'Hardcore'
                            : player.status === 'fallen'
                              ? 'Fallen'
                              : 'Group Ironman'}
                        </span>
                      </td>
                      <td>{player.currentJobLabel}</td>
                      <td className="num">{formatNumber(player.level, 0)}</td>
                      <td className="num">{formatPercent(player.expPercent, 2)}</td>
                      <td className="num">
                        {formatCharacterPlaytime(player.playtimeMs)}
                      </td>
                      <td>
                        {player.status === 'group' ? (
                          player.groupInfo ? (
                            <RankingsGroupButton group={player.groupInfo} />
                          ) : (
                            player.groupName || '—'
                          )
                        ) : (
                          player.guildName || '—'
                        )}
                      </td>
                      <td>
                        {player.status === 'group' ? (
                          <span
                            className="rankings-lookup-unavailable"
                            title="Group Ironman characters are not available in public Character Lookup"
                          >
                            —
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="secondary-button rankings-lookup-button"
                            aria-label={`Look up ${player.name} in Character Lookup`}
                            title={`Open ${player.name} in Character Lookup`}
                            onClick={() => onLookupCharacter(player.name, player.id)}
                          >
                            Look up
                          </button>
                        )}
                      </td>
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

      {dataset && rankingsView === 'infographics' && (
        <div className="rankings-infographics">
          <div className="rankings-summary" aria-live="polite">
            <p>
              <strong>{formatNumber(filteredCounts.total, 0)}</strong> matching of{' '}
              <strong>{formatNumber(counts.total, 0)}</strong> Lv {ENDGAME_MIN_LEVEL}+
              Ironmen
            </p>
            <p className="rankings-meta">
              Source: KuroMS public rankings · Pool: {formatNumber(counts.hardcore, 0)}{' '}
              Hardcore · {formatNumber(counts.fallen, 0)} Fallen
              {includeGroupIronman
                ? ` · ${formatNumber(counts.group, 0)} Group Ironman`
                : ''}{' '}
              · updated {updatedLabel ?? '—'}
            </p>
          </div>

          {rankedPlayers.length === 0 ? (
            <p className="rankings-empty">
              No Lv {minLevel}+ Ironmen match these filters.
            </p>
          ) : (
            <>
              <div className="rankings-infographic-stats">
                <div className="stat-box">
                  <span>Matching Ironmen</span>
                  <strong>{formatNumber(filteredCounts.total, 0)}</strong>
                </div>
                <div className="stat-box">
                  <span>Hardcore</span>
                  <strong>{formatNumber(filteredCounts.hardcore, 0)}</strong>
                </div>
                <div className="stat-box">
                  <span>Fallen</span>
                  <strong>{formatNumber(filteredCounts.fallen, 0)}</strong>
                </div>
                {includeGroupIronman && (
                  <div className="stat-box">
                    <span>Group Ironman</span>
                    <strong>{formatNumber(filteredCounts.group, 0)}</strong>
                  </div>
                )}
                <div className="stat-box">
                  <span>No guild</span>
                  <strong>{formatNumber(noGuildCount, 0)}</strong>
                </div>
              </div>

              <div className="rankings-charts">
                <section
                  className="rankings-chart-card"
                  aria-labelledby="rankings-job-chart-title"
                >
                  <div className="rankings-chart-header">
                    <div>
                      <h3 id="rankings-job-chart-title">Job distribution</h3>
                      <p className="rankings-chart-subtitle">{jobChartSubtitle}</p>
                    </div>
                    {classFilter.kind === 'all' && (
                      <div
                        className="rankings-chart-toggle"
                        role="group"
                        aria-label="Job distribution grouping"
                      >
                        <button
                          type="button"
                          className={`rankings-chart-toggle-button${effectiveJobChartMode === 'job' ? ' active' : ''}`}
                          aria-pressed={effectiveJobChartMode === 'job'}
                          onClick={() => setJobChartMode('job')}
                        >
                          Jobs
                        </button>
                        <button
                          type="button"
                          className={`rankings-chart-toggle-button${effectiveJobChartMode === 'base-class' ? ' active' : ''}`}
                          aria-pressed={effectiveJobChartMode === 'base-class'}
                          onClick={() => setJobChartMode('base-class')}
                        >
                          Base classes
                        </button>
                      </div>
                    )}
                  </div>
                  <RankingChartList
                    entries={visibleJobEntries}
                    tone="job"
                    ariaLabel="Job distribution"
                  />
                  {effectiveJobChartMode === 'job' &&
                    jobDistribution.length > 10 && (
                      <button
                        type="button"
                        className="rankings-chart-more"
                        onClick={() => setShowAllJobs((value) => !value)}
                      >
                        {showAllJobs
                          ? 'Show top 10 jobs'
                          : `Show all ${formatNumber(jobDistribution.length, 0)} jobs`}
                      </button>
                    )}
                </section>

                <section
                  className="rankings-chart-card"
                  aria-labelledby="rankings-guild-chart-title"
                >
                  <div className="rankings-chart-header">
                    <div>
                      <h3 id="rankings-guild-chart-title">Guild distribution</h3>
                      <p className="rankings-chart-subtitle">
                        Solo guild membership ·{' '}
                        {formatNumber(filteredCounts.total - filteredCounts.group, 0)}{' '}
                        Ironmen
                      </p>
                    </div>
                  </div>
                  {guildDistribution.length === 0 ? (
                    <p className="rankings-chart-subtitle">
                      No solo guild data for the current filters.
                    </p>
                  ) : (
                    <RankingChartList
                      entries={guildDistribution}
                      tone="guild"
                      ariaLabel="Guild distribution"
                    />
                  )}
                </section>

                <section
                  className="rankings-chart-card rankings-chart-card-wide"
                  aria-labelledby="rankings-level-chart-title"
                >
                  <div className="rankings-chart-header">
                    <div>
                      <h3 id="rankings-level-chart-title">Level distribution</h3>
                      <p className="rankings-chart-subtitle">
                        {highestLevelLabel} down to Lv {minLevel} ·{' '}
                        {formatNumber(filteredCounts.total, 0)} Ironmen
                      </p>
                    </div>
                  </div>
                  <RankingChartList
                    entries={levelDistribution}
                    tone="level"
                    ariaLabel="Level distribution"
                  />
                </section>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
