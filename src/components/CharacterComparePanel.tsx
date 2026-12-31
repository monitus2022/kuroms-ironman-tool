import { useEffect, useMemo, useState } from 'react';
import type { CharacterInfoCard } from '../domain/characterInfo';
import { getCharacterJobLabel } from '../domain/characterInfo';
import {
  buildGearComparisonRows,
  hasMatchingStatProfiles,
  type GearComparisonCell,
} from '../domain/gearComparison';
import {
  buildGearProgressionReport,
  type GearProgressionReport,
} from '../domain/gearProgression';
import {
  getLookupRangeBasisUnavailableMessage,
  getMapleWarriorBoostPercent,
  IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL,
  MAPLE_WARRIOR_LEVELS,
  resolveLookupRangeBasis,
  type LookupRangeBasisDetails,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
import type { SiteMode } from '../siteMode';
import type { AppState, CharacterLookupSettings } from '../domain/types';
import { calculateCharacterGearPrime } from '../domain/characterGearPrime';
import { formatNumber, formatPercent, formatShortNumber } from '../format';
import {
  createDefaultCharacterLookupSettings,
  getCharacterLookupKey,
} from '../state';
import { CharacterPortrait } from './CharacterInfoEquipment';
import { HelpHint } from './HelpHint';

interface CharacterComparePanelProps {
  leftCard: CharacterInfoCard;
  rightCard: CharacterInfoCard;
  state: AppState;
  mode: SiteMode;
}

type SharedRangeSettings = Pick<
  CharacterLookupSettings,
  'hasCallOfTheWild' | 'hasEmpressPrayer' | 'mapleWarriorLevel'
>;

interface CompareSideData {
  card: CharacterInfoCard;
  settings: CharacterLookupSettings;
  rangeBasis: LookupRangeBasisDetails | null;
  unavailableReason: LookupRangeBasisUnavailableReason | null;
  report: GearProgressionReport;
}

function defaultSharedRangeSettings(): SharedRangeSettings {
  const defaults = createDefaultCharacterLookupSettings();
  return {
    hasCallOfTheWild: defaults.hasCallOfTheWild,
    hasEmpressPrayer: defaults.hasEmpressPrayer,
    mapleWarriorLevel: defaults.mapleWarriorLevel,
  };
}

function buildCompareSide(
  card: CharacterInfoCard,
  state: AppState,
  sharedRange: SharedRangeSettings | null,
  mode: SiteMode,
): CompareSideData {
  const lookupKey = getCharacterLookupKey(card.name || state.characterInfo.ign);
  const savedSettings =
    state.characterInfo.lookupByIgn[lookupKey] ??
    createDefaultCharacterLookupSettings();
  const settings = sharedRange
    ? { ...savedSettings, ...sharedRange }
    : savedSettings;
  const resolution = resolveLookupRangeBasis(card, {
    mode,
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
  else labels.push('Echo of Hero');
  if (settings.hasEmpressPrayer) labels.push("Empress's Prayer");
  return labels;
}

function formatSigned(value: number | null): string {
  if (value === null) return '—';
  if (value > 0) return `+${formatNumber(value, 0)}`;
  return formatNumber(value, 0);
}

function formatItemStatAdvantage(value: number): string {
  const rounded = Math.round(Math.abs(value) * 100) / 100;
  return `+${formatNumber(rounded, 2)}`;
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
  usingSharedSettings,
}: {
  label: string;
  side: CompareSideData;
  usingSharedSettings: boolean;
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
  const buffNames = rangeBasis?.activeBuffLabels ?? activeBuffLabels(settings);
  const effectiveMapleLevel =
    rangeBasis?.mapleWarriorLevel ?? settings.mapleWarriorLevel;
  const unavailableMessage = getLookupRangeBasisUnavailableMessage(unavailableReason);
  const overallPrime = calculateCharacterGearPrime(
    report.items,
    report.statColumns,
    settings.fusedSelections,
    rangeBasis,
  );
  const isMagicianBasis = rangeBasis?.kind === 'magician';

  return (
    <div className="character-compare-side-card">
      <div className="character-compare-side-head">
        <div className="character-compare-side-identity">
          <CharacterPortrait playerId={card.id} />
          <div>
            <span className="character-compare-player-label">{label}</span>
            <h3>{card.name}</h3>
            <p>
              {getCharacterJobLabel(card.job)} · Level {formatNumber(card.level, 0)}
              {card.guildName ? ` · Guild ${card.guildName}` : ''}
            </p>
          </div>
        </div>
        <div
          className="character-compare-prime"
          title={
            overallPrime
              ? `Gear-based estimate: estimated current ${
                  isMagicianBasis ? 'magician spell power' : 'max range'
                } divided by estimated full-prime ${
                  isMagicianBasis ? 'magician spell power' : 'max range'
                } using the same character, ${
                  isMagicianBasis
                    ? 'INT/Matt equipment stats, attack buffs, and selected Fused states'
                    : 'weapon, buffs, and selected Fused states'
                }.${
                  overallPrime.unknownItemCount > 0
                    ? ` ${overallPrime.unknownItemCount} prime-unknown item${overallPrime.unknownItemCount === 1 ? '' : 's'} left at current stats.`
                    : ''
                }`
              : 'Gain basis unavailable for this character.'
          }
        >
          <span>Overall Prime %</span>
          <strong>
            {overallPrime ? formatPercent(overallPrime.percent, 1) : '—'}
          </strong>
          <small>
            {overallPrime
              ? `${formatShortNumber(overallPrime.currentMaxRange)} / ${formatShortNumber(overallPrime.primeMaxRange)} est. ${isMagicianBasis ? 'spell power' : 'max range'}`
              : 'Gain basis unavailable'}
          </small>
        </div>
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
      <p className="character-compare-settings">
        <span>Relevant stats</span>{' '}
        {report.statColumns.map((column) => column.label).join(' / ')}
      </p>
      <p
        className="character-compare-settings"
        title={unavailableMessage ?? undefined}
      >
        <span>{usingSharedSettings ? 'Shared comparison settings' : 'Lookup settings'}</span>{' '}
        Maple / Monkey Warrior Lv{' '}
        {effectiveMapleLevel} ·{' '}
        {buffNames.length > 0 ? buffNames.join(' + ') : 'No attack buffs'}
        {isMagicianBasis ? ' · Mage spell power (attack buffs multiply Matt)' : ''}
        {!rangeBasis ? ' · Raw gap fallback ignores these settings' : ''}
      </p>
    </div>
  );
}

function CompareItemCell({ cell }: { cell: GearComparisonCell | null }) {
  if (!cell) {
    return <span className="character-compare-missing">No equipped item</span>;
  }
  const {
    item,
    selectedFused,
    stats,
    percentile,
    netGain,
    netGainKind,
    rangeBasisAvailable,
  } = cell;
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
                  {rangeBasisAvailable
                    ? netGainKind === 'spellPower'
                      ? 'Net spell power'
                      : 'Net range'
                    : 'Net raw'}{' '}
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
  mode,
}: CharacterComparePanelProps) {
  const isIronman = mode === 'ironman';
  const lookupByIgn = state.characterInfo.lookupByIgn;
  const [useSharedRange, setUseSharedRange] = useState(true);
  const [sharedRange, setSharedRange] = useState<SharedRangeSettings>(
    defaultSharedRangeSettings,
  );
  useEffect(() => {
    setUseSharedRange(true);
    setSharedRange(defaultSharedRangeSettings());
  }, [leftCard.name, rightCard.name]);
  const sharedOverride = useSharedRange ? sharedRange : null;
  const left = useMemo(
    () => buildCompareSide(leftCard, state, sharedOverride, mode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [leftCard, lookupByIgn, sharedOverride, mode],
  );
  const right = useMemo(
    () => buildCompareSide(rightCard, state, sharedOverride, mode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rightCard, lookupByIgn, sharedOverride, mode],
  );
  const rangeBuffOptions: Array<{
    key: 'hasCallOfTheWild' | 'hasEmpressPrayer';
    label: string;
  }> = [
    { key: 'hasCallOfTheWild', label: 'Call of the Wild (+10%)' },
    { key: 'hasEmpressPrayer', label: "Empress's Prayer (+4%)" },
  ];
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
  const sameStatProfile = hasMatchingStatProfiles(left.report, right.report);
  const bothMagician =
    left.rangeBasis?.kind === 'magician' &&
    right.rangeBasis?.kind === 'magician';
  const bothPhysical =
    left.rangeBasis?.kind === 'physical' &&
    right.rangeBasis?.kind === 'physical';
  const metricPhrase = bothMagician
    ? 'spell power'
    : bothPhysical
      ? 'range'
      : 'range / spell power';
  const ironmanAutoText = bothMagician
    ? `Ironman automatic: Maple / Monkey Warrior Lv ${IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL} (+${getMapleWarriorBoostPercent(
        IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL,
      )}% base stats) · Call of the Wild + Empress's Prayer (×1.144 Matt) · automatic individual job Magic ATT buff when applicable (Blaze Wizard Final Flame Elemental +3%, Battle Mage Dark Aura +7%) · no weapon multiplier for Magician`
    : bothPhysical
      ? `Ironman automatic: Maple / Monkey Warrior Lv ${IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL} (+${getMapleWarriorBoostPercent(
          IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL,
        )}% base stats) · Call of the Wild + Empress's Prayer (×1.144 Watt) · automatic individual job weapon attack buff per character`
      : `Ironman automatic: Maple / Monkey Warrior Lv ${IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL} (+${getMapleWarriorBoostPercent(
          IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL,
        )}% base stats) · Call of the Wild + Empress's Prayer (×1.144 Watt / Matt per character) · automatic individual job weapon attack buff where applicable`;

  return (
    <>
      <section className="card character-compare-overview-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Character Comparison</h2>
            <HelpHint text="Read-only comparison of two public characters. Range gain and Gear % are calculated independently per character from its stats and equipment; the shared range settings override in Gear Comparison applies to both sides in Regular mode when enabled, while Ironman mode uses fixed automatic @buffme and job buff settings. Fused selections stay per character. Absolute range or spell power values are not directly comparable across different jobs or base stats." />
          </div>
          <span className="badge">Read-only comparison</span>
        </div>
        <div className="character-compare-overview-grid">
          <CompareSideOverview
            label="Player 1"
            side={left}
            usingSharedSettings={!isIronman && useSharedRange}
          />
          <CompareSideOverview
            label="Player 2"
            side={right}
            usingSharedSettings={!isIronman && useSharedRange}
          />
        </div>
        <p className="sim-meta">
          Net {metricPhrase} and Gear % are separate per-character estimates; they
          are not a combined power ranking. Stages use equipped boss gear only.
        </p>
      </section>

      <section className="card character-compare-gear-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Gear Comparison</h2>
            <HelpHint text="Equipped progression gear is paired by slot category and occurrence, with the shared Slot column in the middle, Player 1 details left, and Player 2 details right. Missing slots show No equipped item. Same item means both characters have the same item ID; current stats, selected unfused/fused prime, gaps, Gear %, and per-character net range come from each character's own audit and effective mode settings (Ironman fixed @buffme and job buffs; Regular saved or shared lookup settings). When both items are recognized and stat profiles match, stat advantages are shown inside the center Slot cell." />
          </div>
          <span className="badge">{rows.length} slot rows</span>
        </div>
        {isIronman ? (
          <div
            className="character-compare-shared-settings"
            role="group"
            aria-label="Automatic Ironman range settings"
          >
            <span className="character-compare-auto-range">
              {ironmanAutoText}
            </span>
          </div>
        ) : (
          <div
            className="character-compare-shared-settings"
            role="group"
            aria-label="Shared comparison range settings"
          >
            <label className="character-compare-shared-toggle">
              <input
                type="checkbox"
                checked={useSharedRange}
                onChange={(event) => setUseSharedRange(event.target.checked)}
              />
              <span>Use same range settings for both</span>
            </label>
            <label className="gear-maple-warrior-field">
              <span>Maple / Monkey Warrior</span>
              <select
                value={sharedRange.mapleWarriorLevel}
                aria-label="Shared Maple Warrior or Monkey Warrior level"
                disabled={!useSharedRange}
                onChange={(event) =>
                  setSharedRange((previous) => ({
                    ...previous,
                    mapleWarriorLevel: Number(event.target.value),
                  }))
                }
              >
                {MAPLE_WARRIOR_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    Lv {level} (+{getMapleWarriorBoostPercent(level)}%)
                  </option>
                ))}
              </select>
            </label>
            <div className="gear-range-buff-options">
              {rangeBuffOptions.map((option) => (
                <label className="gear-range-buff-option" key={option.key}>
                  <input
                    type="checkbox"
                    checked={sharedRange[option.key]}
                    disabled={!useSharedRange}
                    onChange={(event) =>
                      setSharedRange((previous) => ({
                        ...previous,
                        [option.key]: event.target.checked,
                      }))
                    }
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            <span className="gear-range-job-buff">
              Echo of Hero +4% auto unless Call of the Wild is on
            </span>
          </div>
        )}
        {!sameStatProfile && (
          <p className="character-compare-profile-note" role="note">
            Different stat profiles: Player 1 uses{' '}
            {left.report.statColumns.map((column) => column.label).join(' / ')}{' '}
            while Player 2 uses{' '}
            {right.report.statColumns.map((column) => column.label).join(' / ')}.
            Per-gear stat advantages are hidden because the main stats differ;
            gear items, stages, and each side&apos;s own stats are still shown.
          </p>
        )}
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
              Slot / Δ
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
                title={
                  row.statDiffs.length > 0
                    ? `Stat advantage: ${row.statDiffs
                        .map((diff) =>
                          diff.difference > 0
                            ? `Player 1 leads ${diff.label} by ${formatNumber(
                                diff.difference,
                                2,
                              )}`
                            : `Player 2 leads ${diff.label} by ${formatNumber(
                                Math.abs(diff.difference),
                                2,
                              )}`,
                        )
                        .join(' · ')}`
                    : undefined
                }
              >
                <strong>{row.slotLabel}</strong>
                {row.sameItem && (
                  <span className="character-compare-same">Same item</span>
                )}
                {row.statDiffs.length > 0 && (
                  <span className="character-compare-slot-diffs">
                    <span className="character-compare-slot-diff-grid">
                      <span className="character-compare-slot-diff-column is-p1">
                        {row.statDiffs
                          .filter((diff) => diff.difference > 0)
                          .map((diff) => (
                            <span
                              key={diff.key}
                              className="character-compare-slot-diff is-positive"
                            >
                              {diff.label}{' '}
                              {formatItemStatAdvantage(diff.difference)}
                            </span>
                          ))}
                      </span>
                      <span className="character-compare-slot-diff-column is-p2">
                        {row.statDiffs
                          .filter((diff) => diff.difference < 0)
                          .map((diff) => (
                            <span
                              key={diff.key}
                              className="character-compare-slot-diff is-negative"
                            >
                              {diff.label}{' '}
                              {formatItemStatAdvantage(diff.difference)}
                            </span>
                          ))}
                      </span>
                    </span>
                  </span>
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
          Read-only comparison. Fused selections remain per character. Net{' '}
          {metricPhrase} values are calculated separately per character and are
          not directly comparable across different jobs or base stats.
        </p>
      </section>
    </>
  );
}
