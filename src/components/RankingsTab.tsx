import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { BASE_CLASSES } from '../domain/jobCatalog';
import { RankingsGroupButton } from './RankingsGroupButton';
import { HelpHint } from './HelpHint';
import { formatCharacterPlaytime } from '../domain/characterInfo';
import { formatNumber, formatPercent } from '../format';
import { RankingsInfographics } from './RankingsInfographics';
import {
  ENDGAME_MIN_LEVEL,
  RANKING_PAGE_SIZE,
  filterRankingPlayers,
  loadEndgameRankings,
  loadGroupIronmanRankings,
  loadRegularRankings,
  paginateRankingPlayers,
  parseRankingClassOption,
  rankRankingPlayers,
  sortRankingPlayers,
  type RankingDataset,
  type RankingStatusFilter,
} from '../domain/rankings';
import type { SiteMode } from '../siteMode';

const STATUS_OPTIONS: Array<{ value: RankingStatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'regular', label: 'Regular' },
  { value: 'hardcore', label: 'Hardcore' },
  { value: 'fallen', label: 'Fallen' },
  { value: 'group', label: 'Group Ironman' },
];

const LEVEL_OPTIONS: Array<{ value: number; label: string }> = [
  { value: ENDGAME_MIN_LEVEL, label: `Lv ${ENDGAME_MIN_LEVEL}+` },
  { value: 291, label: 'Lv 291+' },
];

interface RankingsTabProps {
  onLookupCharacter: (ign: string, playerId?: number) => void;
  mode?: SiteMode;
}

