import { useEffect, useState } from 'react';
import {
  filterScsOutcomesByPercentOfMax,
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
} from '../domain/scs';
import {
  getScsSimulationTrialCount,
  simulateScs,
  simulateScsAdaptive,
  type ScsSimulationResult,
} from '../domain/scsSimulation';
import type { ScsOutcomeWithRange } from '../domain/scsAdvisor';
import type {
  CharacterState,
  ClassDef,
  Num,
  ScsState,
  ScsThresholdMode,
  ScsTier,
  WeaponDef,
} from '../domain/types';
import { formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import { ScsHistogramChart } from './ScsSimulationCard';

interface ScsSettleSimulatorCardProps {
  scs: ScsState;
  tier: ScsTier;
  slots: number;
  budget: number;
  outcomes: ScsOutcomeWithRange[];
  hasRangeStats: boolean;
  mainStatLabel: string;
  character: CharacterState;
  classDef: ClassDef;
  weapon: WeaponDef;
  baselineRange: { min: number; max: number; avg: number };
  onUpdate: (patch: Partial<ScsState>) => void;
}

interface SettleResults {
  strict: ScsSimulationResult;
  fallback: ScsSimulationResult;
  adaptive: ScsSimulationResult;
  switchAmount: number;
  switchPercent: number;
  trials: number;
}

const SETTLE_SEED = 0x51c5f00d;

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

function clampAttribute(value: number): number {
  return Math.min(20, Math.max(10, Math.round(value)));
}

function clampAttack(value: number): number {
  return Math.min(10, Math.max(5, Math.round(value)));
}

function clampRank(value: Num): number {
  return Math.min(SCS_TOTAL_OUTCOMES, Math.max(1, Math.round(Number(value) || 1)));
}

function clampPercent(value: Num): number {
  return Math.min(100, Math.max(0, Number(value) || 0));
}

function getSettleValidationMessage(
  hasRangeStats: boolean,
  slots: number,
  budget: number,
  strictCount: number,
  fallbackCount: number,
  fallbackLooser: boolean,
  switchPercent: number,
): string | null {
  if (!hasRangeStats) {
    return 'Enter your character stats and Weapon attack in My Character first to simulate settle strategies.';
  }
  if (slots <= 0) return 'Enter at least one scroll slot to simulate.';
  if (!(budget > 0)) {
    return 'Enter a PP budget or Farming hours in the Budget & Settle Advisor to enable adaptive simulation.';
  }
  if (strictCount === 0) return 'The strict threshold accepts no outcomes.';
  if (fallbackCount === 0) return 'The fallback threshold accepts no outcomes.';
  if (!fallbackLooser) {
    return 'Fallback threshold must be looser than strict: it must accept every strict outcome and at least one more.';
  }
  if (!(switchPercent > 0)) return 'Switch trigger must be greater than 0% of starting budget.';
  return null;
}

export function ScsSettleSimulatorCard({
  scs,
  tier,
  slots,
  budget,
  outcomes,
  hasRangeStats,
  mainStatLabel,
  character,
  classDef,
  weapon,
  baselineRange,
  onUpdate,
}: ScsSettleSimulatorCardProps) {
  const [results, setResults] = useState<SettleResults | null>(null);

  const sortedOutcomes = [...outcomes].sort(
    (a, b) =>
      b.rangeGain - a.rangeGain ||
      b.attribute - a.attribute ||
      b.attack - a.attack,
  );
  const strictRank = clampRank(scs.settleStrictRank);
  const strictAttribute = clampAttribute(scs.settleStrictMinAttribute);
  const strictAttack = clampAttack(scs.settleStrictMinAttack);
  const strictPercent = clampPercent(scs.settleStrictMaxPercent);
  const fallbackRank = clampRank(scs.settleFallbackRank);
  const fallbackAttribute = clampAttribute(scs.settleFallbackMinAttribute);
  const fallbackAttack = clampAttack(scs.settleFallbackMinAttack);
  const fallbackPercent = clampPercent(scs.settleFallbackMaxPercent);
  const switchPercent = clampPercent(scs.settleSwitchPercent);

  const selectOutcomes = (
    mode: ScsThresholdMode,
    rank: number,
    minAttribute: number,
    minAttack: number,
    maxPercent: number,
  ): ScsOutcomeWithRange[] => {
    if (!hasRangeStats) return [];
    if (mode === 'rank') return sortedOutcomes.slice(0, rank);
    if (mode === 'value') {
      return sortedOutcomes.filter(
        (outcome) =>
          outcome.attribute >= minAttribute && outcome.attack >= minAttack,
      );
    }
    return filterScsOutcomesByPercentOfMax(
      sortedOutcomes,
      (outcome) => outcome.rangeGain,
      maxPercent,
    );
  };

  const strictOutcomes = selectOutcomes(
    scs.settleStrictMode,
    strictRank,
    strictAttribute,
    strictAttack,
    strictPercent,
  );
  const fallbackOutcomes = selectOutcomes(
    scs.settleFallbackMode,
    fallbackRank,
    fallbackAttribute,
    fallbackAttack,
    fallbackPercent,
  );
  const strictIds = strictOutcomes.map((outcome) => outcome.id);
  const fallbackIds = fallbackOutcomes.map((outcome) => outcome.id);
  const fallbackIdSet = new Set(fallbackIds);
  const fallbackLooser =
    strictIds.length > 0 &&
    fallbackIds.length > strictIds.length &&
    strictIds.every((id) => fallbackIdSet.has(id));
  const invalidMessage = getSettleValidationMessage(
    hasRangeStats,
    slots,
    budget,
    strictIds.length,
    fallbackIds.length,
    fallbackLooser,
    switchPercent,
  );
  const canRun = invalidMessage === null;
  const switchAmount = budget * (switchPercent / 100);
  const trials = getScsSimulationTrialCount(strictIds.length, slots);
  const strictSummary =
    scs.settleStrictMode === 'rank'
      ? `Top ${strictRank}`
      : scs.settleStrictMode === 'value'
        ? `+${strictAttribute}/+${strictAttack}`
        : `≥ ${formatNumber(strictPercent, 2)}% of max`;
  const fallbackSummary =
    scs.settleFallbackMode === 'rank'
      ? `Top ${fallbackRank}`
      : scs.settleFallbackMode === 'value'
        ? `+${fallbackAttribute}/+${fallbackAttack}`
        : `≥ ${formatNumber(fallbackPercent, 2)}% of max`;

  const signature = JSON.stringify({
    tier,
    slots,
    budget,
    strict: [
      scs.settleStrictMode,
      strictRank,
      strictAttribute,
      strictAttack,
      strictPercent,
    ],
    fallback: [
      scs.settleFallbackMode,
      fallbackRank,
      fallbackAttribute,
      fallbackAttack,
      fallbackPercent,
    ],
    switchPercent,
    strictIds,
    fallbackIds,
    character: {
      stats: character.stats,
      weaponAttack: character.weaponAttack,
      masteryPercent: character.masteryPercent,
      hasEchoOfHero: character.hasEchoOfHero,
      hasCallOfTheWild: character.hasCallOfTheWild,
      hasEmpressPrayer: character.hasEmpressPrayer,
    },
    classDef: classDef.key,
    weapon: weapon.id,
    baselineAvg: baselineRange.avg,
  });
  useEffect(() => {
    setResults(null);
  }, [signature]);

  const runSimulation = () => {
    if (!canRun) return;
    const baseInput = {
      tier,
      slots,
      budget,
      character,
      classDef,
      weapon,
      baselineRange,
    };
    const trialsToRun = Math.max(1, trials);
    const strict = simulateScs(
      { ...baseInput, acceptedOutcomeIds: strictIds },
      { trials: trialsToRun, seed: SETTLE_SEED },
    );
    const fallback = simulateScs(
      { ...baseInput, acceptedOutcomeIds: fallbackIds },
      { trials: trialsToRun, seed: SETTLE_SEED },
    );
    const adaptive = simulateScsAdaptive(
      {
        ...baseInput,
        strictAcceptedOutcomeIds: strictIds,
        fallbackAcceptedOutcomeIds: fallbackIds,
        switchAtRemainingPp: switchAmount,
      },
      { trials: trialsToRun, seed: SETTLE_SEED },
    );
    setResults({
      strict,
      fallback,
      adaptive,
      switchAmount,
      switchPercent,
      trials: trialsToRun,
    });
  };

  const renderStrategyRow = (
    label: string,
    result: ScsSimulationResult,
    adaptive = false,
  ) => (
    <tr key={label} className={adaptive ? 'scs-settle-adaptive-row' : undefined}>
      <td>{label}</td>
      <td className="num">
        {formatPercent(result.completionProbability * 100, 2)}
        <small className="stat-sub scs-table-sub">
          {result.completedTrials} / {result.trials} trials
        </small>
      </td>
      <td className="num">
        {formatNumber(result.averageFilledSlots, 2)} / {slots}
        <small className="stat-sub scs-table-sub">
          {result.averageIncompleteFilledSlots === null
            ? 'no incomplete'
            : `incomplete avg ${formatNumber(result.averageIncompleteFilledSlots, 2)}`}
        </small>
      </td>
      <td className="num">{result.cost ? formatPp(result.cost.median) : '—'}</td>
      <td className="num">{result.cost ? formatPp(result.cost.p90) : '—'}</td>
      <td className="num">
        {result.averageFilledSlots > 0
          ? `+${formatNumber(result.averageAcceptedAttribute, 2)} / +${formatNumber(result.averageAcceptedAttack, 2)}`
          : '—'}
      </td>
      <td className="num">
        {result.rangeGainPercent
          ? `+${formatNumber(result.rangeGainPercent.mean, 2)}%`
          : '—'}
      </td>
    </tr>
  );

  const renderPolicyFields = (params: {
    key: 'strict' | 'fallback';
    mode: ScsThresholdMode;
    minAttribute: number;
    minAttack: number;
    rank: number;
    maxPercent: number;
    setMode: (mode: ScsThresholdMode) => void;
    setMinAttribute: (value: number) => void;
    setMinAttack: (value: number) => void;
    setRank: (value: Num) => void;
    setMaxPercent: (value: Num) => void;
    acceptedCount: number;
  }) => (
    <>
      <label className="field">
        <span>{params.key === 'strict' ? 'Strict threshold type' : 'Fallback threshold type'}</span>
        <select
          value={params.mode}
          onChange={(event) =>
            params.setMode(event.target.value as ScsThresholdMode)
          }
        >
          <option value="value">By value</option>
          <option value="rank">By rank</option>
          <option value="maxPercent">By % of max</option>
        </select>
      </label>
      {params.mode === 'rank' ? (
        <label className="field">
          <span>Top rolls out of 66</span>
          <NumInput
            value={params.rank}
            min={1}
            max={SCS_TOTAL_OUTCOMES}
            step={1}
            onValueChange={params.setRank}
          />
        </label>
      ) : params.mode === 'maxPercent' ? (
        <label className="field">
          <span>Minimum % of max (20/10)</span>
          <NumInput
            value={params.maxPercent}
            min={0}
            max={100}
            step="any"
            placeholder="e.g. 100"
            onValueChange={params.setMaxPercent}
          />
        </label>
      ) : (
        <div className="form-grid two-columns scs-settle-value-inputs">
          <label className="field">
            <span>Minimum attribute</span>
            <select
              value={params.minAttribute}
              onChange={(event) =>
                params.setMinAttribute(Number(event.target.value))
              }
            >
              {SCS_ATTRIBUTE_VALUES.map((value) => (
                <option key={value} value={value}>
                  +{value} {mainStatLabel}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Minimum attack</span>
            <select
              value={params.minAttack}
              onChange={(event) =>
                params.setMinAttack(Number(event.target.value))
              }
            >
              {SCS_ATTACK_VALUES.map((value) => (
                <option key={value} value={value}>
                  +{value} WATK
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <small className="field-note">
        Accepts {params.acceptedCount}/66 outcomes (
        {formatPercent((params.acceptedCount / 66) * 100, 2)} per roll).
      </small>
    </>
  );

  return (
    <section className="card scs-settle-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Adaptive Settle Simulator</h2>
          <HelpHint text="Simulates filling all scroll slots with a strict threshold first, then switching to a looser fallback threshold once remaining PP falls below the chosen percentage of starting budget. Designed for choosing between two acceptable quality floors, for example chasing +20/+10 first and settling for +18/+8 or better when budget gets tight. If you only accept perfect rolls, use the fixed SCS Simulation instead. Compares fixed strict, fixed fallback, and adaptive strategies with the same random seed. Requires a PP budget or farming-hours budget." />
        </div>
        {results && <span className="badge">{results.trials} trials</span>}
      </div>

      <div className="scs-settle-policy-grid">
        <div className="scs-settle-policy-block">
          <span className="field-label">Strict threshold (start)</span>
          {renderPolicyFields({
            key: 'strict',
            mode: scs.settleStrictMode,
            minAttribute: strictAttribute,
            minAttack: strictAttack,
            rank: strictRank,
            maxPercent: strictPercent,
            setMode: (mode) => onUpdate({ settleStrictMode: mode }),
            setMinAttribute: (value) =>
              onUpdate({ settleStrictMinAttribute: value }),
            setMinAttack: (value) =>
              onUpdate({ settleStrictMinAttack: value }),
            setRank: (value) => onUpdate({ settleStrictRank: value }),
            setMaxPercent: (value) =>
              onUpdate({ settleStrictMaxPercent: value }),
            acceptedCount: strictIds.length,
          })}
        </div>
        <div className="scs-settle-policy-block">
          <span className="field-label">Fallback threshold (settle)</span>
          {renderPolicyFields({
            key: 'fallback',
            mode: scs.settleFallbackMode,
            minAttribute: fallbackAttribute,
            minAttack: fallbackAttack,
            rank: fallbackRank,
            maxPercent: fallbackPercent,
            setMode: (mode) => onUpdate({ settleFallbackMode: mode }),
            setMinAttribute: (value) =>
              onUpdate({ settleFallbackMinAttribute: value }),
            setMinAttack: (value) =>
              onUpdate({ settleFallbackMinAttack: value }),
            setRank: (value) => onUpdate({ settleFallbackRank: value }),
            setMaxPercent: (value) =>
              onUpdate({ settleFallbackMaxPercent: value }),
            acceptedCount: fallbackIds.length,
          })}
        </div>
      </div>

      <div className="scs-settle-run-controls">
        <label className="field">
          <span>Switch when remaining budget below (%)</span>
          <NumInput
            value={scs.settleSwitchPercent}
            min={1}
            max={100}
            step="any"
            onValueChange={(value) => onUpdate({ settleSwitchPercent: value })}
          />
          <small className="field-note">
            Switch below {formatPp(switchAmount)} remaining of {formatPp(budget)} budget.
          </small>
        </label>
        <div className="stat-box scs-settle-logic-box">
          <span>Adaptive switch</span>
          <strong>{formatNumber(switchPercent, 2)}% remaining</strong>
          <small className="stat-sub">
            After trigger, accept fallback outcomes for the rest of the trial.
          </small>
        </div>
        <div className="field scs-sim-run-wrap">
          <span>Simulation</span>
          <button
            type="button"
            className="simulate-button"
            disabled={!canRun}
            onClick={runSimulation}
          >
            Run simulation
          </button>
        </div>
      </div>

      {invalidMessage ? (
        <p className="special-rule scs-character-reminder scs-settle-message">
          {invalidMessage}
        </p>
      ) : (
        !results && (
          <p className="sim-placeholder">
            Click Run simulation to compare fixed strict, fixed fallback, and adaptive
            strategies across {trials} trials. Editing inputs clears results.
          </p>
        )
      )}

      {results && (
        <>
          <div className="table-wrap scs-settle-table-wrap">
            <table className="scs-settle-table">
              <thead>
                <tr>
                  <th>Strategy</th>
                  <th className="num">Complete in budget</th>
                  <th className="num">Avg filled slots</th>
                  <th className="num">Median PP</th>
                  <th className="num">P90 PP</th>
                  <th className="num">Avg accepted roll</th>
                  <th className="num">Avg range gain (completed)</th>
                </tr>
              </thead>
              <tbody>
                {renderStrategyRow(
                  `Fixed strict (${strictSummary})`,
                  results.strict,
                )}
                {renderStrategyRow(
                  `Fixed fallback (${fallbackSummary})`,
                  results.fallback,
                )}
                {renderStrategyRow(
                  `Adaptive (strict → fallback below ${formatNumber(results.switchPercent, 2)}% remaining)`,
                  results.adaptive,
                  true,
                )}
              </tbody>
            </table>
          </div>

          {results.adaptive.cost && results.adaptive.rangeGainPercent ? (
            <>
              <ScsHistogramChart
                title="Adaptive Total PP Cost Distribution"
                data={results.adaptive.cost}
                formatValue={(value) => formatPp(value)}
                markerValue={budget}
                markerLabel="Budget"
              />
              <ScsHistogramChart
                title="Adaptive Final Range Gain Distribution (completed trials)"
                data={results.adaptive.rangeGainPercent}
                formatValue={(value) => `+${formatNumber(value, 2)}%`}
              />
            </>
          ) : (
            <p className="sim-placeholder">
              No adaptive trial completed within the current budget across{' '}
              {results.trials} trials.
            </p>
          )}
        </>
      )}
    </section>
  );
}
