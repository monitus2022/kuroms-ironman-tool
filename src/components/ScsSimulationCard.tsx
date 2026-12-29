import { useEffect, useId, useState } from 'react';
import { simulateScs, type ScsSimulationHistogram, type ScsSimulationResult } from '../domain/scsSimulation';
import type {
  CharacterState,
  ClassDef,
  ScsThresholdMode,
  ScsTier,
  WeaponDef,
} from '../domain/types';
import { formatNumber, formatProbabilityPercent } from '../format';
import type { SiteMode } from '../siteMode';
import { HelpHint } from './HelpHint';

interface ScsSimulationCardProps {
  tier: ScsTier;
  slots: number;
  budget: number;
  policy: ScsThresholdMode;
  onPolicyChange: (policy: ScsThresholdMode) => void;
  rankCount: number;
  minAttribute: number;
  minAttack: number;
  rankAcceptedOutcomeIds: string[];
  valueAcceptedOutcomeIds: string[];
  maxPercentThreshold: number;
  maxPercentAcceptedOutcomeIds: string[];
  character: CharacterState;
  classDef: ClassDef;
  weapon: WeaponDef;
  baselineRange: { min: number; max: number; avg: number };
  mode?: SiteMode;
}

function formatPp(value: number): string {
  return `${formatNumber(value, 0)} PP`;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const controlX = (previous.x + current.x) / 2;
    path += ` C ${controlX} ${previous.y}, ${controlX} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

function ScsHistogramChart({
  title,
  data,
  formatValue,
  markerValue,
  markerLabel,
}: {
  title: string;
  data: ScsSimulationHistogram;
  formatValue: (value: number) => string;
  markerValue?: number;
  markerLabel?: string;
}) {
  const gradientId = useId().replace(/:/g, '');
  const width = 620;
  const height = 190;
  const padLeft = 16;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 30;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;
  const baselineY = padTop + plotHeight;
  const maxCount = Math.max(1, ...data.bins.map((bin) => bin.count));
  const binCount = Math.max(1, data.bins.length);
  const hasSpread = data.max > data.min;
  const points = data.bins.map((bin, index) => ({
    x: padLeft + ((index + 0.5) / binCount) * plotWidth,
    y: padTop + plotHeight * (1 - bin.count / maxCount),
  }));
  const linePath = hasSpread
    ? buildSmoothPath(points)
    : points.length > 0
      ? buildSmoothPath([{ x: width / 2, y: baselineY }])
      : '';
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
      : '';
  const medianX = hasSpread
    ? padLeft + ((data.median - data.min) / (data.max - data.min)) * plotWidth
    : width / 2;
  const medianLabelAnchor: 'start' | 'middle' | 'end' =
    medianX < padLeft + 64
      ? 'start'
      : medianX > width - padRight - 64
        ? 'end'
        : 'middle';
  const medianLabelX =
    medianLabelAnchor === 'start'
      ? padLeft
      : medianLabelAnchor === 'end'
        ? width - padRight
        : medianX;
  const markerX =
    markerValue !== undefined &&
    hasSpread &&
    markerValue > data.min &&
    markerValue < data.max
      ? padLeft + ((markerValue - data.min) / (data.max - data.min)) * plotWidth
      : null;
  const markerLabelAnchor: 'start' | 'middle' | 'end' =
    markerX !== null && markerX > width - padRight - 70
      ? 'end'
      : markerX !== null && markerX < padLeft + 70
        ? 'start'
        : 'middle';
  const markerLabelX =
    markerX === null
      ? 0
      : markerLabelAnchor === 'end'
        ? width - padRight
        : markerLabelAnchor === 'start'
          ? padLeft
          : markerX;

  return (
    <div className="scs-sim-chart-block">
      <h3>{title}</h3>
      <div className="sim-chart-wrap">
        <svg
          className="sim-chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title} showing the middle 90% range from ${formatValue(data.p5)} to ${formatValue(data.p95)}, median ${formatValue(data.median)}, minimum ${formatValue(data.min)}, maximum ${formatValue(data.max)}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-fill-top)" stopOpacity="0.7" />
              <stop offset="100%" stopColor="var(--chart-fill-bottom)" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = padTop + plotHeight * (1 - fraction);
            return (
              <line
                key={fraction}
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                className="chart-grid"
              />
            );
          })}
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path d={linePath} className="chart-curve" />
          <line
            x1={medianX}
            x2={medianX}
            y1={padTop}
            y2={baselineY}
            className="chart-median"
          />
          {markerX !== null && (
            <line
              x1={markerX}
              x2={markerX}
              y1={padTop}
              y2={baselineY}
              className="scs-sim-budget-marker"
            />
          )}
          {markerX !== null && markerLabel && (
            <text
              x={markerLabelX}
              y={padTop + 8}
              textAnchor={markerLabelAnchor}
              className="chart-label chart-label-strong"
            >
              {markerLabel}
            </text>
          )}
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={baselineY}
            y2={baselineY}
            className="chart-axis"
          />
          <text x={padLeft} y={height - 8} className="chart-label" textAnchor="start">
            Min {formatValue(data.min)}
          </text>
          <text
            x={medianLabelX}
            y={height - 8}
            className="chart-label chart-label-strong"
            textAnchor={medianLabelAnchor}
          >
            Median {formatValue(data.median)}
          </text>
          <text x={width - padRight} y={height - 8} className="chart-label" textAnchor="end">
            Max {formatValue(data.max)}
          </text>
        </svg>
      </div>
      <p className="sim-meta">
        Average {formatValue(data.mean)} · Median {formatValue(data.median)} · Middle 90%
        (P5–P95) {formatValue(data.p5)} – {formatValue(data.p95)} · Lowest{' '}
        {formatValue(data.min)} · Highest {formatValue(data.max)}
      </p>
    </div>
  );
}

export function ScsSimulationCard({
  tier,
  slots,
  budget,
  policy,
  onPolicyChange,
  rankCount,
  minAttribute,
  minAttack,
  rankAcceptedOutcomeIds,
  valueAcceptedOutcomeIds,
  maxPercentThreshold,
  maxPercentAcceptedOutcomeIds,
  character,
  classDef,
  weapon,
  baselineRange,
  mode = 'ironman',
}: ScsSimulationCardProps) {
  const [simulation, setSimulation] = useState<ScsSimulationResult | null>(null);
  const acceptedIds =
    policy === 'rank'
      ? rankAcceptedOutcomeIds
      : policy === 'value'
        ? valueAcceptedOutcomeIds
        : maxPercentAcceptedOutcomeIds;
  const acceptedKey = acceptedIds.join(',');
  const canSimulate = slots > 0 && acceptedIds.length > 0;

  useEffect(() => {
    setSimulation(null);
  }, [
    tier,
    slots,
    budget,
    policy,
    rankCount,
    minAttribute,
    minAttack,
    maxPercentThreshold,
    acceptedKey,
    classDef.key,
    weapon.id,
    character.weaponAttack,
    character.masteryPercent,
    character.stats.str,
    character.stats.dex,
    character.stats.int,
    character.stats.luk,
    character.jobId,
    character.hasCallOfTheWild,
    character.hasEmpressPrayer,
    mode,
    baselineRange.avg,
  ]);

  const runSimulation = () => {
    if (!canSimulate) return;
    setSimulation(
      simulateScs({
        tier,
        slots,
        budget,
        acceptedOutcomeIds: acceptedIds,
        character,
        classDef,
        weapon,
        baselineRange,
        mode,
      }),
    );
  };

  const costFormat = (value: number) => formatPp(value);
  const rangeFormat = (value: number) => `+${formatNumber(value, 2)}%`;

  return (
    <section className="card scs-simulation-card">
      <div className="card-header">
        <div className="card-title">
          <h2>SCS Simulation</h2>
          <HelpHint text="Simulates filling all scroll slots under the selected threshold policy. Each trial pays generate, reroll, and take-out costs, stopping if the budget is insufficient. Cost and range-gain statistics include only completed runs; failed runs spent PP without finishing and are excluded. P5–P95 is the middle 90% of completed runs (leaving out the luckiest and unluckiest 5%). Results update only when you click Run simulation; editing inputs clears the result." />
        </div>
        {simulation && (
          <span className="badge">{simulation.trials} simulated trials</span>
        )}
      </div>

      <div className="form-grid two-columns scs-sim-controls">
        <label className="field">
          <span>Acceptance policy</span>
          <select
            value={policy}
            onChange={(event) =>
              onPolicyChange(event.target.value as ScsThresholdMode)
            }
          >
            <option value="rank">Threshold by rank (Top {rankCount})</option>
            <option value="value">
              Threshold by value (+{minAttribute}/+{minAttack})
            </option>
            <option value="maxPercent">
              Threshold by % of max (≥ {formatNumber(maxPercentThreshold, 2)}%)
            </option>
          </select>
        </label>
        <div className="field scs-sim-run-wrap">
          <span>Simulation</span>
          <button
            type="button"
            className="simulate-button"
            disabled={!canSimulate}
            onClick={runSimulation}
          >
            Run simulation
          </button>
        </div>
      </div>

      {!simulation && (
        <p className="sim-placeholder">
          {canSimulate
            ? `Click Run simulation to simulate filling ${slots} scroll slot${slots === 1 ? '' : 's'} with this policy. Editing inputs clears the result.`
            : 'Enter at least one scroll slot and a valid threshold to enable the simulation.'}
        </p>
      )}

      {simulation && (!simulation.cost || simulation.completedTrials === 0) && (
        <p className="sim-placeholder">
          No trial completed within the current budget across {simulation.trials} simulated
          trials.
        </p>
      )}

      {simulation && simulation.cost && simulation.rangeGainPercent && (
        <>
          <div className="result-grid scs-sim-stats">
            <div className="stat-box accent">
              <span>Completed within budget</span>
              <strong>{formatProbabilityPercent(simulation.completionProbability)}</strong>
              <small className="stat-sub">
                {simulation.completedTrials} / {simulation.trials} simulated trials
              </small>
            </div>
            <div className="stat-box">
              <span>Median PP cost (finished runs)</span>
              <strong>{formatPp(simulation.cost.median)}</strong>
              <small className="stat-sub">
                Middle 90% (P5–P95): {formatPp(simulation.cost.p5)} –{' '}
                {formatPp(simulation.cost.p95)}
              </small>
            </div>
            <div className="stat-box">
              <span>Average PP cost (finished runs)</span>
              <strong>{formatPp(simulation.cost.mean)}</strong>
              <small className="stat-sub">
                Lowest {formatPp(simulation.cost.min)} · Highest{' '}
                {formatPp(simulation.cost.max)}
              </small>
            </div>
            <div className="stat-box">
              <span>Average range gain (finished runs)</span>
              <strong>{rangeFormat(simulation.rangeGainPercent.mean)}</strong>
              <small className="stat-sub">
                Middle 90% (P5–P95): {rangeFormat(simulation.rangeGainPercent.p5)} –{' '}
                {rangeFormat(simulation.rangeGainPercent.p95)}
              </small>
            </div>
          </div>

          {(() => {
            const failedTrials =
              simulation.trials - simulation.completedTrials;
            return (
              <p className="sim-note">
                Cost and range-gain stats include only the{' '}
                {simulation.completedTrials} runs that finished within budget
                {failedTrials > 0
                  ? `. ${failedTrials} failed run${failedTrials === 1 ? '' : 's'} spent PP without finishing and are excluded, so these values can be lower than the uncapped average PP in Step 3.`
                  : '.'}{' '}
                P5–P95 is the middle 90% of finished runs.
              </p>
            );
          })()}

          <ScsHistogramChart
            title="Total PP Cost Distribution"
            data={simulation.cost}
            formatValue={costFormat}
            markerValue={budget > 0 ? budget : undefined}
            markerLabel="Budget"
          />
          <ScsHistogramChart
            title="Final Damage Range Gain Distribution"
            data={simulation.rangeGainPercent}
            formatValue={rangeFormat}
          />
        </>
      )}
    </section>
  );
}