export function RankingsTab({
  onLookupCharacter,
  mode = 'ironman',
}: RankingsTabProps) {
  const isRegular = mode === 'regular';
  const playerNoun = isRegular ? 'players' : 'Ironmen';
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

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);
    const loadRankings = isRegular ? loadRegularRankings : loadEndgameRankings;
    loadRankings({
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
            : isRegular
              ? 'Could not load player rankings. Try again in a moment.'
              : 'Could not load Ironman rankings. Try again in a moment.',
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [refreshNonce, isRegular]);

  useEffect(() => {
    if (isRegular || !includeGroupIronman) {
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
  }, [includeGroupIronman, groupNonce, refreshNonce, isRegular]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, minLevel, classValue, includeGroupIronman, isRegular]);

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
    if (isRegular || !includeGroupIronman || !groupDataset) return dataset.players;
    return [...dataset.players, ...groupDataset.players];
  }, [dataset, includeGroupIronman, groupDataset, isRegular]);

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
      regular: allPlayers.filter((player) => player.status === 'regular').length,
      hardcore: allPlayers.filter((player) => player.status === 'hardcore').length,
      fallen: allPlayers.filter((player) => player.status === 'fallen').length,
      group: allPlayers.filter((player) => player.status === 'group').length,
    };
  }, [allPlayers]);

  const filteredCounts = useMemo(
    () => ({
      total: rankedPlayers.length,
      regular: rankedPlayers.filter((player) => player.status === 'regular')
        .length,
      hardcore: rankedPlayers.filter((player) => player.status === 'hardcore')
        .length,
      fallen: rankedPlayers.filter((player) => player.status === 'fallen').length,
      group: rankedPlayers.filter((player) => player.status === 'group').length,
    }),
    [rankedPlayers],
  );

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
    !isRegular && dataset && includeGroupIronman && groupDataset
      ? Math.max(dataset.fetchedAt, groupDataset.fetchedAt)
      : dataset?.fetchedAt;
  const updatedLabel = updatedAt
    ? new Date(updatedAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;
  const visibleStatusOptions = isRegular
    ? STATUS_OPTIONS.filter((option) => option.value !== 'group')
    : STATUS_OPTIONS.filter(
        (option) =>
          option.value !== 'regular' &&
          (option.value !== 'group' || includeGroupIronman),
      );

  return (
    <section
      className="card rankings-card"
      aria-labelledby="rankings-title"
      aria-busy={loading || (!isRegular && includeGroupIronman && groupLoading)}
    >
      <div className="card-header rankings-header">
        <div>
          <h2 id="rankings-title">
            {rankingsView === 'infographics'
              ? isRegular
                ? 'Player Infographics'
                : 'Ironman Infographics'
              : isRegular
                ? 'Player Ranking'
                : 'Ironman Ranking'}
          </h2>
          <p className="rankings-subtitle">
            {rankingsView === 'infographics'
              ? `Lv ${ENDGAME_MIN_LEVEL}+ endgame ${playerNoun} · job and guild distribution`
              : isRegular
                ? `Combined Regular, Hardcore, and Fallen leaderboard · Lv ${ENDGAME_MIN_LEVEL}+ endgame only`
                : includeGroupIronman
                  ? `Combined Hardcore, Fallen, and Group Ironman leaderboard · Lv ${ENDGAME_MIN_LEVEL}+ endgame only`
                  : `Combined Hardcore and Fallen leaderboard · Lv ${ENDGAME_MIN_LEVEL}+ endgame only`}
          </p>
        </div>
        <div className="rankings-header-actions">
          {!isRegular && (
            <div className="rankings-group-toggle-wrap">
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
              <HelpHint text="Group Ironman: Off by default so the leaderboard loads quickly. Toggle Include Group Ironman to fetch group details and combine them with the current view. KuroMS does not expose public guild or gear/equipment information for Group Ironman players; their italic Ironman group name is shown in the Guild / Ironman Group column and opens group details when clicked, the guild chart covers solo players only, and Look up is unavailable." />
            </div>
          )}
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
            aria-label={isRegular ? 'Player status filter' : 'Ironman status filter'}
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
                className="rankings-class-chevron"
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

      {!isRegular && includeGroupIronman && groupLoading && (
        <p className="rankings-loading rankings-group-loading" role="status">
          Loading Group Ironman rankings…
        </p>
      )}

      {!isRegular && includeGroupIronman && groupError && (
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
          Loading endgame {isRegular ? 'player' : 'Ironman'} rankings…
        </p>
      )}

      {dataset && rankingsView === 'leaderboard' && (
        <>
          <div className="rankings-summary" aria-live="polite">
            <p>
              <strong>{formatNumber(pagination.totalItems, 0)}</strong> matching of{' '}
              <strong>{formatNumber(counts.total, 0)}</strong> Lv{' '}
              {ENDGAME_MIN_LEVEL}+ {playerNoun}
            </p>
            <p className="rankings-meta">
              Source: KuroMS public rankings · Pool:{' '}
              {isRegular
                ? `${formatNumber(counts.regular, 0)} Regular · `
                : ''}
              {formatNumber(counts.hardcore, 0)} Hardcore ·{' '}
              {formatNumber(counts.fallen, 0)} Fallen
              {!isRegular && includeGroupIronman
                ? ` · ${formatNumber(counts.group, 0)} Group Ironman`
                : ''}{' '}
              · updated {updatedLabel ?? '—'}
            </p>
          </div>

          {pagination.pageItems.length === 0 ? (
            <p className="rankings-empty">
              No Lv {minLevel}+ {playerNoun} match these filters.
            </p>
          ) : (
            <div className="table-wrap rankings-table-wrap">
              <table
                className="rankings-table"
                aria-label={isRegular ? 'Player rankings' : 'Ironman rankings'}
              >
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
                    <th scope="col">
                      {isRegular ? 'Guild' : 'Guild / Ironman Group'}
                    </th>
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
                            player.status === 'regular'
                              ? 'Regular player'
                              : player.status === 'hardcore'
                                ? 'Hardcore Ironman'
                                : player.status === 'fallen'
                                  ? `Fallen Ironman · ${formatNumber(player.deaths, 0)} deaths`
                                  : 'Group Ironman · no public character card'
                          }
                        >
                          {player.status === 'regular'
                            ? 'Regular'
                            : player.status === 'hardcore'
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
                        {player.status === 'regular' ? (
                          <span title="KuroMS does not provide playtime for regular players">
                            —
                          </span>
                        ) : (
                          formatCharacterPlaytime(player.playtimeMs)
                        )}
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
        <RankingsInfographics
          rankedPlayers={rankedPlayers}
          counts={counts}
          filteredCounts={filteredCounts}
          minLevel={minLevel}
          includeGroupIronman={!isRegular && includeGroupIronman}
          mode={mode}
          updatedLabel={updatedLabel}
          classFilter={classFilter}
          selectedClassLabel={selectedClassLabel}
        />
      )}
    </section>
  );
}
