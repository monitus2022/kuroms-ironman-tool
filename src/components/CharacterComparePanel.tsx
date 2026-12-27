import { useMemo } from 'react';
import type { CharacterInfoCard } from '../domain/characterInfo';
import { getCharacterJobLabel } from '../domain/characterInfo';
import {
  buildGearComparisonRows,
  buildGearComparisonStatRows,
  type GearComparisonCell,
} from '../domain/gearComparison';
import {
  buildGearProgressionReport,
  type GearProgressionReport,
} from '../domain/gearProgression';
import {
  getLookupRangeBasisUnavailableMessage,
  resolveLookupRangeBasis,
  type LookupRangeBasisDetails,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
import type { AppState, CharacterLookupSettings } from '../domain/types';
import { formatNumber, formatPercent } from '../format';
import {
  createDefaultCharacterLookupSettings,
  getCharacterLookupKey,
} from '../state';
import { HelpHint } from './HelpHint';

interface CharacterComparePanelProps {
  leftCard: CharacterInfoCard;
  rightCard: CharacterInfoCard;
  state: AppState;
}

interface CompareSideData {
  card: CharacterInfoCard;
  settings: CharacterLookupSettings;
  rangeBasis: LookupRangeBasisDetails | null;
  unavailableReason: LookupRangeBasisUnavailableReason | null;
  report: GearProgressionReport;
}

function buildCompareSide(
  card: CharacterInfoCard,
  state: AppState,
): CompareSideData {
  const lookupKey = getCharacterLookupKey(card.name || state.characterInfo.ign);
  const settings =
    state.characterInfo.lookupByIgn[lookupKey] ??
    createDefaultCharacterLookupSettings();
  const resolution = resolveLookupRangeBasis(card, {
    mapleWarriorLevel: settings.mapleWarriorLevel,
    buffs: {
      hasEchoOfHero: settings.hasEchoOfHero,
      hasCallOfTheWild: settings.hasCallOfTheWild,
      hasEmpressPrayer: settings.hasEmpressPrayer,
    },
  });
  const report = buildGearProgressionReport(
    card,
    resolution.basis?.weights ?? null,
  );
  return {
    card,
    settings,
    rangeBasis: resolution.basis,
    unavailableReason: resolution.unavailableReason,
    report,
  };
}

function stageDisplayName(report: GearProgressionReport): string {
  const stage = report.stage;
  if (stage.kind !== 'standard') return stage.name;
  return stage.order === 0 ? 'Blackgate gear' : stage.name;
}

function activeBuffLabels(settings: CharacterLookupSettings): string[] {
  const labels: string[] = [];
  if (settings.hasCallOfTheWild) labels.push('Call of the Wild');
  else if (settings.hasEchoOfHero) labels.push('Echo of Hero');
  if (settings.hasEmpressPrayer) labels.push("Empress's Prayer");
  return labels;
}

function formatSigned(value: number | null): string {
  if (value === null) return '—';
  if (value > 0) return `+${formatNumber(value, 0)}`;
  return formatNumber(value, 0);
}

function formatStatValue(value: number | null): string {
  return value === null ? '—' : formatNumber(value, 2);
}

function formatStatDifference(value: number | null): string {
  if (value === null) return '—';
  const rounded = Math.round(value * 100) / 100;
  if (rounded > 0) return `+${formatNumber(rounded, 2)}`;
  return formatNumber(rounded, 2);
}

function statBreakdownTitle(
  base: number | null,
  equipment: number,
  total: number | null,
): string | undefined {
  if (base === null || total === null) return undefined;
  return `Card base ${formatNumber(base, 2)} + equipment ${formatNumber(
    equipment,
    2,
  )} = ${formatNumber(total, 2)}`;
}

function gapClassName(value: number | null): string {
  if (value === null) return '';
  if (value > 0) return 'gear-gap-positive';
  if (value === 0) return 'gear-gap-zero';
  return 'gear-gap-negative';
}

function CompareSideOverview({
  label,
  side,
}: {
  label: string;
  side: CompareSideData;
}) {
  const { card, settings, rangeBasis, unavailableReason, report } = side;
  const stage = report.stage;
  const recognizedCount = report.items.filter((item) => item.recognized).length;
  const unknownCount = report.items.filter((item) => item.primeUnknown).length;
  const recommendedBossNames = report.recommendedBosses.map((boss) => boss.name);
  const stageSub =
    stage.kind === 'cra-in-progress'
      ? `Missing CRA pieces: ${(stage.craMissing ?? []).join(', ') || '—'}`
      : stage.evidence.length > 0
        ? `Evidence: ${stage.evidence
            .slice(0, 3)
            .map((item) => item.name)
            .join(', ')}${stage.evidence.length > 3 ? '…' : ''}`
        : 'No progression gear recognized yet';
  const buffNames = activeBuffLabels(settings);
  const unavailableMessage = getLookupRangeBasisUnavailableMessage(unavailableReason);

  return (
    <div className="character-compare-side-card">
      <div className="character-compare-side-head">
        <div>
          <span className="character-compare-player-label">{label}</span>
          <h3>{card.name}</h3>
          <p>
            {getCharacterJobLabel(card.job)} · Level {formatNumber(card.level, 0)}
            {card.guildName ? ` · Guild ${card.guildName}` : ''}
          </p>
        </div>
        <span className="badge">
          {rangeBasis ? 'Max-range basis' : 'Raw gap fallback'}
        </span>
      </div>
      <div className="character-compare-summary-grid">
        <div className="stat-box accent">
          <span>Detected stage</span>
          <strong>{stageDisplayName(report)}</strong>
          <small className="stat-sub">{stageSub}</small>
        </div>
        <div className="stat-box">
          <span>Next boss</span>
          <strong>
            {recommendedBossNames.length > 0
              ? recommendedBossNames.join(' / ')
              : '—'}
          </strong>
          <small className="stat-sub">
            {report.nextBoss ? 'Next progression target' : 'No further boss in progression list'}
          </small>
        </div>
        <div className="stat-box">
          <span>Gear pieces checked</span>
          <strong>{report.items.length}</strong>
          <small className="stat-sub">
            {recognizedCount} recognized · {unknownCount} prime unknown
          </small>
        </div>
      </div>
      <p
        className="character-compare-settings"
        title={unavailableMessage ?? undefined}
      >
        <span>Lookup settings</span> Maple / Monkey Warrior Lv{' '}
        {settings.mapleWarriorLevel} ·{' '}
        {buffNames.length > 0 ? buffNames.join(' + ') : 'No Watt buffs'}
        {!rangeBasis ? ' · Raw gap fallback ignores these settings' : ''}
      </p>
    </div>
  );
}

function CompareItemCell({ cell }: { cell: GearComparisonCell | null }) {
  if (!cell) {
    return <span className="character-compare-missing">No equipped item</span>;
  }
  const { item, selectedFused, stats, percentile, netGain, rangeBasisAvailable } =
    cell;
  return (
    <div className="character-compare-item">
      <div className="character-compare-item-head">
        <strong>{item.name}</strong>
        <div className="character-compare-badges">
          {item.isSuperior && <span className="gear-mini-badge">Superior</span>}
          {item.primeUnknown && (
            <span className="gear-mini-badge gear-unknown-badge">
              Prime unknown
            </span>
          )}
          {item.fusible && (
            <span
              className={`character-compare-fused-badge${
                selectedFused ? ' is-fused' : ''
              }`}
            >
              {selectedFused ? 'Fused' : 'Unfused'}
            </span>
          )}
        </div>
      </div>
      {!item.recognized ? (
        <p className="character-compare-item-note">
          Not in curated gear data — prime comparison unavailable
        </p>
      ) : (
        <>
          <div className="character-compare-stats">
            {stats.map((stat) => (
              <span key={stat.key} className="character-compare-stat">
                <span className="character-compare-stat-label">{stat.label}</span>{' '}
                <span>{formatNumber(stat.current, 0)}</span>{' '}
                <span className="gear-stat-arrow">→</span>{' '}
                <span>{stat.prime === null ? '—' : formatNumber(stat.prime, 0)}</span>
                {stat.gap !== null && (
                  <span
                    className={`character-compare-gap ${gapClassName(stat.gap)}`}
                  >
                    ({formatSigned(stat.gap)})
                  </span>
                )}
              </span>
            ))}
          </div>
          {(percentile !== null || netGain !== null) && (
            <div className="character-compare-metrics">
              {percentile !== null && (
                <span className="character-compare-metric">
                  Gear {formatPercent(percentile, 1)}
                </span>
              )}
              {netGain !== null && (
                <span
                  className={`character-compare-metric ${gapClassName(netGain)}`}
                >
                  {rangeBasisAvailable ? 'Net range' : 'Net raw'}{' '}
                  {formatSigned(netGain)}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function CharacterComparePanel({
  leftCard,
  rightCard,
  state,
}: CharacterComparePanelProps) {
  const lookupByIgn = state.characterInfo.lookupByIgn;
  const left = useMemo(
    () => buildCompareSide(leftCard, state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [leftCard, lookupByIgn],
  );
  const right = useMemo(
    () => buildCompareSide(rightCard, state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rightCard, lookupByIgn],
  );
  const rows = useMemo(
    () =>
      buildGearComparisonRows(
        {
          report: left.report,
          fusedSelections: left.settings.fusedSelections,
        },
        {
          report: right.report,
          fusedSelections: right.settings.fusedSelections,
        },
      ),
    [left, right],
  );
  const statRows = useMemo(
    () =>
      buildGearComparisonStatRows(
        left.card,
        left.report,
        right.card,
        right.report,
      ),
    [left, right],
  );

  return (
    <>
      <section className="card character-compare-overview-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Character Comparison</h2>
            <HelpHint text="Read-only comparison of two public characters. Each side uses its own saved Character Lookup settings (Maple / Monkey Warrior level, Watt buff toggles, and fused states). Range gain and Gear % are calculated independently per character from that character's stats and equipment, so absolute range values are not directly comparable across different jobs or base stats." />
          </div>
          <span className="badge">Read-only comparison</span>
        </div>
        <div className="character-compare-overview-grid">
          <CompareSideOverview label="Player 1" side={left} />
          <CompareSideOverview label="Player 2" side={right} />
        </div>
        <p className="sim-meta">
          Each character uses its own saved Lookup settings and fused states.
          Net range and Gear % are separate per-character estimates; they are
          not a combined power ranking. Stages use equipped boss gear only.
        </p>
      </section>

      <section className="card character-compare-stat-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Stat Comparison</h2>
            <HelpHint text="Compares shared relevant stat totals for the two characters. Totals = public card base stats + displayed equipment stats, excluding skill buffs, passives, set bonuses, and Maple Warrior boosts. Watt/Matt is equipment attack total. The middle difference is Player 1 minus Player 2. Compare same-job characters for the cleanest stat comparison." />
          </div>
          <span className="badge">{statRows.length} stats</span>
        </div>
        <div
          className="character-compare-table character-compare-stat-table"
          role="table"
          aria-label="Stat total comparison"
        >
          <div
            className="character-compare-row character-compare-header"
            role="row"
          >
            <div
              className="character-compare-side-cell character-compare-left"
              role="columnheader"
            >
              Player 1 — {leftCard.name}
            </div>
            <div
              className="character-compare-slot-cell character-compare-slot-head"
              role="columnheader"
            >
              Stat / Δ
            </div>
            <div
              className="character-compare-side-cell character-compare-right"
              role="columnheader"
            >
              Player 2 — {rightCard.name}
            </div>
          </div>
          {statRows.map((row) => {
            const diffClass =
              row.difference === null || row.difference === 0
                ? 'is-zero'
                : row.difference > 0
                  ? 'is-positive'
                  : 'is-negative';
            return (
              <div
                key={row.key}
                className="character-compare-row"
                role="row"
              >
                <div
                  className="character-compare-side-cell character-compare-left character-compare-stat-value"
                  role="cell"
                  title={statBreakdownTitle(
                    row.leftBase,
                    row.leftEquipment,
                    row.leftTotal,
                  )}
                >
                  {formatStatValue(row.leftTotal)}
                </div>
                <div
                  className="character-compare-slot-cell character-compare-stat-center"
                  role="rowheader"
                >
                  <strong>{row.label}</strong>
                  <span
                    className={`character-compare-diff ${diffClass}`}
                    aria-label={`Player 1 minus Player 2: ${formatStatDifference(
                      row.difference,
                    )}`}
                  >
                    Δ {formatStatDifference(row.difference)}
                  </span>
                </div>
                <div
                  className="character-compare-side-cell character-compare-right character-compare-stat-value"
                  role="cell"
                  title={statBreakdownTitle(
                    row.rightBase,
                    row.rightEquipment,
                    row.rightTotal,
                  )}
                >
                  {formatStatValue(row.rightTotal)}
                </div>
              </div>
            );
          })}
        </div>
        <p className="sim-meta">
          Totals = public card base stats + displayed equipment stats (excludes
          skills, passives, set bonuses, and Maple buffs). Middle difference =
          Player 1 − Player 2. Compare same-base-job characters for meaningful
          stat differences.
        </p>
      </section>

      <section className="card character-compare-gear-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Gear Comparison</h2>
            <HelpHint text="Equipped progression gear is paired by slot category and occurrence, with the shared Slot column in the middle, Player 1 details left, and Player 2 details right. Missing slots show No equipped item. Same item means both characters have the same item ID; current stats, selected unfused/fused prime, gaps, Gear %, and per-character net range come from each character's own audit and saved settings." />
          </div>
          <span className="badge">{rows.length} slot rows</span>
        </div>
        <div
          className="character-compare-table"
          role="table"
          aria-label="Gear comparison by slot"
        >
          <div
            className="character-compare-row character-compare-header"
            role="row"
          >
            <div
              className="character-compare-side-cell character-compare-left"
              role="columnheader"
            >
              Player 1 — {leftCard.name}
            </div>
            <div
              className="character-compare-slot-cell character-compare-slot-head"
              role="columnheader"
            >
              Slot
            </div>
            <div
              className="character-compare-side-cell character-compare-right"
              role="columnheader"
            >
              Player 2 — {rightCard.name}
            </div>
          </div>
          {rows.map((row) => (
            <div
              key={row.id}
              className="character-compare-row"
              role="row"
            >
              <div
                className="character-compare-side-cell character-compare-left"
                role="cell"
              >
                <CompareItemCell cell={row.left} />
              </div>
              <div
                className="character-compare-slot-cell"
                role="rowheader"
              >
                <strong>{row.slotLabel}</strong>
                {row.sameItem && (
                  <span className="character-compare-same">Same item</span>
                )}
              </div>
              <div
                className="character-compare-side-cell character-compare-right"
                role="cell"
              >
                <CompareItemCell cell={row.right} />
              </div>
            </div>
          ))}
        </div>
        <p className="sim-meta">
          Read-only comparison using each character&apos;s saved Lookup settings
          and fused flags. Net range values are calculated separately per
          character and are not directly comparable across different jobs or
          base stats.
        </p>
      </section>
    </>
  );
}
