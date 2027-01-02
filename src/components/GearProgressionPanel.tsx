import { useMemo, useState } from 'react';
import type { CharacterInfoCard } from '../domain/characterInfo';
import {
  buildGearProgressionReport,
  getGearItemName,
  type AuditedGearItem,
  type GearFusionSuggestion,
  type ProgressionBossClear,
  type ProgressionTimelineNode,
  type GearRangeWeights,
} from '../domain/gearProgression';
import {
  getLookupRangeBasisUnavailableMessage,
  type LookupRangeBasisDetails,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
import type { SiteMode } from '../siteMode';
import {
  gearItemKey,
  resolveFusedSelection,
  selectedUpgradeGap,
} from '../domain/gearComparison';
import { calculateCharacterGearPrime } from '../domain/characterGearPrime';
import { MAGICIAN_SPELL_POWER_INT_THRESHOLD } from '../domain/formula';
import {
  formatDurationSeconds,
  formatNumber,
  formatPercent,
  formatShortNumber,
} from '../format';
import { HelpHint } from './HelpHint';
import { GearAuditTable, type RangeBuffKey } from './GearAuditTable';

function MagicianFormulaCard({ basis }: { basis: LookupRangeBasisDetails }) {
  const totalInt = basis.mainStat;
  const thresholdBonus = Math.max(
    0,
    totalInt - MAGICIAN_SPELL_POWER_INT_THRESHOLD,
  );
  const buffLabels =
    basis.activeBuffLabels.length > 0
      ? basis.activeBuffLabels.join(' + ')
      : 'no attack buffs';
  return (
    <section
      className="card magician-formula-card"
      aria-labelledby="magician-formula-title"
    >
      <div className="card-header">
        <div className="card-title">
          <h2 id="magician-formula-title">Magician Formula</h2>
        </div>
        <span className="badge">KuroMS Custom Magician formula</span>
      </div>
      <p className="magician-formula-equation">
        <code>S = Total INT + (INT above 10,000) + 5 × Gear Matt</code>
        <code>
          = Total INT up to 10,000 + 2 × (INT above 10,000) + 5 × Gear Matt
        </code>
      </p>
      <p className="magician-formula-subtitle">
        Stats from base INT and gear stats only; job skills, Hyper Stats, Hyper
        skills, and set bonuses are not included.
      </p>
      <dl className="character-info-range-basis-list">
        <dt>Total INT</dt>
        <dd>
          <strong>{formatNumber(totalInt, 2)}</strong> = base INT boosted by Maple
          / Monkey Warrior ({formatNumber(basis.boostedBaseStats.int, 2)}) +
          equipment INT ({formatNumber(basis.equipmentStats.int ?? 0, 2)})
        </dd>

        <dt>Gear Matt applied</dt>
        <dd>
          <strong>{formatNumber(basis.panelWatt, 2)}</strong> buffed Gear Matt ={' '}
          {formatNumber(basis.gearAttack, 2)} equipment Matt ×{' '}
          {formatNumber(basis.watkMultiplier, 3)} ({buffLabels})
        </dd>

        <dt>10,000 INT bonus</dt>
        <dd>
          <strong>+{formatNumber(thresholdBonus, 2)}</strong> Spell Power from INT
          above {formatNumber(MAGICIAN_SPELL_POWER_INT_THRESHOLD, 0)}
        </dd>

        <dt>Current Spell Power</dt>
        <dd>
          <strong>{formatNumber(basis.spellPower ?? 0, 2)}</strong> = INT{' '}
          {formatNumber(totalInt, 2)} + 5 × buffed Gear Matt{' '}
          {formatNumber(basis.panelWatt, 2)} + bonus INT{' '}
          {formatNumber(thresholdBonus, 2)}
        </dd>
      </dl>
      <div className="magician-ratio-grid">
        <div className="stat-box">
          <span>Matt-to-INT ratio · INT up to 10,000</span>
          <strong>1 Matt = 5 INT</strong>
        </div>
        <div className="stat-box">
          <span>Matt-to-INT ratio · INT above 10,000</span>
          <strong>1 Matt = 2.5 INT</strong>
        </div>
      </div>
    </section>
  );
}


function timelineStatusLabel(node: ProgressionTimelineNode): string {
  if (node.status === 'completed') return 'Completed';
  if (node.status === 'next') return 'Next';
  if (node.status === 'future') return 'Future';
  if (node.kind === 'start') return 'Starting point';
  if (node.kind === 'group') {
    const complete = node.pieces?.every((piece) => piece.equipped) ?? false;
    return complete ? 'Complete' : 'In progress';
  }
  return 'You are here';
}

function timelineMarker(node: ProgressionTimelineNode): string {
  if (node.status === 'completed') return '✓';
  if (node.status === 'current') return '●';
  if (node.status === 'next') return '→';
  return '○';
}

function bossClearTitle(clear: ProgressionBossClear): string {
  const parts = [`Cleared ${formatNumber(clear.clears, 0)}×`];
  if (clear.firstClear) parts.push(`first ${clear.firstClear}`);
  if (clear.lastClear) parts.push(`last ${clear.lastClear}`);
  if (clear.bestMs !== null) {
    parts.push(`best ${formatDurationSeconds(clear.bestMs / 1000)}`);
  }
  return parts.join(' · ');
}

interface GearProgressionPanelProps {
  card: CharacterInfoCard;
  mode: SiteMode;
  rangeBasis: LookupRangeBasisDetails | null;
  rangeWeights: GearRangeWeights | null;
  rangeBasisUnavailableReason?: LookupRangeBasisUnavailableReason | null;
  showTimeline: boolean;
  onShowTimelineChange: (show: boolean) => void;
  rangeBuffs: Record<RangeBuffKey, boolean>;
  onRangeBuffChange: (buff: RangeBuffKey, checked: boolean) => void;
  mapleWarriorLevel: number;
  onMapleWarriorLevelChange: (level: number) => void;
  fusedSelections: Record<string, boolean>;
  onToggleFused: (key: string, fused: boolean) => void;
}

export function GearProgressionPanel({
  card,
  mode,
  rangeBasis,
  rangeWeights,
  rangeBasisUnavailableReason = null,
  showTimeline,
  onShowTimelineChange,
  rangeBuffs,
  onRangeBuffChange,
  mapleWarriorLevel,
  onMapleWarriorLevelChange,
  fusedSelections,
  onToggleFused,
}: GearProgressionPanelProps) {
  const report = useMemo(
    () => buildGearProgressionReport(card, rangeWeights),
    [card, rangeWeights],
  );
  const usesRangeGain = report.rangeWeights !== null;
  const isMagicianBasis = rangeBasis?.kind === 'magician';
  const gainLabel = usesRangeGain
    ? isMagicianBasis
      ? 'est. spell power gain'
      : 'est. max range gain'
    : 'net raw stat gain';
  const suggestionHelpText = usesRangeGain
    ? isMagicianBasis
      ? "Ranked by net estimated magician spell power gain. Remake/Buy entries replace each current item with the selected unfused or fused prime (positive = upgrade; negative = loss, not listed), using S = Total INT + 5 × buffed Gear Matt + max(0, Total INT − 10,000) with boosted base stats, displayed equipment stats, and active lookup attack buffs multiplying equipment Matt (no weapon multiplier; other mage buffs/passives/set bonuses are not invented). For each unfused fusible item, a separate Fuse entry adds only the best matching previous-set donor's fused final stats × 20% to the current item and includes its own spell power gain in the same ranking. Fusing costs/resources and donor ownership are not modeled; the player judges whether fusing is worth it. Suggestions always assume remaking gear on Ironman or buying a new copy on regular servers; they do not recommend rescrolling."
      : "Ranked by net estimated maximum range gain. Remake/Buy entries replace each current item with the selected unfused or fused prime (positive = upgrade; negative = loss, not listed), using the looked-up character stat/equipment basis, mode-effective Maple / Monkey Warrior and Watt buffs (Ironman fixed @buffme values; Regular lookup settings), the automatic individual job weapon attack buff, and equipped weapon multiplier (maximum range, no mastery assumption). For each unfused fusible item, a separate Fuse entry adds only the best matching previous-set donor's fused final stats × 20% to the current item and includes its own range gain in the same ranking. Fusing costs/resources and donor ownership are not modeled; the player judges whether fusing is worth it. Suggestions always assume remaking gear on Ironman or buying a new copy on regular servers; they do not recommend rescrolling."
    : "Gain estimate could not be generated for this character, so suggestions are sorted by net unweighted stat change. Remake/Buy entries replace each current item with the selected unfused or fused prime (positive = upgrade; negative = loss, not listed). For each unfused fusible item, a separate Fuse entry adds only the best matching previous-set donor's fused final stats × 20% to the current item and is ranked with the other upgrades. Fusing costs/resources and donor ownership are not modeled. Suggestions always assume remaking gear on Ironman or buying a new copy on regular servers; they do not recommend rescrolling.";
  const suggestionHelpTextWithPet = `${suggestionHelpText} Pet equipment is shown in its own Gear Audit table and is excluded from Remake / Buy / Fuse Suggestions.`;
  const primeHelpText = isMagicianBasis
    ? "Both values are gear-based magician spell power estimates using S = Total INT + 5 × buffed Gear Matt + max(0, Total INT − 10,000) from the public card's base stats + displayed equipment stats and equipment Matt with active attack buffs multiplying gear Matt; other mage Matt buffs, passives, set bonuses, and unlisted sources are not included. Overall Prime % = estimated current spell power divided by estimated full-prime spell power using the same values, with recognized gear stats replaced by their selected unfused/fused prime. Pet equipment and gear with unknown prime are left at current stats."
    : "Both range values are gear-based estimates from the public card's base stats + displayed equipment stats, gear Watt/Matt, active Watt/job buffs, and equipped weapon multiplier only; other passives, set bonuses, and unlisted sources are not included. Overall Prime % = estimated current max range divided by estimated full-prime max range using the same values, with recognized gear stats replaced by their selected unfused/fused prime and gear attack/panel Watt recomputed. Pet equipment and gear with unknown prime are left at current stats.";
  const unavailableReasonMessage =
    getLookupRangeBasisUnavailableMessage(rangeBasisUnavailableReason);
  const recognizedCount = report.items.filter((item) => item.recognized).length;
  const unknownCount = report.items.filter((item) => item.primeUnknown).length;
  const overallPrime = useMemo(
    () =>
      calculateCharacterGearPrime(
        report.items,
        report.statColumns,
        fusedSelections,
        rangeBasis,
      ),
    [report.items, report.statColumns, fusedSelections, rangeBasis],
  );

  const [suggestionSort, setSuggestionSort] = useState<'gain' | 'percentile'>(
    'gain',
  );
  const suggestionGainSortLabel = usesRangeGain
    ? isMagicianBasis
      ? 'Spell power gain'
      : 'Max range gain'
    : 'Raw gap';

  type GearSuggestionEntry =
    | {
        kind: 'replace';
        item: AuditedGearItem;
        key: string;
        fused: boolean;
        gap: number;
        percentile: number | null;
      }
    | {
        kind: 'fusion';
        item: AuditedGearItem;
        key: string;
        gap: number;
        percentile: number | null;
        fusion: GearFusionSuggestion;
      };
  const suggestionEntries = report.items
    .flatMap((item): GearSuggestionEntry[] => {
      const key = gearItemKey(item);
      const fused = resolveFusedSelection(item, key, fusedSelections);
      const percentile = fused
        ? item.percentileFused
        : item.percentileUnfused;
      const entries: GearSuggestionEntry[] = [];
      const gap = selectedUpgradeGap(item, fused, usesRangeGain);
      if (gap !== null && gap > 0) {
        entries.push({ kind: 'replace', item, key, fused, gap, percentile });
      }
      if (!fused && item.fusion) {
        const fusionGap = usesRangeGain
          ? item.fusion.rangeGain
          : item.fusion.rawGain;
        if (fusionGap !== null && fusionGap > 0) {
          entries.push({
            kind: 'fusion',
            item,
            key,
            gap: fusionGap,
            percentile,
            fusion: item.fusion,
          });
        }
      }
      return entries;
    });
  const suggestions = [...suggestionEntries].sort((a, b) => {
    if (suggestionSort === 'percentile') {
      if (a.percentile === null && b.percentile === null) return b.gap - a.gap;
      if (a.percentile === null) return 1;
      if (b.percentile === null) return -1;
      if (a.percentile !== b.percentile) return a.percentile - b.percentile;
    }
    return b.gap - a.gap;
  });
  const topSuggestions = suggestions.slice(0, 5);

  const evidenceNames = report.stage.evidence.map((item) => item.name);
  const isCraInProgress = report.stage.kind === 'cra-in-progress';
  const recommendedBossNames = report.recommendedBosses.map((boss) => boss.name);
  const nextBossDrops = report.nextBoss
    ? report.nextBoss.keyItemIds
        .map(getGearItemName)
        .filter((name) => !name.startsWith('Item '))
        .slice(0, 5)
    : [];
  const recommendedBossClears = report.recommendedBosses
    .map((boss) => boss.clear)
    .filter((clear): clear is ProgressionBossClear => Boolean(clear));

  return (
    <>
      {rangeBasis?.kind === 'magician' && (
        <MagicianFormulaCard basis={rangeBasis} />
      )}
      <div className="gear-progression-top-grid">
      <section className="card gear-progression-overview-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Progression Review</h2>
            <HelpHint text="Stage detection looks at equipped gear IDs against boss drops, gear sets, and non-boss recommended timings from the progression docs. It is a gear-based recommendation, not a record of which bosses have actually been cleared. CRA is one grouped stage: all six CRA pieces (hat, top, bottom, weapon, saddle, spirit) are required before Lotus is recommended. Prime values combine base roll, max Maker crafting (advanced gems + Production Stimulator for Maker-crafted gear), max leveling, max absorption, max scrolling, superior gems, and the fused donor bonus where applicable; current stats come from the public character card and are item-only." />
          </div>
          <div className="result-header-actions gear-timeline-header-actions">
            <button
              type="button"
              className="secondary-button gear-timeline-toggle"
              aria-expanded={showTimeline}
              aria-controls="gear-progression-timeline"
              onClick={() => onShowTimelineChange(!showTimeline)}
            >
              {showTimeline ? 'Hide full path' : 'View full path'}
            </button>
          </div>
        </div>

        <div className="result-grid gear-progression-summary">
          <div className="stat-box accent">
            <span>Detected stage</span>
            <strong>
              {report.stage.kind !== 'standard'
                ? report.stage.name
                : report.stage.order === 0
                  ? 'Blackgate gear'
                  : report.stage.name}
            </strong>
            <small className="stat-sub">
              {evidenceNames.length > 0
                ? `Evidence: ${evidenceNames.slice(0, 3).join(', ')}${evidenceNames.length > 3 ? '…' : ''}`
                : 'No progression gear recognized yet'}
            </small>
          </div>
          <div className="stat-box">
            <span>Next boss recommendation</span>
            <strong>
              {recommendedBossNames.length > 0
                ? recommendedBossNames.join(' / ')
                : '—'}
            </strong>
            <small className="stat-sub">
              {isCraInProgress
                ? `Missing CRA pieces: ${(report.stage.craMissing ?? []).join(', ')}`
                : report.nextBoss
                  ? nextBossDrops.length > 0
                    ? `Key drops: ${nextBossDrops.join(', ')}`
                    : 'Next progression boss'
                  : 'No further boss in the progression list'}
            </small>
            {recommendedBossClears.length > 0 && (
              <small className="stat-sub gear-next-boss-cleared">
                Already cleared on this character:{' '}
                {recommendedBossClears
                  .map((clear) =>
                    clear.derived
                      ? clear.bossName
                      : `${clear.bossName} ×${formatNumber(clear.clears, 0)}`,
                  )
                  .join(' · ')}
              </small>
            )}
          </div>
          <div className="stat-box">
            <span>Gear pieces checked</span>
            <strong>{report.items.length}</strong>
            <small className="stat-sub">
              {recognizedCount} recognized · {unknownCount} prime unknown
            </small>
          </div>
        </div>
      </section>

      <section className="card gear-suggestion-card">
          <div className="card-header">
            <div className="card-title">
            <h2>Remake / Buy / Fuse Suggestions</h2>
            <HelpHint text={suggestionHelpTextWithPet} />
            </div>
            <div
              className="gear-suggestion-sort"
              role="group"
              aria-label="Sort gear suggestions by"
            >
              <button
                type="button"
                className={suggestionSort === 'gain' ? 'active' : ''}
                aria-pressed={suggestionSort === 'gain'}
                onClick={() => setSuggestionSort('gain')}
              >
                {suggestionGainSortLabel}
              </button>
              <button
                type="button"
                className={suggestionSort === 'percentile' ? 'active' : ''}
                aria-pressed={suggestionSort === 'percentile'}
                onClick={() => setSuggestionSort('percentile')}
              >
                Gear % of prime
              </button>
            </div>
          </div>
        {topSuggestions.length === 0 ? (
          <p className="sim-placeholder">
            No net-positive gear upgrades found. Unknown prime values are
            excluded from ranking.
          </p>
        ) : (
          <ol className="gear-suggestion-list">
            {topSuggestions.map((entry) =>
              entry.kind === 'fusion' ? (
                <li key={`fusion-${entry.key}`}>
                  <div>
                    <strong>Fuse</strong> — {entry.item.slotLabel}: {entry.item.name}
                  </div>
                  {suggestionSort === 'percentile' &&
                  entry.percentile !== null ? (
                    <>
                      <span className="gear-suggestion-gap">
                        {formatPercent(entry.percentile, 1)} of prime
                      </span>
                      <span className="gear-suggestion-secondary">
                        +{formatNumber(entry.gap, 0)} {gainLabel}
                      </span>
                    </>
                  ) : (
                    <span className="gear-suggestion-gap">
                      +{formatNumber(entry.gap, 0)} {gainLabel}
                    </span>
                  )}
                  <span className="gear-suggestion-detail">
                    Adds{' '}
                    {entry.fusion.bonuses
                      .map(
                        (bonus) =>
                          `+${formatNumber(bonus.value, 0)} ${bonus.label}`,
                      )
                      .join(' / ')}{' '}
                    from {entry.fusion.donor.name}
                  </span>
                </li>
              ) : (
                <li key={entry.key}>
                  <div>
                    <strong>{entry.item.slotLabel}</strong> — {entry.item.name}
                  </div>
                  {suggestionSort === 'percentile' &&
                  entry.percentile !== null ? (
                    <>
                      <span className="gear-suggestion-gap">
                        {formatPercent(entry.percentile, 1)} of prime
                      </span>
                      <span className="gear-suggestion-secondary">
                        +{formatNumber(entry.gap, 0)} {gainLabel}
                        {entry.item.fusible
                          ? ` · ${entry.fused ? 'fused' : 'unfused'}`
                          : ''}
                      </span>
                    </>
                  ) : (
                    <span className="gear-suggestion-gap">
                      +{formatNumber(entry.gap, 0)}{' '}
                      {gainLabel}
                      {entry.item.fusible
                        ? ` · ${entry.fused ? 'fused' : 'unfused'}`
                        : ''}
                    </span>
                  )}
                </li>
              ),
            )}
          </ol>
        )}
      </section>
      </div>

      <section
        className="card gear-timeline-card"
        id="gear-progression-timeline"
        hidden={!showTimeline}
        aria-labelledby="gear-timeline-title"
      >
        <div className="card-header">
          <div className="card-title">
            <h2 id="gear-timeline-title">Full Progression Path</h2>
            <HelpHint text="Shows the boss equipment progression from Blackgate gear through Damien. Pink Bean is skipped because it drops no boss equipment. Chaos Root Abyss is one grouped stage requiring all six CRA pieces. Absolab capes, shoes, and gloves count toward Lotus; hats, overalls, weapons, and shoulders count toward Damien. Non-boss progression items recommended for each stage are listed under that stage, with equipped/missing checks against the entered IGN's gear. Statuses reflect equipped boss gear only. Cleared badges are supporting confirmation from public boss history, not a progression gate; Gollux clears are not shown in the character info page on the KuroMS website, so Gollux clears are confirmed by Magnus clears instead." />
          </div>
          <span className="badge">Gear-based</span>
        </div>
        <div
          className="gear-timeline-scroll"
          tabIndex={0}
          aria-label="Full gear progression timeline"
        >
          <ol className="gear-timeline">
            {report.timeline.map((node) => (
              <li
                key={node.id}
                className={`gear-timeline-node is-${node.status} kind-${node.kind}${
                  node.upcoming ? ' is-upcoming' : ''
                }`}
                title={
                  node.keyDrops && node.keyDrops.length > 0
                    ? `Key drops: ${node.keyDrops.join(', ')}`
                    : undefined
                }
              >
                <div className="gear-timeline-track" aria-hidden="true">
                  <span className="gear-timeline-line gear-timeline-line-before" />
                  <span className="gear-timeline-marker">
                    {timelineMarker(node)}
                  </span>
                  <span className="gear-timeline-line gear-timeline-line-after" />
                </div>
                <div className="gear-timeline-content">
                  <span className="gear-timeline-state">
                    {timelineStatusLabel(node)}
                  </span>
                  <strong className="gear-timeline-name">{node.name}</strong>
                  {node.upcoming && (
                    <span className="gear-mini-badge gear-upcoming-badge">
                      Upcoming
                    </span>
                  )}
                  {node.bossClears && node.bossClears.length > 0 && (
                    <div className="gear-timeline-clears">
                      {node.bossClears.map((clear) => (
                        <span
                          key={clear.bossId}
                          className="gear-mini-badge gear-cleared-badge"
                          title={
                            clear.derived
                              ? 'Implied by Magnus clear'
                              : bossClearTitle(clear)
                          }
                        >
                          {clear.derived
                            ? 'Cleared (note)'
                            : node.kind === 'group'
                              ? `✓ ${clear.bossName} ×${formatNumber(clear.clears, 0)}`
                              : `Cleared ×${formatNumber(clear.clears, 0)}`}
                        </span>
                      ))}
                    </div>
                  )}
                  {node.kind === 'group' && node.bosses && (
                    <span className="gear-timeline-sub">
                      {node.bosses.join(' · ')}
                    </span>
                  )}
                  {node.kind === 'group' &&
                    (node.pieces ? (
                      <ul
                        className="gear-timeline-pieces"
                        aria-label={`${node.name} required pieces`}
                      >
                        {node.pieces.map((piece) => (
                          <li
                            key={piece.label}
                            className={
                              piece.equipped ? 'is-equipped' : 'is-missing'
                            }
                          >
                            <span aria-hidden="true">
                              {piece.equipped ? '✓' : '○'}
                            </span>{' '}
                            {piece.label}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="gear-timeline-sub">
                        All six CRA pieces required
                      </span>
                    ))}
                  {node.nonBossItems && node.nonBossItems.length > 0 && (
                    <div className="gear-timeline-nonboss">
                      <span className="gear-timeline-nonboss-label">
                        Non-boss gear
                      </span>
                      <ul
                        className="gear-timeline-pieces gear-timeline-nonboss-list"
                        aria-label={`${node.name} non-boss progression items`}
                      >
                        {node.nonBossItems.map((item) => (
                          <li
                            key={item.itemId}
                            className={
                              item.equipped ? 'is-equipped' : 'is-missing'
                            }
                            title={`${item.name}: ${item.equipped ? 'equipped' : 'not equipped'} · ${item.obtainedBy}`}
                          >
                            <span aria-hidden="true">
                              {item.equipped ? '✓' : '○'}
                            </span>{' '}
                            {item.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {node.nextBosses && node.nextBosses.length > 0 && (
                    <span className="gear-timeline-sub gear-timeline-next-bosses">
                      Next CRA bosses: {node.nextBosses.join(' / ')}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <p className="gear-timeline-history-note">
          Note: Gollux clears are not shown in the character info page on the KuroMS website, so Gollux clears are confirmed by Magnus clears instead.
        </p>
      </section>

      <section className="card gear-prime-panel" aria-labelledby="gear-prime-title">
        <div className="card-header">
          <div className="card-title">
            <h2 id="gear-prime-title">Overall Prime %</h2>
            <HelpHint text={primeHelpText} />
          </div>
        </div>
        {overallPrime ? (
          <div className="gear-prime-panel-body">
            <div className="gear-prime-panel-score">
              <strong>{formatPercent(overallPrime.percent, 1)}</strong>
              <span>
                current / full-prime estimated{' '}
                {isMagicianBasis ? 'spell power' : 'range'}
              </span>
            </div>
            <div className="gear-prime-panel-ranges">
              <div className="stat-box">
                <span>
                  {`Estimated current ${isMagicianBasis ? 'spell power' : 'max range'} (gear only)`}
                </span>
                <strong>{formatShortNumber(overallPrime.currentMaxRange)}</strong>
              </div>
              <div className="stat-box">
                <span>
                  {`Estimated full-prime ${isMagicianBasis ? 'spell power' : 'max range'} (gear only)`}
                </span>
                <strong>{formatShortNumber(overallPrime.primeMaxRange)}</strong>
              </div>
              {overallPrime.unknownItemCount > 0 && (
                <div className="stat-box">
                  <span>Prime unknown</span>
                  <strong>{overallPrime.unknownItemCount}</strong>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="sim-placeholder">
            {rangeBasis
              ? 'No recognized gear prime values to compare.'
              : unavailableReasonMessage ?? 'Gain basis unavailable.'}
          </p>
        )}
      </section>

      <GearAuditTable
        items={report.items}
        petItems={report.petItems}
        statColumns={report.statColumns}
        fusedSelections={fusedSelections}
        onToggleFused={onToggleFused}
        mode={mode}
        rangeBasis={rangeBasis}
        usesRangeGain={usesRangeGain}
        unavailableReasonMessage={unavailableReasonMessage}
        rangeBuffs={rangeBuffs}
        onRangeBuffChange={onRangeBuffChange}
        mapleWarriorLevel={mapleWarriorLevel}
        onMapleWarriorLevelChange={onMapleWarriorLevelChange}
        card={card}
        rangeBasisUnavailableReason={rangeBasisUnavailableReason}
      />
    </>
  );
}
