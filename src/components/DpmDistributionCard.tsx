import { useEffect, useState } from 'react';
import type { MultiplierBreakdown } from '../domain/calculator';
import { toNum } from '../domain/formula';
import { simulateDpm, type DpmSimulationResult } from '../domain/simulation';
import type { Mode, Num, SkillSet } from '../domain/types';
import { formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';

interface DpmDistributionCardProps {
  label: string;
  rangeMin: number;
  rangeMax: number;
  skills: SkillSet;
  breakdown: MultiplierBreakdown;
  mode: Mode;
  expectedDpm: number;
  critRate: Num;
  critDamage: Num;
}

interface ChartPoint {
  x: number;
  y: number;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 220;
const PAD_LEFT = 18;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;

function buildSmoothPath(points: ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const controlX = (previous.x + current.x) / 2;
    path += ` C ${controlX} ${previous.y}, ${controlX} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

export function DpmDistributionCard({
  label,
  rangeMin,
  rangeMax,
  skills,
  breakdown,
  mode,
  expectedDpm,
  critRate,
  critDamage,
}: DpmDistributionCardProps) {
  const [simulation, setSimulation] = useState<DpmSimulationResult | null>(null);
  const canSimulate = expectedDpm > 0 && rangeMax > 0;

  useEffect(() => {
    setSimulation(null);
  }, [
    expectedDpm,
    rangeMin,
    rangeMax,
    skills,
    mode,
    critRate,
    critDamage,
    breakdown.fd,
    breakdown.target,
    breakdown.jobSkills,
    breakdown.skillMultipliers,
    breakdown.hyper3Fd,
    breakdown.hyper3ExtraLineRate,
    breakdown.hyper1Reinforce,
    breakdown.signatureTargets,
  ]);

  const runSimulation = () => {
    if (!canSimulate) return;
    setSimulation(
      simulateDpm(
        { min: rangeMin, max: rangeMax },
        skills,
        breakdown,
        mode,
        {
          critRate: toNum(critRate),
          critDamage: toNum(critDamage),
        },
      ),
    );
  };

  const helpText =
    'Each trial simulates one minute of the current rotation. Every damage line rolls uniformly between your range min and max, crits independently with your crit rate and crit damage, and Hyper 3 extra lines are separate lines at your Extra Lines percent. Fractional casts/min are rounded up randomly so the average stays exact. Results show the formula expected DPM, the average of simulated trials, the median (middle result), the middle 90% range (P5–P95), and standard deviation (how spread out results are). Simulation only runs when you click Run simulation, never while you edit inputs.';

  if (!simulation) {
    return (
      <div className="sim-distribution">
        <div className="sim-header">
          <div className="card-title">
            <h3>Simulated {label}</h3>
            <HelpHint text={helpText} />
          </div>
          <div className="sim-actions">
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
        <p className="sim-placeholder">
          {canSimulate
            ? 'Click Run simulation to sample one-minute rotations. Editing any input clears the result.'
            : 'Enter your character stats and skill values to enable the simulation.'}
        </p>
      </div>
    );
  }

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const baselineY = PAD_TOP + plotHeight;
  const maxBinCount = Math.max(1, ...simulation.bins.map((bin) => bin.count));
  const hasSpread = simulation.max > simulation.min;
  const binCount = Math.max(1, simulation.bins.length);
  const points: ChartPoint[] = simulation.bins.map((bin, index) => ({
    x: PAD_LEFT + ((index + 0.5) / binCount) * plotWidth,
    y: PAD_TOP + plotHeight * (1 - bin.count / maxBinCount),
  }));
  const linePath =
    points.length > 0
      ? buildSmoothPath(
          hasSpread ? points : [{ x: CHART_WIDTH / 2, y: baselineY }],
        )
      : '';
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
      : '';
  const meanDiffPercent =
    simulation.expectedDpm > 0
      ? ((simulation.mean - simulation.expectedDpm) / simulation.expectedDpm) * 100
      : 0;
  const meanDiffLabel =
    Math.abs(meanDiffPercent) < 0.005
      ? '0.00%'
      : `${meanDiffPercent > 0 ? '+' : ''}${formatPercent(meanDiffPercent, 2)}`;
  const medianX = hasSpread
    ? PAD_LEFT +
      ((simulation.p50 - simulation.min) / (simulation.max - simulation.min)) *
        plotWidth
    : CHART_WIDTH / 2;
  const medianLabelAnchor: 'start' | 'middle' | 'end' =
    medianX < PAD_LEFT + 72
      ? 'start'
      : medianX > CHART_WIDTH - PAD_RIGHT - 72
        ? 'end'
        : 'middle';
  const medianLabelX =
    medianLabelAnchor === 'start'
      ? PAD_LEFT
      : medianLabelAnchor === 'end'
        ? CHART_WIDTH - PAD_RIGHT
        : medianX;

  return (
    <div className="sim-distribution">
      <div className="sim-header">
        <div className="card-title">
          <h3>Simulated {label}</h3>
          <HelpHint text={helpText} />
        </div>
        <div className="sim-actions">
          <span className="badge">{simulation.trials} simulated trials</span>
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

      <div className="result-grid sim-stats">
        <div className="stat-box">
          <span>Formula expected DPM</span>
          <strong>{formatNumber(simulation.expectedDpm, 0)}</strong>
        </div>
        <div className="stat-box accent">
          <span>Average simulated DPM</span>
          <strong>{formatNumber(simulation.mean, 0)}</strong>
          <small className="stat-sub">
            {meanDiffLabel} vs formula expected
          </small>
        </div>
        <div className="stat-box">
          <span>Median result</span>
          <strong>{formatNumber(simulation.p50, 0)}</strong>
          <small className="stat-sub">P50 · middle value of trials</small>
        </div>
        <div className="stat-box">
          <span>Middle 90% of runs (P5–P95)</span>
          <strong>
            {formatNumber(simulation.p5, 0)} – {formatNumber(simulation.p95, 0)}
          </strong>
          <small className="stat-sub">
            Leaves out the luckiest and unluckiest 5%
          </small>
        </div>
      </div>

      <p className="sim-note">
        Trials are simulated 1-minute rotations. Random damage rolls and crits make the
        simulated average differ slightly from the formula expected DPM; the range shows how
        much results varied.
      </p>

      {hasSpread ? (
        <div className="sim-chart-wrap">
          <svg
            className="sim-chart"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            role="img"
            aria-label={`${label} distribution curve from ${formatNumber(
              simulation.min,
              0,
            )} to ${formatNumber(simulation.max, 0)}`}
          >
            <defs>
              <linearGradient id="dpm-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-fill-top)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="var(--chart-fill-bottom)" stopOpacity="0.08" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75, 1].map((fraction) => {
              const y = PAD_TOP + plotHeight * (1 - fraction);
              return (
                <line
                  key={fraction}
                  x1={PAD_LEFT}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y1={y}
                  y2={y}
                  className="chart-grid"
                />
              );
            })}

            <path d={areaPath} fill="url(#dpm-area-fill)" />
            <path d={linePath} className="chart-curve" />
            <line
              x1={medianX}
              x2={medianX}
              y1={PAD_TOP}
              y2={baselineY}
              className="chart-median"
            />
            <line
              x1={PAD_LEFT}
              x2={CHART_WIDTH - PAD_RIGHT}
              y1={baselineY}
              y2={baselineY}
              className="chart-axis"
            />

            <text x={PAD_LEFT} y={CHART_HEIGHT - 10} className="chart-label" textAnchor="start">
              Min {formatNumber(simulation.min, 0)}
            </text>
            <text
              x={medianLabelX}
              y={CHART_HEIGHT - 10}
              className="chart-label chart-label-strong"
              textAnchor={medianLabelAnchor}
            >
              Median {formatNumber(simulation.p50, 0)}
            </text>
            <text
              x={CHART_WIDTH - PAD_RIGHT}
              y={CHART_HEIGHT - 10}
              className="chart-label"
              textAnchor="end"
            >
              Max {formatNumber(simulation.max, 0)}
            </text>
          </svg>
        </div>
      ) : (
        <p className="sim-placeholder">
          All simulated trials produced the same DPM because this setup has no random
          variation in range or crit rolls.
        </p>
      )}

      <p className="sim-meta">
        Lowest {formatNumber(simulation.min, 0)} · Highest {formatNumber(simulation.max, 0)}{' '}
        · Variation (std. dev.) {formatNumber(simulation.stdDev, 0)} · 1-minute rotation ·{' '}
        {simulation.trials} simulated trials
      </p>
    </div>
  );
}
