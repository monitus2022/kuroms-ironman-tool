import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CharacterInfoCard } from '../domain/characterInfo';
import {
  buildGearProgressionReport,
  getGearItemName,
  type AuditedGearItem,
  type GearAuditStat,
  type GearRangeWeights,
  type GearStatColumn,
  type ProgressionTimelineNode,
} from '../domain/gearProgression';
import {
  getLookupRangeBasisUnavailableMessage,
  getMapleWarriorBoostPercent,
  MAPLE_WARRIOR_LEVELS,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
import {
  gearItemKey,
  resolveFusedSelection,
  selectedUpgradeGap,
} from '../domain/gearComparison';
import { formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';
import { PrimeBreakdownButton } from './PrimeBreakdownButton';
import { useStickyTableHeader } from './useStickyTableHeader';


function formatGap(value: number | null): string {
  if (value === null) return '—';
  if (value > 0) return `+${formatNumber(value, 0)}`;
  return formatNumber(value, 0);
}

function gapClassName(value: number | null): string {
  if (value === null) return '';
  if (value > 0) return 'gear-gap-positive';
  if (value === 0) return 'gear-gap-zero';
  return 'gear-gap-negative';
}

function baseRollTitle(stat: GearAuditStat): string {
  if (stat.baseMin === null || stat.baseMax === null) {
    return `${stat.label}: base roll unknown`;
  }
  const base =
    stat.baseMin === stat.baseMax
      ? formatNumber(stat.baseMin, 0)
      : `${formatNumber(stat.baseMin, 0)}–${formatNumber(stat.baseMax, 0)}`;
  return `${stat.label}: current ${formatNumber(stat.current, 0)}, base roll ${base}`;
}

function GearStatCell({
  itemName,
  stat,
  selectedFused,
}: {
  itemName: string;
  stat: GearAuditStat | undefined;
  selectedFused: boolean;
}) {
  if (!stat) return <td className="num gear-stat-cell">—</td>;
  const gap = selectedFused ? stat.gapFused : stat.gapUnfused;
  return (
    <td
      className="num gear-stat-cell"
      title={baseRollTitle(stat)}
    >
      <span className="gear-stat-current">{formatNumber(stat.current, 0)}</span>
      <span className="gear-stat-arrow">→</span>
      <PrimeBreakdownButton
        itemName={itemName}
        stat={stat}
        selectedFused={selectedFused}
      />
      {gap !== null && (
        <span className={`gear-stat-gap ${gapClassName(gap)}`}>
          ({formatGap(gap)})
        </span>
      )}
    </td>
  );
}

type GearSortKey =
  | 'slot'
  | 'item'
  | 'fused'
  | 'rawGap'
  | 'percentile'
  | `stat:${GearStatColumn['key']}`;

interface GearSortState {
  key: GearSortKey;
  direction: 'asc' | 'desc';
}

interface GearAuditRow {
  item: AuditedGearItem;
  key: string;
  selectedFused: boolean;
  upgradeGap: number | null;
  percentile: number | null;
}

function defaultSortDirection(key: GearSortKey): 'asc' | 'desc' {
  return key === 'slot' || key === 'item' ? 'asc' : 'desc';
}

function rowStatGap(row: GearAuditRow, statKey: GearStatColumn['key']): number | null {
  const stat = row.item.stats.find((entry) => entry.key === statKey);
  if (!stat) return null;
  return row.selectedFused ? stat.gapFused : stat.gapUnfused;
}

function compareAuditRows(
  a: GearAuditRow,
  b: GearAuditRow,
  sort: GearSortState,
): number {
  const direction = sort.direction === 'asc' ? 1 : -1;
  if (sort.key === 'slot') {
    return (
      a.item.slotLabel.localeCompare(b.item.slotLabel, undefined, {
        numeric: true,
      }) * direction
    );
  }
  if (sort.key === 'item') {
    return a.item.name.localeCompare(b.item.name) * direction;
  }

  let aValue: number | null;
  let bValue: number | null;
  if (sort.key === 'fused') {
    aValue = a.selectedFused ? 1 : 0;
    bValue = b.selectedFused ? 1 : 0;
  } else if (sort.key === 'rawGap') {
    aValue = a.upgradeGap;
    bValue = b.upgradeGap;
  } else if (sort.key === 'percentile') {
    aValue = a.percentile;
    bValue = b.percentile;
  } else {
    const statKey = sort.key.slice('stat:'.length) as GearStatColumn['key'];
    aValue = rowStatGap(a, statKey);
    bValue = rowStatGap(b, statKey);
  }
  if (aValue === null && bValue === null) return 0;
  if (aValue === null) return 1;
  if (bValue === null) return -1;
  return (aValue - bValue) * direction;
}

function SortIndicator({
  active,
  direction,
}: {
  active: boolean;
  direction: 'asc' | 'desc';
}) {
  return (
    <span
      className={`gear-sort-indicator${active ? ' active' : ''}`}
      aria-hidden="true"
    >
      {active ? (direction === 'asc' ? '▲' : '▼') : '↕'}
    </span>
  );
}

function GearSortHeader({
  sortKey,
  sort,
  onSort,
  label,
  legend,
  className,
  interactive = true,
}: {
  sortKey: GearSortKey;
  sort: GearSortState | null;
  onSort: (key: GearSortKey) => void;
  label: string;
  legend?: string;
  className?: string;
  interactive?: boolean;
}) {
  const active = sort?.key === sortKey;
  const content = (
    <>
      <span className="gear-sort-label">
        {label}
        <SortIndicator
          active={active}
          direction={sort?.direction ?? 'asc'}
        />
      </span>
      {legend && <span className="gear-stat-legend">{legend}</span>}
    </>
  );
  return (
    <th
      className={className}
      scope="col"
      aria-sort={
        active
          ? sort.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
    >
      {interactive ? (
        <button
          type="button"
          className={`gear-sort-button${active ? ' active' : ''}`}
          onClick={() => onSort(sortKey)}
          title={`Sort by ${label}`}
        >
          {content}
        </button>
      ) : (
        <div className={`gear-sort-button${active ? ' active' : ''}`}>
          {content}
        </div>
      )}
    </th>
  );
}

function GearAuditHeaderRow({
  statColumns,
  sort,
  onSort,
  usesRangeGain,
  interactive = true,
}: {
  statColumns: GearStatColumn[];
  sort: GearSortState | null;
  onSort: (key: GearSortKey) => void;
  usesRangeGain: boolean;
  interactive?: boolean;
}) {
  return (
    <tr>
      <GearSortHeader
        sortKey="slot"
        sort={sort}
        onSort={onSort}
        label="Slot"
        className="gear-slot-header-cell"
        interactive={interactive}
      />
      <GearSortHeader
        sortKey="item"
        sort={sort}
        onSort={onSort}
        label="Item"
        className="gear-item-header-cell"
        interactive={interactive}
      />
      <GearSortHeader
        sortKey="fused"
        sort={sort}
        onSort={onSort}
        label="Fused"
        interactive={interactive}
      />
      {statColumns.map((stat) => (
        <GearSortHeader
          key={stat.key}
          sortKey={`stat:${stat.key}`}
          sort={sort}
          onSort={onSort}
          label={stat.label}
          legend="cur → prime (gap)"
          className="num"
          interactive={interactive}
        />
      ))}
      <GearSortHeader
        sortKey="rawGap"
        sort={sort}
        onSort={onSort}
        label={usesRangeGain ? 'Range gain' : 'Raw gap'}
        legend={usesRangeGain ? 'net max range' : 'net raw stats'}
        className="num"
        interactive={interactive}
      />
      <GearSortHeader
        sortKey="percentile"
        sort={sort}
        onSort={onSort}
        label="Gear %"
        legend="min 0 · prime 100"
        className="num"
        interactive={interactive}
      />
    </tr>
  );
}

function GearAuditTable({
  items,
  statColumns,
  fusedSelections,
  onToggleFused,
  usesRangeGain,
  unavailableReasonMessage,
  rangeBuffs,
  onRangeBuffChange,
  mapleWarriorLevel,
  onMapleWarriorLevelChange,
}: {
  items: AuditedGearItem[];
  statColumns: GearStatColumn[];
  fusedSelections: Record<string, boolean>;
  onToggleFused: (key: string, fused: boolean) => void;
  usesRangeGain: boolean;
  unavailableReasonMessage: string | null;
  rangeBuffs: Record<RangeBuffKey, boolean>;
  onRangeBuffChange: (buff: RangeBuffKey, checked: boolean) => void;
  mapleWarriorLevel: number;
  onMapleWarriorLevelChange: (level: number) => void;
}) {
  const rangeBuffOptions: Array<{ key: RangeBuffKey; label: string }> = [
    { key: 'hasEchoOfHero', label: 'Echo of Hero' },
    { key: 'hasCallOfTheWild', label: 'Call of the Wild' },
    { key: 'hasEmpressPrayer', label: "Empress's Prayer" },
  ];
  const [sort, setSort] = useState<GearSortState | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const handleSort = (key: GearSortKey) => {
    setSort((previous) => {
      if (!previous || previous.key !== key) {
        return { key, direction: defaultSortDirection(key) };
      }
      return {
        key,
        direction: previous.direction === 'asc' ? 'desc' : 'asc',
      };
    });
  };

  const handleSortSelect = (value: string) => {
    if (!value) {
      setSort(null);
      return;
    }
    const key = value as GearSortKey;
    setSort({ key, direction: defaultSortDirection(key) });
  };

  const toggleSortDirection = () => {
    setSort((previous) =>
      previous
        ? {
            ...previous,
            direction: previous.direction === 'asc' ? 'desc' : 'asc',
          }
        : previous,
    );
  };

  const rows: GearAuditRow[] = items.map((item) => {
    const key = gearItemKey(item);
    const selectedFused = resolveFusedSelection(item, key, fusedSelections);
    return {
      item,
      key,
      selectedFused,
      upgradeGap: selectedUpgradeGap(item, selectedFused, usesRangeGain),
      percentile: selectedFused
        ? item.percentileFused
        : item.percentileUnfused,
    };
  });
  const sortedRows = sort
    ? [...rows].sort((a, b) => compareAuditRows(a, b, sort))
    : rows;
  const stickySignature = [
    statColumns.map((column) => column.key).join(','),
    usesRangeGain ? 'range' : 'raw',
    sort?.key ?? '',
    sort?.direction ?? '',
    sortedRows.length,
    sortedRows
      .map(
        (row) =>
          `${row.key}:${row.selectedFused ? 1 : 0}:${row.upgradeGap ?? 'x'}:${row.percentile ?? 'x'}`,
      )
      .join('|'),
  ].join(';');
  const stickyOverlay = useStickyTableHeader(
    wrapRef,
    '.gear-audit-table',
    stickySignature,
  );
  const stickyScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stickyScrollRef.current && stickyOverlay) {
      stickyScrollRef.current.scrollLeft = stickyOverlay.scrollLeft;
    }
  }, [stickyOverlay]);

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title">
          <h2>Gear Audit</h2>
          <HelpHint text={`Each row is one equipped gear item, showing only the character's primary stat, secondary stat, and Watt/Matt. Each stat cell shows current → prime (gap); hover a stat cell to see its base roll range, or click a prime value to open its component-by-component breakdown. ${usesRangeGain ? "Range gain is the net estimated maximum range change from replacing the current item with the selected prime, including stat losses where current exceeds prime. Positive values are upgrades, negative values mean replacing would lose range, and only positive net upgrades appear in the remake/buy suggestions. It uses the looked-up character's boosted base stats + equipment stats sum, gear attack with active lookup Watt buffs, and equipped weapon multiplier (no mastery assumption)." : "Range gain could not be estimated for this character; currently the Raw gap column shows the net unweighted stat change from replacing current stats with prime, and only positive net changes drive the suggestions."} Gear % normalizes the weighted current stats between the absolute base-roll minimum (0%) and the selected prime (100%), clamped to 0-100%; 100% means current weighted stats meet or exceed prime, so check net Range gain before replacing. Use the Sort by control above the table or click any column header to sort; click the same header again or use the direction button to reverse. Prime combines base roll max, leveling max, absorption max, scrolling max, superior gems, and the fused donor bonus when Fused is checked. Fused is auto-checked for fusible items when the current item's Watt/Matt is higher than its unfused prime attack (other stats are ignored); manual toggles override that default. Current stats come from the public character card and are item-only.`} />
        </div>
        <span className="badge">{items.length} gear pieces</span>
      </div>
      {!usesRangeGain && (
        <p className="gear-range-fallback-note" role="note">
          {unavailableReasonMessage ??
            'Range gain is unavailable for this character; showing raw stat gaps.'}{' '}
          Range gain settings are disabled while raw gaps are shown.
        </p>
      )}
      <div
        className={`gear-range-buff-toolbar${
          usesRangeGain ? '' : ' is-inactive'
        }`}
        role="group"
        aria-label="Character Lookup Range gain Watt buffs"
        aria-disabled={usesRangeGain ? undefined : true}
      >
        <span className="gear-range-buff-title">
          Range gain settings
          <HelpHint text="Range gain uses the looked-up character's base stats boosted by Maple Warrior / Monkey Warrior, plus the equipment stats sum, gear Watt/Matt sum with active lookup Watt buffs, and equipped weapon multiplier using maximum range (no mastery assumption). Other passives and set bonuses are not invented. Buff toggles are independent from My Character; Ironman @buffme provides Call of the Wild and Empress's Prayer by default." />
        </span>
        <div className="gear-range-buff-controls">
          <label className="gear-maple-warrior-field">
            <span>Maple / Monkey Warrior</span>
            <select
              value={mapleWarriorLevel}
              aria-label="Maple Warrior or Monkey Warrior level"
              disabled={!usesRangeGain}
              onChange={(event) =>
                onMapleWarriorLevelChange(Number(event.target.value))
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
                  checked={rangeBuffs[option.key]}
                  disabled={!usesRangeGain}
                  onChange={(event) =>
                    onRangeBuffChange(option.key, event.target.checked)
                  }
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="gear-audit-sort-row">
        <label className="gear-audit-sort-field">
          <span>Sort by</span>
          <select
            value={sort?.key ?? ''}
            aria-label="Sort Gear Audit by column"
            onChange={(event) => handleSortSelect(event.target.value)}
          >
            <option value="">Default gear order</option>
            <option value="slot">Slot</option>
            <option value="item">Item</option>
            <option value="fused">Fused</option>
            {statColumns.map((column) => (
              <option key={column.key} value={`stat:${column.key}`}>
                {column.label}
              </option>
            ))}
            <option value="rawGap">
              {usesRangeGain ? 'Range gain' : 'Raw gap'}
            </option>
            <option value="percentile">Gear %</option>
          </select>
        </label>
        <button
          type="button"
          className="secondary-button gear-sort-direction"
          disabled={!sort}
          aria-label={
            sort
              ? `Sort direction: ${
                  sort.direction === 'asc' ? 'ascending' : 'descending'
                }`
              : 'Sort direction unavailable until a column is selected'
          }
          onClick={toggleSortDirection}
        >
          {sort?.direction === 'asc'
            ? 'Ascending ↑'
            : sort?.direction === 'desc'
              ? 'Descending ↓'
              : 'Direction'}
        </button>
        <span className="gear-sort-hint">or click any column header</span>
      </div>
      <div ref={wrapRef} className="table-wrap gear-audit-table-wrap">
        <table className="gear-audit-table">
          <thead>
            <GearAuditHeaderRow
              statColumns={statColumns}
              sort={sort}
              onSort={handleSort}
              usesRangeGain={usesRangeGain}
            />
          </thead>
          <tbody>
            {sortedRows.map(({ item, key, selectedFused, upgradeGap, percentile }) => (
              <tr key={key} className={item.primeUnknown ? 'gear-row-unknown' : undefined}>
                <th className="gear-slot-cell" scope="row">
                  {item.slotLabel}
                </th>
                <th className="gear-item-cell" scope="row">
                  <span>{item.name}</span>
                  {item.isSuperior && (
                    <span className="gear-mini-badge">Superior</span>
                  )}
                  {item.primeUnknown && (
                    <span className="gear-mini-badge gear-unknown-badge">
                      Prime unknown
                    </span>
                  )}
                </th>
                <td className="gear-fused-cell">
                  {item.fusible ? (
                    <label
                      className="gear-fused-toggle"
                      title="Toggle if this gear piece is fused from the previous set"
                    >
                      <input
                        type="checkbox"
                        checked={selectedFused}
                        onChange={() => onToggleFused(key, !selectedFused)}
                        aria-label={`${item.name} fused`}
                      />
                      <span>Fused</span>
                    </label>
                  ) : (
                    '—'
                  )}
                </td>
                {!item.recognized ? (
                  <td className="gear-stat-cell gear-unknown-cell" colSpan={statColumns.length}>
                    Not in curated gear data — prime comparison unavailable
                  </td>
                ) : (
                  statColumns.map((stat) => (
                    <GearStatCell
                      key={stat.key}
                      itemName={item.name}
                      stat={item.stats.find((entry) => entry.key === stat.key)}
                      selectedFused={selectedFused}
                    />
                  ))
                )}
                <td className={`num gear-raw-gap-cell ${gapClassName(upgradeGap)}`}>
                  {upgradeGap === null ? '—' : formatGap(upgradeGap)}
                </td>
                <td
                  className="num gear-percentile-cell"
                  title="Current weighted stats normalized between the absolute base-roll minimum (0%) and the selected unfused or fused prime (100%), clamped to 0-100%. 100% means current weighted stats meet or exceed the prime target; check net Range gain for the replacement impact."
                >
                  {percentile === null ? '—' : formatPercent(percentile, 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {stickyOverlay &&
        createPortal(
          <div
            className="character-info-sticky-header gear-audit-sticky-header"
            style={{
              left: `${stickyOverlay.left}px`,
              width: `${stickyOverlay.width}px`,
            }}
          >
            <div
              ref={stickyScrollRef}
              className="character-info-sticky-header-scroll"
            >
              <table
                className="gear-audit-table gear-audit-sticky-table"
                style={{ width: `${stickyOverlay.tableWidth}px` }}
              >
                <colgroup>
                  {stickyOverlay.columnWidths.map((width, index) => (
                    <col key={index} style={{ width: `${width}px` }} />
                  ))}
                </colgroup>
                <thead>
                  <GearAuditHeaderRow
                    statColumns={statColumns}
                    sort={sort}
                    onSort={handleSort}
                    usesRangeGain={usesRangeGain}
                  />
                </thead>
              </table>
            </div>
          </div>,
          document.body,
        )}
      <p className="sim-meta">
        Fused prime adds the best matching donor from the previous set (same job;
        weapon class required). Fused is auto-selected when the current item's
        Watt/Matt is higher than the unfused prime attack (other stats are
        ignored), and manual toggles override that default. Toggling Fused updates
        the stat gaps, the{' '}
        {usesRangeGain ? 'Range gain' : 'Raw gap'} column, the sort order, and the
        suggestions above.
        {usesRangeGain
          ? ' Range gain is the net estimated max-range change from replacing the current item with the selected prime, including negative stat gaps; negative rows are not suggested. It uses the looked-up character base stats, Maple Warrior / Monkey Warrior boost, equipment stats sum, gear attack with lookup Watt buffs, and equipped weapon multiplier (no mastery assumption).'
          : ' Raw gap is the net unweighted stat change from replacing current stats with the selected prime; negative rows are not suggested. Range gain is unavailable for this character because its range basis could not be estimated.'}
      </p>
    </section>
  );
}

type RangeBuffKey =
  | 'hasEchoOfHero'
  | 'hasCallOfTheWild'
  | 'hasEmpressPrayer';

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

interface GearProgressionPanelProps {
  card: CharacterInfoCard;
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
  const unavailableReasonMessage =
    getLookupRangeBasisUnavailableMessage(rangeBasisUnavailableReason);
  const recognizedCount = report.items.filter((item) => item.recognized).length;
  const unknownCount = report.items.filter((item) => item.primeUnknown).length;

  const suggestions = [...report.items]
    .map((item) => {
      const key = gearItemKey(item);
      const fused = resolveFusedSelection(item, key, fusedSelections);
      const gap = selectedUpgradeGap(item, fused, usesRangeGain);
      return { item, key, fused, gap };
    })
    .filter(
      (entry): entry is { item: AuditedGearItem; key: string; fused: boolean; gap: number } =>
        entry.gap !== null && entry.gap > 0,
    )
    .sort((a, b) => b.gap - a.gap);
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

  return (
    <>
      <div className="gear-progression-top-grid">
      <section className="card gear-progression-overview-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Progression Review</h2>
            <HelpHint text="Stage detection looks at equipped gear IDs against boss drops, gear sets, and non-boss recommended timings from the progression docs. It is a gear-based recommendation, not a record of which bosses have actually been cleared. CRA is one grouped stage: all six CRA pieces (hat, top, bottom, weapon, saddle, spirit) are required before Lotus is recommended. Prime values combine base roll, max leveling, max absorption, max scrolling, superior gems, and the fused donor bonus where applicable; current stats come from the public character card and are item-only." />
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
          </div>
          <div className="stat-box">
            <span>Gear pieces checked</span>
            <strong>{report.items.length}</strong>
            <small className="stat-sub">
              {recognizedCount} recognized · {unknownCount} prime unknown
            </small>
          </div>
        </div>
        <p className="sim-meta">
          Stage detection uses equipped gear only. Prime is a theoretical maximum
          (not a drop-rate or cost estimate). Suggestions assume remaking gear for
          Ironman or buying a new copy for regular servers.
        </p>
      </section>

      <section className="card gear-suggestion-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Remake / Buy Suggestions</h2>
            <HelpHint text={usesRangeGain ? "Sorted by net estimated maximum range change from replacing each current item with the selected unfused or fused prime (positive = upgrade; negative = loss, not listed). Uses the looked-up character stat/equipment basis, Maple Warrior / Monkey Warrior boost, gear attack with lookup Watt buffs, and equipped weapon multiplier (maximum range, no mastery assumption). Suggestions always assume remaking gear on Ironman or buying a new copy on regular servers; they do not recommend rescrolling." : "Range gain could not be estimated for this character, so suggestions are sorted by net unweighted stat change from replacing each current item with the selected unfused or fused prime (positive = upgrade; negative = loss, not listed). Suggestions always assume remaking gear on Ironman or buying a new copy on regular servers; they do not recommend rescrolling."} />
          </div>
          <span className="badge">
            {suggestions.length} upgrade{suggestions.length === 1 ? '' : 's'}
          </span>
        </div>
        {topSuggestions.length === 0 ? (
          <p className="sim-placeholder">
            No net-positive gear upgrades found. Unknown prime values are
            excluded from ranking.
          </p>
        ) : (
          <ol className="gear-suggestion-list">
            {topSuggestions.map(({ item, key, fused, gap }) => (
              <li key={key}>
                <div>
                  <strong>{item.slotLabel}</strong> — {item.name}
                </div>
                <span className="gear-suggestion-gap">
                  +{formatNumber(gap, 0)}{' '}
                  {usesRangeGain ? 'est. max range gain' : 'net raw stat gain'}
                  {item.fusible ? ` · ${fused ? 'fused' : 'unfused'}` : ''}
                </span>
              </li>
            ))}
          </ol>
        )}
        {suggestions.length > topSuggestions.length && (
          <p className="sim-meta">
            Showing top {topSuggestions.length} of {suggestions.length} net
            upgrade{suggestions.length === 1 ? '' : 's'}. Use the Fused checkboxes in
            the table to update the ranking.
          </p>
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
            <HelpHint text="Shows the boss equipment progression from Blackgate gear through Damien. Pink Bean is skipped because it drops no boss equipment. Chaos Root Abyss is one grouped stage requiring all six CRA pieces. Non-boss progression items recommended for each stage are listed under that stage, with equipped/missing checks against the entered IGN's gear. Upcoming boss ETC crafting combinations for AbsoLab gear are listed below the timeline, along with Lv 250 and Lv 270 milestone items. Statuses reflect equipped boss gear only, not boss clears." />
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
        {report.craftingRecipes.length > 0 && (
          <div className="gear-timeline-crafting">
            <span className="gear-timeline-nonboss-label">
              Upcoming boss crafting
            </span>
            <ul
              className="gear-timeline-crafting-list"
              aria-label="Upcoming boss crafting recipes"
            >
              {report.craftingRecipes.map((recipe) => (
                <li key={recipe.id}>
                  <span className="gear-timeline-crafting-material">
                    {recipe.materials.join(' + ')}
                  </span>
                  <span aria-hidden="true"> → </span>
                  <span className="gear-timeline-crafting-result">
                    {recipe.resultLabel}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {report.nonBossLevelMilestones.length > 0 && (
          <div className="gear-timeline-level-milestones">
            <span className="gear-timeline-nonboss-label">
              Level milestones
            </span>
            <ul
              className="gear-timeline-pieces gear-timeline-nonboss-list"
              aria-label="Level milestone non-boss progression items"
            >
              {report.nonBossLevelMilestones.map((item) => (
                <li
                  key={item.itemId}
                  className={item.equipped ? 'is-equipped' : 'is-missing'}
                  title={`${item.name}: ${item.equipped ? 'equipped' : 'not equipped'} · ${item.obtainedBy}`}
                >
                  <span aria-hidden="true">
                    {item.equipped ? '✓' : '○'}
                  </span>{' '}
                  {item.name} ({item.timingLabel})
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="sim-meta">
          Pink Bean is not part of the gear progression path because it drops no
          boss equipment. Stage statuses use equipped boss gear only, not boss
          clear records. Non-boss item checks use the entered IGN&apos;s
          equipped gear; Lv 250 and Lv 270 milestones have no boss stage and are
          listed separately.
        </p>
      </section>

      <GearAuditTable
        items={report.items}
        statColumns={report.statColumns}
        fusedSelections={fusedSelections}
        onToggleFused={onToggleFused}
        usesRangeGain={usesRangeGain}
        unavailableReasonMessage={unavailableReasonMessage}
        rangeBuffs={rangeBuffs}
        onRangeBuffChange={onRangeBuffChange}
        mapleWarriorLevel={mapleWarriorLevel}
        onMapleWarriorLevelChange={onMapleWarriorLevelChange}
      />
    </>
  );
}
