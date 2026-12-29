import { useEffect, useMemo, useState } from 'react';
import { formatNumber, formatPercent } from '../format';
import {
  ENDGAME_MIN_LEVEL,
  OTHER_GUILDS_KEY,
  buildRankingDistribution,
  buildRankingLevelDistribution,
  type IronmanRankingPlayer,
  type RankingClassFilter,
  type RankingDistributionEntry,
} from '../domain/rankings';

import type { SiteMode } from '../siteMode';

interface RankingCounts {
  total: number;
  regular: number;
  hardcore: number;
  fallen: number;
  group: number;
}

interface RankingsInfographicsProps {
  rankedPlayers: IronmanRankingPlayer[];
  counts: RankingCounts;
  filteredCounts: RankingCounts;
  minLevel: number;
  includeGroupIronman: boolean;
  mode?: SiteMode;
  updatedLabel: string | null;
  classFilter: RankingClassFilter;
  selectedClassLabel: string;
}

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
              : entry.key === OTHER_GUILDS_KEY
                ? 'is-other'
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


export function RankingsInfographics({
  rankedPlayers,
  counts,
  filteredCounts,
  minLevel,
  includeGroupIronman,
  mode = 'ironman',
  updatedLabel,
  classFilter,
  selectedClassLabel,
}: RankingsInfographicsProps) {
  const isRegular = mode === 'regular';
  const playerNoun = isRegular ? 'players' : 'Ironmen';
  const [jobChartMode, setJobChartMode] = useState<'base-class' | 'job'>('job');
  const [showAllJobs, setShowAllJobs] = useState(false);

  useEffect(() => {
    setShowAllJobs(false);
  }, [rankedPlayers, classFilter, jobChartMode]);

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
  const hasOtherGuilds = guildDistribution.some(
    (entry) => entry.key === OTHER_GUILDS_KEY,
  );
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
        ? `By base class · ${formatNumber(filteredCounts.total, 0)} ${playerNoun}`
        : `By individual job · ${formatNumber(jobDistribution.length, 0)} job lines`
      : `Within ${selectedClassLabel} · ${formatNumber(filteredCounts.total, 0)} ${playerNoun}`;

  return <div className="rankings-infographics">
          <div className="rankings-summary" aria-live="polite">
            <p>
              <strong>{formatNumber(filteredCounts.total, 0)}</strong> matching of{' '}
              <strong>{formatNumber(counts.total, 0)}</strong> Lv {ENDGAME_MIN_LEVEL}+{' '}
              {playerNoun}
            </p>
            <p className="rankings-meta">
              Source: KuroMS public rankings · Pool:{' '}
              {isRegular
                ? `${formatNumber(counts.regular, 0)} Regular · `
                : ''}
              {formatNumber(counts.hardcore, 0)} Hardcore ·{' '}
              {formatNumber(counts.fallen, 0)} Fallen
              {includeGroupIronman
              ? ` · ${formatNumber(counts.group, 0)} Group Ironman`
              : ''}{' '}
              · updated {updatedLabel ?? '—'}
            </p>
          </div>

          {rankedPlayers.length === 0 ? (
            <p className="rankings-empty">
              No Lv {minLevel}+ {playerNoun} match these filters.
            </p>
          ) : (
            <>
              <div className="rankings-infographic-stats">
                <div className="stat-box">
                  <span>Matching {playerNoun}</span>
                  <strong>{formatNumber(filteredCounts.total, 0)}</strong>
                </div>
                {isRegular && (
                  <div className="stat-box">
                    <span>Regular</span>
                    <strong>{formatNumber(filteredCounts.regular, 0)}</strong>
                  </div>
                )}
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
                        {playerNoun}
                        {hasOtherGuilds
                          ? ' · guilds under 1% grouped as Other'
                          : ''}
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
                        {formatNumber(filteredCounts.total, 0)} {playerNoun}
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
}
