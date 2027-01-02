import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CharacterInfoCard } from '../domain/characterInfo';
import type {
  AuditedGearItem,
  GearAuditStat,
  GearStatColumn,
} from '../domain/gearProgression';
import { gearItemKey, resolveFusedSelection, selectedUpgradeGap } from '../domain/gearComparison';
import {
  getMapleWarriorBoostPercent,
  IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL,
  MAPLE_WARRIOR_LEVELS,
  type LookupRangeBasisDetails,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
import type { SiteMode } from '../siteMode';
import { formatNumber, formatPercent } from '../format';
import { EquipmentStatsView } from './EquipmentStatsView';
import { GearPrimeStagesTable } from './GearPrimeStagesTable';
import { GearCatalogueItemLink } from './GearCatalogueItemLink';
import { GearScrollBadge } from './GearScrollBadge';
import { HelpHint } from './HelpHint';
import { PrimeBreakdownButton } from './PrimeBreakdownButton';
import { RangeBasisCard } from './RangeBasisCard';
import { useStickyTableHeader } from './useStickyTableHeader';

export type RangeBuffKey =
  | 'hasEchoOfHero'
  | 'hasCallOfTheWild'
  | 'hasEmpressPrayer';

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
  usesSpellPower = false,
  interactive = true,
}: {
  statColumns: GearStatColumn[];
  sort: GearSortState | null;
  onSort: (key: GearSortKey) => void;
  usesRangeGain: boolean;
  usesSpellPower?: boolean;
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
        label={
          usesRangeGain
            ? usesSpellPower
              ? 'Spell power gain'
              : 'Range gain'
            : 'Raw gap'
        }
        legend={
          usesRangeGain
            ? usesSpellPower
              ? 'net spell power'
              : 'net max range'
            : 'net raw stats'
        }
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

function GearAuditItemsTable({
  items,
  statColumns,
  sort,
  onSort,
  usesRangeGain,
  usesSpellPower,
  fusedSelections,
  onToggleFused,
  mode,
}: {
  items: AuditedGearItem[];
  statColumns: GearStatColumn[];
  sort: GearSortState | null;
  onSort: (key: GearSortKey) => void;
  usesRangeGain: boolean;
  usesSpellPower: boolean;
  fusedSelections: Record<string, boolean>;
  onToggleFused: (key: string, fused: boolean) => void;
  mode: SiteMode;
}) {
  const gainHeaderLabel = usesSpellPower ? 'Spell power gain' : 'Range gain';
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
  const wrapRef = useRef<HTMLDivElement>(null);
  const stickyScrollRef = useRef<HTMLDivElement>(null);
  const stickySignature = [
    statColumns.map((column) => column.key).join(','),
    usesRangeGain ? (usesSpellPower ? 'spell-power' : 'range') : 'raw',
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

  useEffect(() => {
    if (stickyScrollRef.current && stickyOverlay) {
      stickyScrollRef.current.scrollLeft = stickyOverlay.scrollLeft;
    }
  }, [stickyOverlay]);

  return (
    <>
      <div ref={wrapRef} className="table-wrap gear-audit-table-wrap">
        <table className="gear-audit-table">
          <thead>
            <GearAuditHeaderRow
              statColumns={statColumns}
              sort={sort}
              onSort={onSort}
              usesRangeGain={usesRangeGain}
              usesSpellPower={usesSpellPower}
            />
          </thead>
          <tbody>
            {sortedRows.map(({ item, key, selectedFused, upgradeGap, percentile }) => {
              const fusion = selectedFused ? null : item.fusion;
              const fusionGap = fusion
                ? usesRangeGain
                  ? fusion.rangeGain
                  : fusion.rawGain
                : null;
              return (
                <Fragment key={key}>
                  <tr className={item.primeUnknown ? 'gear-row-unknown' : undefined}>
                    <th className="gear-slot-cell" scope="row">
                      {item.slotLabel}
                    </th>
                    <th className="gear-item-cell" scope="row">
                      <GearCatalogueItemLink
                        mode={mode}
                        itemId={item.itemId}
                        name={item.name}
                      />
                      <GearScrollBadge item={item} />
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
                      <td
                        className="gear-stat-cell gear-unknown-cell"
                        colSpan={statColumns.length}
                      >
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
                    <td
                      className={`num gear-raw-gap-cell ${gapClassName(upgradeGap)}`}
                    >
                      {upgradeGap === null ? '—' : formatGap(upgradeGap)}
                    </td>
                    <td
                      className="num gear-percentile-cell"
                      title={`Current weighted stats normalized between the absolute base-roll minimum (0%) and the selected unfused or fused prime (100%), clamped to 0-100%. 100% means current weighted stats meet or exceed the prime target; check net ${gainHeaderLabel} for the replacement impact.`}
                    >
                      {percentile === null ? '—' : formatPercent(percentile, 1)}
                    </td>
                  </tr>
                  {fusion && fusionGap !== null && fusionGap > 0 && (
                    <tr className="gear-audit-fuse-row">
                      <td className="gear-slot-cell gear-fuse-slot" aria-hidden="true" />
                      <td
                        className="gear-fuse-cell"
                        colSpan={2 + statColumns.length + 2}
                      >
                        <div className="gear-fuse-content">
                          <span className="gear-fuse-label">
                            Fuse with {fusion.donor.name}
                          </span>
                          <span className="gear-fuse-bonus">
                            {fusion.bonuses
                              .map(
                                (bonus) =>
                                  `+${formatNumber(bonus.value, 0)} ${bonus.label}`,
                              )
                              .join(' / ')}
                          </span>
                          <span className="gear-fuse-gain">
                            +{formatNumber(fusionGap, 0)}{' '}
                            {usesRangeGain
                              ? usesSpellPower
                                ? 'est. spell power gain'
                                : 'est. max range gain'
                              : 'raw stat gain'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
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
                    onSort={onSort}
                    usesRangeGain={usesRangeGain}
                    usesSpellPower={usesSpellPower}
                  />
                </thead>
              </table>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function GearAuditTable({
  items,
  petItems,
  statColumns,
  fusedSelections,
  onToggleFused,
  mode,
  rangeBasis,
  usesRangeGain,
  unavailableReasonMessage,
  rangeBuffs,
  onRangeBuffChange,
  mapleWarriorLevel,
  onMapleWarriorLevelChange,
  card,
  rangeBasisUnavailableReason,
}: {
  items: AuditedGearItem[];
  petItems: AuditedGearItem[];
  statColumns: GearStatColumn[];
  fusedSelections: Record<string, boolean>;
  onToggleFused: (key: string, fused: boolean) => void;
  mode: SiteMode;
  rangeBasis: LookupRangeBasisDetails | null;
  usesRangeGain: boolean;
  unavailableReasonMessage: string | null;
  rangeBuffs: Record<RangeBuffKey, boolean>;
  onRangeBuffChange: (buff: RangeBuffKey, checked: boolean) => void;
  mapleWarriorLevel: number;
  onMapleWarriorLevelChange: (level: number) => void;
  card: CharacterInfoCard;
  rangeBasisUnavailableReason?: LookupRangeBasisUnavailableReason | null;
}) {
  const isIronman = mode === 'ironman';
  const autoMapleLevel =
    rangeBasis?.mapleWarriorLevel ?? IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL;
  const autoMapleBoost =
    rangeBasis?.mapleWarriorBoostPercent ??
    getMapleWarriorBoostPercent(IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL);
  const autoBuffLabels = rangeBasis?.activeBuffLabels ?? [
    'Call of the Wild',
    "Empress's Prayer",
  ];
  const rangeBuffOptions: Array<{ key: RangeBuffKey; label: string }> = [
    { key: 'hasCallOfTheWild', label: 'Call of the Wild (+10%)' },
    { key: 'hasEmpressPrayer', label: "Empress's Prayer (+4%)" },
  ];
  const isMagicianBasis = rangeBasis?.kind === 'magician';
  const gainHeaderLabel = isMagicianBasis ? 'Spell power gain' : 'Range gain';
  const auditHelpText = `Each row in the main table is one equipped gear item; stat-bearing pet equipment (such as Luna Crystal Key) appears in its own separate Pet Equipment table below and is excluded from Overall Prime % and Remake / Buy / Fuse Suggestions. Each row shows only ${
    isMagicianBasis
      ? 'INT and Matt'
      : "the character's primary stat, secondary stat, and Watt/Matt"
  }. Each stat cell shows current → prime (gap); hover a stat cell to see its base roll range, or click a prime value to open its component-by-component breakdown. ${
    usesRangeGain
      ? isMagicianBasis
        ? `Spell power gain is the net estimated change in magician base power S = Total INT + 5 × buffed Gear Matt + max(0, Total INT − 10,000) from replacing the current item with the selected prime, including stat losses where current exceeds prime. It uses equipment INT and Matt from the public card, with active lookup attack buffs multiplying equipment Matt; no weapon multiplier or other mage buffs/passives/set bonuses are included. Positive values are upgrades, negative values mean replacing would lose spell power, and only positive net upgrades appear in the remake/buy/fuse suggestions.`
        : `Range gain is the net estimated maximum range change from replacing the current item with the selected prime, including stat losses where current exceeds prime. Positive values are upgrades, negative values mean replacing would lose range, and only positive net upgrades appear in the remake/buy/fuse suggestions. It uses the looked-up character's boosted base stats + equipment stats sum, gear attack with active lookup Watt buffs plus the automatic individual job weapon attack buff, and equipped weapon multiplier (no mastery assumption). Ironman uses fixed @buffme values; Regular keeps lookup controls.`
      : `Gain estimate could not be generated for this character; currently the Raw gap column shows the net unweighted stat change from replacing current stats with prime, and only positive net changes drive the suggestions.`
  } Unfused fusible items also show a second Fuse line under the item row with the fusion donor's stat bonus and its own gain; this action is ranked separately in the suggestions list, while table sorting keeps the Fuse line bundled with its item. Gear % normalizes the weighted current stats between the absolute base-roll minimum (0%) and the selected prime (100%), clamped to 0-100%; 100% means current weighted stats meet or exceed prime, so check net ${gainHeaderLabel} before replacing. Use the Sort by control above the table or click any column header to sort; click the same header again or use the direction button to reverse. Prime combines base roll max, Maker crafting max (advanced gems + Production Stimulator for Maker-crafted gear), leveling max, absorption max, scrolling max, superior gems, and the fused donor bonus when Fused is checked. Use the Check Prime for each stage toggle for cumulative max main stat and attack at each stage (Clean → Crafted with crafting/gems → Pre-scroll with leveling/absorption → Post-scroll with scrolling → Fused), without secondary stats. Use the Equipment Stats toggle for the equipment and item stat table plus Range Gain Basis. Fused is auto-checked for fusible items when the current item's Watt/Matt is higher than its unfused prime attack (other stats are ignored); manual toggles override that default. Current stats come from the public character card and are item-only.`;
  const [activeView, setActiveView] = useState<
    'current' | 'stages' | 'equipment'
  >('current');
  const [sort, setSort] = useState<GearSortState | null>(null);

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

  return (
    <>
    <section className="card">
      <div className="card-header">
        <div className="card-title">
          <h2>Gear Audit</h2>
          <HelpHint text={auditHelpText} />
        </div>
        <div className="gear-audit-header-right">
          <div
            className="gear-audit-view-tabs"
            role="tablist"
            aria-label="Gear Audit view"
          >
            <button
              type="button"
              role="tab"
              className="gear-audit-view-tab"
              aria-selected={activeView === 'current'}
              onClick={() => setActiveView('current')}
            >
              Current view
            </button>
            <button
              type="button"
              role="tab"
              className="gear-audit-view-tab"
              aria-selected={activeView === 'stages'}
              onClick={() => setActiveView('stages')}
            >
              Check Prime for each stage
            </button>
            <button
              type="button"
              role="tab"
              className="gear-audit-view-tab"
              aria-selected={activeView === 'equipment'}
              onClick={() => setActiveView('equipment')}
            >
              Equipment Stats
            </button>
          </div>
          <span className="badge">{items.length} gear pieces</span>
        </div>
      </div>
      {activeView === 'equipment' ? (
        <EquipmentStatsView card={card} mode={mode} />
      ) : activeView === 'stages' ? (
        <GearPrimeStagesTable items={items} petItems={petItems} statColumns={statColumns} mode={mode} />
      ) : (
        <>
      {!usesRangeGain && (
        <p className="gear-range-fallback-note" role="note">
          {unavailableReasonMessage ??
            'Gain estimate is unavailable for this character; showing raw stat gaps.'}{' '}
          Gain settings are disabled while raw gaps are shown.
        </p>
      )}
      <div
        className={`gear-range-buff-toolbar${
          usesRangeGain ? '' : ' is-inactive'
        }`}
        role="group"
        aria-label={
          isMagicianBasis
            ? 'Character Lookup spell power settings'
            : isIronman
              ? 'Character Lookup Range gain settings'
              : 'Character Lookup Range gain Watt buffs'
        }
        aria-disabled={usesRangeGain ? undefined : true}
      >
        <span className="gear-range-buff-title">
          {isMagicianBasis ? 'Spell power settings' : 'Range gain settings'}
          <HelpHint
            text={
              isMagicianBasis
                ? "Spell power gain uses S = Total INT + 5 × buffed Gear Matt + max(0, Total INT − 10,000) with the public card's boosted base stats and displayed equipment stats. Active lookup attack buffs (Call of the Wild / Empress's Prayer / applicable job buffs; Ironman fixed @buffme or Regular lookup settings) multiply equipment Matt. Maple / Monkey Warrior boosts base stats only. No weapon multiplier; other mage Matt buffs, passives, set bonuses, and unlisted sources are not invented."
                : isIronman
                  ? "Range gain automatically uses Ironman @buffme values: Maple / Monkey Warrior Lv 50 (+25% base stats), Call of the Wild + Empress's Prayer (×1.144 Watt), plus the automatic individual job weapon attack buff from the public card's job when applicable (Bowmaster Marksmanship +25%, Corsair Jolly Roger +20%, Buccaneer Crossbones +15%, Blaze Wizard Final Flame Elemental +3% Magic ATT, Battle Mage Dark Aura +7% Magic ATT). It also adds the equipment stats sum, gear Watt/Matt with those active Watt buffs, and equipped weapon multiplier using maximum range (no mastery assumption). No manual buff controls are needed in Ironman mode; other passives and set bonuses are not invented."
                  : "Range gain uses the looked-up character's base stats boosted by Maple Warrior / Monkey Warrior, plus the equipment stats sum, gear Watt/Matt with active lookup Watt buffs and the automatic individual job weapon attack buff from the public card's job when applicable (Bowmaster Marksmanship +25%, Corsair Jolly Roger +20%, Buccaneer Crossbones +15%, Blaze Wizard Final Flame Elemental +3% Magic ATT, Battle Mage Dark Aura +7% Magic ATT), and equipped weapon multiplier using maximum range (no mastery assumption). Other passives and set bonuses are not invented. Echo of Hero (+4%) applies automatically whenever Call of the Wild is off. Tick Call of the Wild / Empress's Prayer only if your party provides them."
            }
          />
        </span>
        {isIronman ? (
          <div className="gear-range-buff-auto" aria-label="Automatic Ironman settings">
            <span className="gear-range-buff-auto-label">
              Automatic in Ironman
            </span>
            <span>
              Maple / Monkey Warrior Lv {autoMapleLevel} (+{autoMapleBoost}% base)
            </span>
            <span>
              {autoBuffLabels.join(' + ')}
              {rangeBasis
                ? ` (×${formatNumber(rangeBasis.watkMultiplier, 3)} ${
                    rangeBasis.attackKey === 'matk' ? 'Matt' : 'Watt'
                  })`
                : ''}
            </span>
          </div>
        ) : (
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
            <span className="gear-range-job-buff">
              Echo of Hero +4% auto unless Call of the Wild is on
            </span>
            {isMagicianBasis ? (
              <span className="gear-range-job-buff">
                Attack buffs multiply Gear Matt
              </span>
            ) : (
              rangeBasis?.jobAttackBuff && (
                <span className="gear-range-job-buff">
                  Auto job buff: {rangeBasis.jobAttackBuff.label} +
                  {rangeBasis.jobAttackBuff.percent}%
                </span>
              )
            )}
          </div>
        )}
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
              {usesRangeGain ? gainHeaderLabel : 'Raw gap'}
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
      <GearAuditItemsTable
        items={items}
        statColumns={statColumns}
        sort={sort}
        onSort={handleSort}
        usesRangeGain={usesRangeGain}
        usesSpellPower={isMagicianBasis}
        fusedSelections={fusedSelections}
        onToggleFused={onToggleFused}
        mode={mode}
      />
      {petItems.length > 0 && (
        <div className="gear-audit-pet-section">
          <div className="gear-audit-subview-header">
            <div className="card-title">
              <h3>Pet Equipment</h3>
              <HelpHint text="Stat-bearing pet equipment (such as Luna Crystal Key) is shown separately from regular gear. Pet equipment is not included in Overall Prime % or Remake / Buy / Fuse Suggestions." />
            </div>
            <span className="badge">
              {petItems.length} pet equipment
            </span>
          </div>
          <GearAuditItemsTable
            items={petItems}
            statColumns={statColumns}
            sort={sort}
            onSort={handleSort}
            usesRangeGain={usesRangeGain}
            usesSpellPower={isMagicianBasis}
            fusedSelections={fusedSelections}
            onToggleFused={onToggleFused}
            mode={mode}
          />
        </div>
      )}
        </>
      )}
    </section>
    {activeView === 'equipment' && (
      <RangeBasisCard
        basis={rangeBasis}
        unavailableReason={rangeBasisUnavailableReason ?? null}
      />
    )}
    </>
  );
}
