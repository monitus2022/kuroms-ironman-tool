import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import {
  CharacterInfoLookupError,
  fetchCharacterInfo,
  fetchCharacterInfoById,
  formatCharacterGeneratedAt,
  formatCharacterPlaytime,
  buildEquipmentSlotLabels,
  formatEquipmentStatLabel,
  getCharacterJobLabel,
  getEmphasizedStatKeys,
  getEquipmentSlotLabel,
  getEquipmentStatColumns,
  hasEquipmentTableStats,
  normalizeCharacterIgn,
  type CharacterInfoCard,
  type CharacterInfoGearItem,
} from '../domain/characterInfo';
import type { AppState, CharacterLookupSettings } from '../domain/types';
import {
  getCharacterLookupKey,
  getCharacterLookupSettings,
} from '../state';
import {
  formatNumber,
  formatPercent,
  formatShortNumber,
} from '../format';
import { resolveLookupRangeBasis } from '../domain/gearRangeBasis';
import { CharacterComparePanel } from './CharacterComparePanel';
import { GearProgressionPanel } from './GearProgressionPanel';
import { RangeBasisCard } from './RangeBasisCard';
import { HelpHint } from './HelpHint';
import { useStickyTableHeader } from './useStickyTableHeader';
import { VisualMeter } from './VisualMeter';

export interface CharacterInfoLookupRequest {
  ign: string;
  id: number;
  playerId?: number;
}

interface CharacterInfoTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  lookupRequest?: CharacterInfoLookupRequest | null;
  onLookupRequestConsumed?: () => void;
}

interface CachedLookup {
  card: CharacterInfoCard;
  fetchedAt: number;
}

const LOOKUP_CACHE_MS = 5 * 60 * 1000;
const lookupCache = new Map<string, CachedLookup>();

export function getCachedCharacterInfo(ign: string): CharacterInfoCard | null {
  const entry = lookupCache.get(ign.trim().toLowerCase());
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > LOOKUP_CACHE_MS) {
    lookupCache.delete(ign.trim().toLowerCase());
    return null;
  }
  return entry.card;
}

export function cacheCharacterInfo(ign: string, card: CharacterInfoCard): void {
  lookupCache.set(ign.trim().toLowerCase(), {
    card,
    fetchedAt: Date.now(),
  });
}

export function lookupErrorMessage(error: unknown, ign: string): string {
  if (!(error instanceof CharacterInfoLookupError)) {
    return 'Could not load this character. Try again in a moment.';
  }
  if (error.kind === 'empty') return 'Enter a character IGN first.';
  if (error.kind === 'not-found') {
    return `No KuroMS character found for "${ign}". Check the IGN and try again.`;
  }
  if (error.kind === 'timeout') {
    return 'The character lookup timed out. Try again in a moment.';
  }
  if (error.kind === 'network') {
    return 'Could not reach the character lookup service. Check your connection and try again.';
  }
  if (error.kind === 'server') {
    return `The character lookup service returned${
      error.status !== null ? ` HTTP ${error.status}` : ' an error'
    }. Try again later.`;
  }
  return 'The character lookup service returned an unexpected response. Try again later.';
}

function formatNullableNumber(value: number | null, digits = 0): string {
  return value === null ? '—' : formatNumber(value, digits);
}

type EquipmentCategory = 'gear' | 'cosmetic' | 'pet';

interface EquipmentTableRow {
  item: CharacterInfoGearItem;
  category: EquipmentCategory;
}

function getEquipmentMetaSuffix(item: CharacterInfoGearItem): string {
  const parts: string[] = [];
  if (item.upgrades !== null) {
    parts.push(`+${formatNumber(item.upgrades, 0)}`);
  }
  if (item.itemLevel !== null) {
    parts.push(`lv.${formatNumber(item.itemLevel, 0)}`);
  }
  return parts.length > 0 ? `(${parts.join(', ')})` : '';
}

function getEquipmentRowSlotLabel(
  row: EquipmentTableRow,
  slotLabels?: Map<CharacterInfoGearItem, string>,
): string {
  const slotLabel =
    slotLabels?.get(row.item) ??
    getEquipmentSlotLabel(row.item.slot, row.item.slotIndex, row.item.name);
  if (row.category === 'cosmetic') return `${slotLabel} (cosmetic)`;
  if (row.category === 'pet' && !slotLabel.startsWith('Pet')) {
    return `Pet · ${slotLabel}`;
  }
  return slotLabel;
}

function formatEquipmentTableStat(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value) || value === 0) return '—';
  return formatNumber(value, 2);
}

function NoStatItemList({
  items,
  slotLabels,
}: {
  items: EquipmentTableRow[];
  slotLabels: Map<CharacterInfoGearItem, string>;
}) {
  return (
    <ul className="character-info-no-stat-list">
      {items.map((row, index) => (
        <li key={`${row.item.position ?? 'x'}-${row.item.itemId ?? row.item.name}-${index}`}>
          <span className="character-info-no-stat-slot">
            {getEquipmentRowSlotLabel(row, slotLabels)}
          </span>{' '}
          <strong>{row.item.name}</strong>
        </li>
      ))}
    </ul>
  );
}

function StickyTableHeader({
  wrapRef,
  columns,
  emphasizedColumnKeys,
}: {
  wrapRef: RefObject<HTMLDivElement | null>;
  columns: Array<{ key: string; label: string }>;
  emphasizedColumnKeys: string[];
}) {
  const columnSignature = columns
    .map((column) => `${column.key}:${column.label}`)
    .join('|');
  const overlay = useStickyTableHeader(
    wrapRef,
    '.character-info-stat-table',
    columnSignature,
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current && overlay) {
      scrollRef.current.scrollLeft = overlay.scrollLeft;
    }
  }, [overlay]);

  if (!overlay) return null;

  return createPortal(
    <div
      className="character-info-sticky-header"
      style={{ left: `${overlay.left}px`, width: `${overlay.width}px` }}
      aria-hidden="true"
    >
      <div
        ref={scrollRef}
        className="character-info-sticky-header-scroll"
      >
        <table
          className="character-info-stat-table character-info-sticky-table"
          style={{ width: `${overlay.tableWidth}px` }}
        >
          <colgroup>
            {overlay.columnWidths.map((width, index) => (
              <col key={index} style={{ width: `${width}px` }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th
                className="character-info-slot-heading character-info-slot-header-cell"
                scope="col"
              >
                Slot
              </th>
              <th
                className="character-info-item-heading character-info-gear-heading"
                scope="col"
              >
                Item
              </th>
              {columns.map((column) => (
                <th
                  className={`num${
                    emphasizedColumnKeys.includes(column.key)
                      ? ' character-info-emphasis-column'
                      : ''
                  }`}
                  key={column.key}
                  scope="col"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
        </table>
      </div>
    </div>,
    document.body,
  );
}

function EquipmentStatTable({
  rows,
  columns,
  totals,
  characterRow,
  emphasizedColumnKeys,
  slotLabels,
}: {
  rows: EquipmentTableRow[];
  columns: Array<{ key: string; label: string }>;
  totals: Record<string, number>;
  characterRow: {
    name: string;
    stats: Record<string, number | null>;
  };
  emphasizedColumnKeys: string[];
  slotLabels: Map<CharacterInfoGearItem, string>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const columnClassName = (key: string) =>
    `num${
      emphasizedColumnKeys.includes(key)
        ? ' character-info-emphasis-column'
        : ''
    }`;

  return (
    <>
      <div
        ref={wrapRef}
        className="table-wrap character-info-stat-table-wrap"
      >
        <table
          className="character-info-stat-table"
          aria-label="Character and equipment item stats"
        >
        <thead>
          <tr>
            <th
              className="character-info-slot-heading character-info-slot-header-cell"
              scope="col"
            >
              Slot
            </th>
            <th
              className="character-info-item-heading character-info-gear-heading"
              scope="col"
            >
              Item
            </th>
            {columns.map((column) => (
              <th
                className={columnClassName(column.key)}
                key={column.key}
                scope="col"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="character-info-character-row">
            <th className="character-info-slot-cell" scope="row">
              Character
            </th>
            <th className="character-info-item-cell" scope="row">
              <span>{characterRow.name}</span>
            </th>
            {columns.map((column) => {
              const value = characterRow.stats[column.key];
              return (
                <td
                  className={columnClassName(column.key)}
                  key={column.key}
                >
                  {value === null || value === undefined
                    ? '—'
                    : formatNumber(value, 2)}
                </td>
              );
            })}
          </tr>
          {rows.map((row, index) => {
            const metaSuffix = getEquipmentMetaSuffix(row.item);
            return (
              <tr key={`${row.category}-${row.item.position ?? 'x'}-${row.item.itemId ?? row.item.name}-${index}`}>
                <th className="character-info-slot-cell" scope="row">
                  {getEquipmentRowSlotLabel(row, slotLabels)}
                </th>
                <th className="character-info-item-cell" scope="row">
                  <span>{row.item.name}</span>
                  {metaSuffix && (
                    <span className="character-info-item-meta">
                      {' '}
                      {metaSuffix}
                    </span>
                  )}
                </th>
                {columns.map((column) => (
                  <td
                    className={columnClassName(column.key)}
                    key={column.key}
                  >
                    {formatEquipmentTableStat(row.item.stats[column.key])}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="character-info-total-row">
            <th colSpan={2} scope="row">
              Equipment stat total
            </th>
            {columns.map((column) => (
              <td
                className={columnClassName(column.key)}
                key={column.key}
              >
                {formatNumber(totals[column.key] ?? 0, 2)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      </div>
      <StickyTableHeader
        wrapRef={wrapRef}
        columns={columns}
        emphasizedColumnKeys={emphasizedColumnKeys}
      />
    </>
  );
}

function CharacterPortrait({
  playerId,
}: {
  playerId: number | null;
}) {
  const [failedId, setFailedId] = useState<number | null>(null);
  if (playerId === null || failedId === playerId) return null;
  return (
    <div className="character-info-portrait-frame" aria-hidden="true">
      <img
        className="character-info-portrait"
        src={`https://playkuro.com/api/portrait/${encodeURIComponent(String(playerId))}.png?v=full`}
        alt=""
        loading="lazy"
        draggable={false}
        onError={() => setFailedId(playerId)}
      />
    </div>
  );
}

function CharacterInfoResult({
  card,
  state,
  setState,
}: {
  card: CharacterInfoCard;
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}) {
  const [view, setView] = useState<'equipment' | 'progression'>('progression');
  const lookupKey = getCharacterLookupKey(card.name || state.characterInfo.ign);
  const lookupSettings = getCharacterLookupSettings(state, lookupKey);
  const {
    hasEchoOfHero,
    hasCallOfTheWild,
    hasEmpressPrayer,
    mapleWarriorLevel,
    fusedSelections,
  } = lookupSettings;
  const rangeBasisResolution = useMemo(
    () =>
      resolveLookupRangeBasis(card, {
        mapleWarriorLevel,
        buffs: {
          hasEchoOfHero,
          hasCallOfTheWild,
          hasEmpressPrayer,
        },
      }),
    [
      card,
      mapleWarriorLevel,
      hasEchoOfHero,
      hasCallOfTheWild,
      hasEmpressPrayer,
    ],
  );
  const rangeBasis = rangeBasisResolution.basis;
  const rangeWeights = rangeBasis?.weights ?? null;
  const slotLabels = useMemo(
    () => buildEquipmentSlotLabels(card.equipment),
    [card],
  );
  const showTimeline =
    state.characterInfo.showGearProgressionTimeline !== false;
  const updateLookupSettings = (
    updater: (current: CharacterLookupSettings) => CharacterLookupSettings,
  ) => {
    setState((prev) => {
      const current = getCharacterLookupSettings(prev, lookupKey);
      return {
        ...prev,
        characterInfo: {
          ...prev.characterInfo,
          lookupByIgn: {
            ...prev.characterInfo.lookupByIgn,
            [lookupKey]: updater(current),
          },
        },
      };
    });
  };
  const updateRangeBuff = (
    buff: 'hasEchoOfHero' | 'hasCallOfTheWild' | 'hasEmpressPrayer',
    checked: boolean,
  ) => {
    updateLookupSettings((current) => ({ ...current, [buff]: checked }));
  };
  const updateMapleWarriorLevel = (level: number) => {
    updateLookupSettings((current) => ({
      ...current,
      mapleWarriorLevel: level,
    }));
  };
  const toggleFused = (key: string, fused: boolean) => {
    updateLookupSettings((current) => ({
      ...current,
      fusedSelections: {
        ...current.fusedSelections,
        [key]: fused,
      },
    }));
  };
  const jobLabel = getCharacterJobLabel(card.job);
  const expPercent =
    card.expPercent !== null && Number.isFinite(card.expPercent)
      ? Math.min(100, Math.max(0, card.expPercent))
      : null;
  const gear = card.equipment.gear;
  const cosmetic = card.equipment.cosmetic;
  const pet = card.equipment.pet;
  const gearRows: EquipmentTableRow[] = gear.map((item) => ({
    item,
    category: 'gear',
  }));
  const cosmeticRows: EquipmentTableRow[] = cosmetic.map((item) => ({
    item,
    category: 'cosmetic',
  }));
  const petRows: EquipmentTableRow[] = pet.map((item) => ({
    item,
    category: 'pet',
  }));
  const cosmeticStatRows = cosmeticRows.filter((row) =>
    hasEquipmentTableStats(row.item.stats),
  );
  const cosmeticNoStatRows = cosmeticRows.filter(
    (row) => !hasEquipmentTableStats(row.item.stats),
  );
  const petStatRows = petRows.filter((row) =>
    hasEquipmentTableStats(row.item.stats),
  );
  const petNoStatRows = petRows.filter(
    (row) => !hasEquipmentTableStats(row.item.stats),
  );
  const statTableRows = [
    ...gearRows,
    ...cosmeticStatRows,
    ...petStatRows,
  ];
  const equipmentColumns = getEquipmentStatColumns(
    statTableRows.map((row) => row.item),
  );
  const characterColumnKeys = ['str', 'dex', 'int', 'luk'];
  const statColumns = [
    ...characterColumnKeys.map((key) => ({
      key,
      label: formatEquipmentStatLabel(key),
    })),
    ...equipmentColumns.filter(
      (column) => !characterColumnKeys.includes(column.key),
    ),
  ];
  const statTotals: Record<string, number> = {};
  for (const column of statColumns) {
    statTotals[column.key] = statTableRows.reduce(
      (sum, row) => sum + (row.item.stats[column.key] ?? 0),
      0,
    );
  }
  const characterStats: Record<string, number | null> = {
    str: card.stats.str,
    dex: card.stats.dex,
    int: card.stats.int,
    luk: card.stats.luk,
  };
  const emphasizedColumnKeys = getEmphasizedStatKeys(card.stats);

  return (
    <>
      <section className="card character-info-profile-card">
        <div className="character-info-profile-head">
          <div className="character-info-profile-identity">
            <CharacterPortrait playerId={card.id} />
            <div>
              <span className="character-info-eyebrow">KuroMS Character</span>
              <h2>{card.name}</h2>
              <p className="character-info-subtitle">
                {jobLabel} ·{' '}
                {card.guildName ? `Guild ${card.guildName}` : 'No guild'}
                {card.mapName ? ` · ${card.mapName}` : ''}
              </p>
            </div>
          </div>
          <div className="character-info-level-box">
            <span>Level</span>
            <strong>{formatNumber(card.level, 0)}</strong>
            {card.maxLevel !== null && (
              <small>/ {formatNumber(card.maxLevel, 0)}</small>
            )}
          </div>
        </div>

        <div className="result-grid character-info-profile-stats">
          <div className="stat-box accent">
            <span>EXP progress</span>
            <strong>
              {expPercent === null ? '—' : formatPercent(expPercent, 2)}
            </strong>
            {expPercent !== null && (
              <VisualMeter
                className="visual-meter-sm"
                value={expPercent}
                tone="accent"
                label="Character EXP progress"
                valueText={formatPercent(expPercent, 2)}
              />
            )}
            <small className="stat-sub">
              {card.expRemaining !== null
                ? `${formatNumber(card.expRemaining, 0)} EXP remaining to next level`
                : 'Remaining EXP not listed'}
            </small>
          </div>
          <div className="stat-box">
            <span>Fame &amp; rank</span>
            <strong>
              {card.fame === null ? '—' : `${formatNumber(card.fame, 0)} fame`}
            </strong>
            <small className="stat-sub">
              {card.rank === null
                ? 'Rank —'
                : `Rank #${formatNumber(card.rank, 0)}`}
            </small>
          </div>
          <div className="stat-box">
            <span>Ironman bosses killed</span>
            <strong>{formatNullableNumber(card.ironman.bossesKilled)}</strong>
            <small className="stat-sub">
              {card.ironman.deaths === null
                ? 'Deaths —'
                : `Deaths: ${formatNumber(card.ironman.deaths, 0)}`}
            </small>
          </div>
          <div className="stat-box">
            <span>Playtime</span>
            <strong>{formatCharacterPlaytime(card.ironman.playtimeMs)}</strong>
            <small className="stat-sub">
              Started {card.ironman.startDate || '—'}
            </small>
          </div>
          <div className="stat-box">
            <span>Average EXP / day</span>
            <strong>
              {card.grinding.avgPerDay === null
                ? '—'
                : formatShortNumber(card.grinding.avgPerDay)}
            </strong>
            <small className="stat-sub">
              {card.grinding.avgPerDay === null
                ? 'Grinding estimate unavailable'
                : `${formatNumber(card.grinding.avgPerDay, 0)} EXP`}
            </small>
          </div>
          <div className="stat-box">
            <span>Days to max level</span>
            <strong>{formatNullableNumber(card.grinding.etaDays)}</strong>
            <small className="stat-sub">
              {card.grinding.etaDays === null
                ? 'ETA unavailable'
                : `${formatNumber(card.grinding.etaDays, 0)} day${
                    card.grinding.etaDays === 1 ? '' : 's'
                  } at current pace`}
            </small>
          </div>
          <div className="stat-box">
            <span>Last full week EXP</span>
            <strong>
              {card.grinding.lastFullWeekExp === null
                ? '—'
                : formatShortNumber(card.grinding.lastFullWeekExp)}
            </strong>
            <small className="stat-sub">
              {card.grinding.lastFullWeekExp === null
                ? 'Weekly EXP unavailable'
                : `${formatNumber(card.grinding.lastFullWeekExp, 0)} EXP`}
            </small>
          </div>
          <div className="stat-box">
            <span>Character created</span>
            <strong>{card.created || '—'}</strong>
            <small className="stat-sub">From public character card</small>
          </div>
        </div>
        <p className="character-info-source">
          Public KuroMS character card · Generated{' '}
          {formatCharacterGeneratedAt(card.generatedAt)}
        </p>
      </section>

      <div
        className="character-info-subtabs"
        role="tablist"
        aria-label="Character Lookup view"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'progression'}
          className={`character-info-subtab${view === 'progression' ? ' active' : ''}`}
          onClick={() => setView('progression')}
        >
          <strong>Gear Progression</strong>
          <span className="character-info-subtab-subtitle">
            Stage, next boss, and prime gaps
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'equipment'}
          className={`character-info-subtab${view === 'equipment' ? ' active' : ''}`}
          onClick={() => setView('equipment')}
        >
          <strong>Equipment Stats</strong>
          <span className="character-info-subtab-subtitle">
            Character and item stat table
          </span>
        </button>
      </div>

      {view === 'equipment' ? (
        <>
      <section className="card character-info-equipment-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Equipment &amp; Item Stats</h2>
            <HelpHint text="The first row shows the character-card base stats; it is not part of the equipment total. Equipment rows combine gear plus cosmetic and pet items with displayed stats, showing slot, single-line item name with compact (+upgrades, lv.itemLevel), and item stats. The highest of STR/DEX/INT/LUK is assumed to be the main stat; that column and Watt (or Matt for INT) are bold. The total row sums equipment item stats only. Skill buffs, passives, set effects, and other bonuses are not included. Stat-free cosmetic and pet items are listed in separate collapsed sections below." />
          </div>
          <span className="badge">
            {statTableRows.length} item{statTableRows.length === 1 ? '' : 's'} in
            table
          </span>
        </div>
        {statTableRows.length > 0 ? (
          <>
            {statColumns.length > 8 && (
              <p className="character-info-table-hint">
                Scroll horizontally inside the table to see every stat column
                and the equipment stat total.
              </p>
            )}
            <EquipmentStatTable
              rows={statTableRows}
              columns={statColumns}
              totals={statTotals}
              characterRow={{
                name: card.name,
                stats: characterStats,
              }}
              emphasizedColumnKeys={emphasizedColumnKeys}
              slotLabels={slotLabels}
            />
            <p className="character-info-sum-note" role="note">
              <strong>Do not enter this total as your final character stats.</strong>{' '}
              <span>
                It sums equipment items only and excludes the character row,
                skill buffs, passives, set bonuses, and other effects.
              </span>{' '}
              <span className="character-info-sum-note-prompt">
                Enter the values shown in your in-game character info panel in
                My Character instead.
              </span>
            </p>
          </>
        ) : (
          <p className="sim-placeholder">
            No equipped gear or stat-bearing cosmetic/pet items were returned
            for this character.
          </p>
        )}

        {cosmeticNoStatRows.length > 0 && (
          <details className="character-info-more">
            <summary>
              Cosmetic items (no stats) · {cosmeticNoStatRows.length}
            </summary>
            <NoStatItemList items={cosmeticNoStatRows} slotLabels={slotLabels} />
          </details>
        )}
        {petNoStatRows.length > 0 && (
          <details className="character-info-more">
            <summary>
              Pet equipment (no stats) · {petNoStatRows.length}
            </summary>
            <NoStatItemList items={petNoStatRows} slotLabels={slotLabels} />
          </details>
        )}
      </section>
      <RangeBasisCard
        basis={rangeBasis}
        unavailableReason={rangeBasisResolution.unavailableReason}
      />
        </>
      ) : (
        <GearProgressionPanel
          card={card}
          rangeWeights={rangeWeights}
          rangeBasisUnavailableReason={rangeBasisResolution.unavailableReason}
          showTimeline={showTimeline}
          onShowTimelineChange={(nextShow) =>
            setState((prev) => ({
              ...prev,
              characterInfo: {
                ...prev.characterInfo,
                showGearProgressionTimeline: nextShow,
              },
            }))
          }
          rangeBuffs={{
            hasEchoOfHero,
            hasCallOfTheWild,
            hasEmpressPrayer,
          }}
          onRangeBuffChange={updateRangeBuff}
          mapleWarriorLevel={mapleWarriorLevel}
          onMapleWarriorLevelChange={updateMapleWarriorLevel}
          fusedSelections={fusedSelections}
          onToggleFused={toggleFused}
        />
      )}
    </>
  );
}

export function CharacterInfoTab({
  state,
  setState,
  lookupRequest = null,
  onLookupRequestConsumed,
}: CharacterInfoTabProps) {
  const savedIgn = state.characterInfo.ign;
  const [viewMode, setViewMode] = useState<'single' | 'compare'>('single');
  const [ignInput, setIgnInput] = useState(savedIgn);
  const [card, setCard] = useState<CharacterInfoCard | null>(() => {
    const normalized = normalizeCharacterIgn(savedIgn);
    return normalized ? getCachedCharacterInfo(normalized) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const autoLoadedRef = useRef(false);

  const [compareIgn1, setCompareIgn1] = useState(savedIgn);
  const [compareIgn2, setCompareIgn2] = useState('');
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareErrors, setCompareErrors] = useState<{
    p1: string | null;
    p2: string | null;
  }>({ p1: null, p2: null });
  const [compareCards, setCompareCards] = useState<{
    p1: CharacterInfoCard | null;
    p2: CharacterInfoCard | null;
  }>({ p1: null, p2: null });
  const compareRequestIdRef = useRef(0);

  const runLookup = async (
    rawIgn: string,
    persist: boolean,
    playerId?: number,
  ) => {
    const normalized = normalizeCharacterIgn(rawIgn);
    if (!normalized) {
      setError('Enter a character IGN first.');
      return;
    }
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const result =
        playerId !== undefined
          ? await fetchCharacterInfoById(playerId)
          : await fetchCharacterInfo(normalized);
      if (requestId !== requestIdRef.current) return;
      cacheCharacterInfo(normalized, result);
      setCard(result);
      if (persist) {
        setIgnInput(normalized);
        setState((prev) => ({
          ...prev,
          characterInfo: { ...prev.characterInfo, ign: normalized },
        }));
      }
    } catch (lookupError) {
      if (requestId !== requestIdRef.current) return;
      setError(lookupErrorMessage(lookupError, normalized));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  const runCompare = async () => {
    const n1 = normalizeCharacterIgn(compareIgn1);
    const n2 = normalizeCharacterIgn(compareIgn2);
    if (!n1 || !n2) {
      setCompareErrors({
        p1: n1 ? null : 'Enter a Player 1 IGN.',
        p2: n2 ? null : 'Enter a Player 2 IGN.',
      });
      return;
    }
    const requestId = compareRequestIdRef.current + 1;
    compareRequestIdRef.current = requestId;
    setCompareLoading(true);
    setCompareErrors({ p1: null, p2: null });
    setCompareCards({ p1: null, p2: null });

    if (n1.toLowerCase() === n2.toLowerCase()) {
      try {
        const result = await fetchCharacterInfo(n1);
        if (requestId !== compareRequestIdRef.current) return;
        cacheCharacterInfo(n1, result);
        setCompareCards({ p1: result, p2: result });
      } catch (lookupError) {
        if (requestId !== compareRequestIdRef.current) return;
        setCompareErrors({
          p1: lookupErrorMessage(lookupError, n1),
          p2: null,
        });
      } finally {
        if (requestId === compareRequestIdRef.current) setCompareLoading(false);
      }
      return;
    }

    try {
      const [r1, r2] = await Promise.allSettled([
        fetchCharacterInfo(n1),
        fetchCharacterInfo(n2),
      ]);
      if (requestId !== compareRequestIdRef.current) return;
      const nextCards: {
        p1: CharacterInfoCard | null;
        p2: CharacterInfoCard | null;
      } = { p1: null, p2: null };
      const nextErrors: { p1: string | null; p2: string | null } = {
        p1: null,
        p2: null,
      };
      if (r1.status === 'fulfilled') {
        cacheCharacterInfo(n1, r1.value);
        nextCards.p1 = r1.value;
      } else {
        nextErrors.p1 = lookupErrorMessage(r1.reason, n1);
      }
      if (r2.status === 'fulfilled') {
        cacheCharacterInfo(n2, r2.value);
        nextCards.p2 = r2.value;
      } else {
        nextErrors.p2 = lookupErrorMessage(r2.reason, n2);
      }
      setCompareCards(nextCards);
      setCompareErrors(nextErrors);
    } finally {
      if (requestId === compareRequestIdRef.current) setCompareLoading(false);
    }
  };

  useEffect(() => {
    if (autoLoadedRef.current) return;
    autoLoadedRef.current = true;
    if (lookupRequest) return;
    const normalized = normalizeCharacterIgn(savedIgn);
    if (normalized && !getCachedCharacterInfo(normalized)) {
      void runLookup(normalized, false);
    }
    // Auto-load the persisted IGN once when this tab is first opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lookupRequest) return;
    const normalized = normalizeCharacterIgn(lookupRequest.ign);
    if (!normalized) return;
    setViewMode('single');
    setIgnInput(normalized);
    setCompareIgn1(normalized);
    setError(null);
    void runLookup(normalized, true, lookupRequest.playerId);
    onLookupRequestConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupRequest?.id]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runLookup(ignInput, true);
  };

  const handleCompareSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runCompare();
  };

  const canSubmit = !loading && normalizeCharacterIgn(ignInput) !== '';
  const canCompare =
    !compareLoading &&
    normalizeCharacterIgn(compareIgn1) !== '' &&
    normalizeCharacterIgn(compareIgn2) !== '';

  return (
    <div className="tab-content character-info-tab">
      <section className="card character-info-search-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Character Lookup</h2>
            <HelpHint text="Looks up a public KuroMS character card by IGN for Equipment Stats and Gear Progression, or compares two public characters by gear slot in Compare two mode. This page is read-only and never changes your saved My Character stats or calculator results. The last successfully loaded single IGN is remembered in this browser." />
          </div>
          <span className="badge">KuroMS Lookup</span>
        </div>

        <div
          className="character-info-mode-tabs"
          role="group"
          aria-label="Character Lookup mode"
        >
          <button
            type="button"
            className={`character-info-mode-tab${viewMode === 'single' ? ' active' : ''}`}
            aria-pressed={viewMode === 'single'}
            onClick={() => setViewMode('single')}
          >
            Single lookup
          </button>
          <button
            type="button"
            className={`character-info-mode-tab${viewMode === 'compare' ? ' active' : ''}`}
            aria-pressed={viewMode === 'compare'}
            onClick={() => {
              setViewMode('compare');
              if (!normalizeCharacterIgn(compareIgn1) && normalizeCharacterIgn(savedIgn)) {
                setCompareIgn1(savedIgn);
              }
            }}
          >
            Compare two
          </button>
        </div>

        {viewMode === 'single' ? (
          <>
            <form className="character-info-search-form" onSubmit={handleSubmit}>
              <label className="field character-info-search-field">
                <span>KuroMS IGN</span>
                <input
                  type="text"
                  value={ignInput}
                  placeholder="e.g. EclairFarron"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  onChange={(event) => setIgnInput(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="json-button character-info-search-button"
                disabled={!canSubmit}
              >
                {loading ? 'Looking up…' : 'Look up character'}
              </button>
            </form>

            <p className="field-note character-info-search-note">
              Looks up the public KuroMS character card for this IGN. This page
              is read-only; it does not change My Character or calculator results.
            </p>
            <p className="character-info-group-note" role="note">
              <strong>Group Ironman:</strong> Group Ironman characters are not shared
              in the public character lookup, so their IGNs cannot be found here.
              KuroMS also does not expose public guild or gear information for them.
            </p>

            {error && (
              <p className="special-rule character-info-error" role="alert">
                {error}
              </p>
            )}
            {loading && (
              <p className="hint character-info-loading" role="status">
                Loading public character card…
              </p>
            )}
          </>
        ) : (
          <>
            <form
              className="character-info-search-form character-info-compare-form"
              onSubmit={handleCompareSubmit}
            >
              <label className="field character-info-search-field">
                <span>Player 1 IGN</span>
                <input
                  type="text"
                  value={compareIgn1}
                  placeholder="e.g. EclairFarron"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  onChange={(event) => setCompareIgn1(event.target.value)}
                />
              </label>
              <label className="field character-info-search-field">
                <span>Player 2 IGN</span>
                <input
                  type="text"
                  value={compareIgn2}
                  placeholder="e.g. Eclair"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={32}
                  onChange={(event) => setCompareIgn2(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className="json-button character-info-search-button"
                disabled={!canCompare}
              >
                {compareLoading ? 'Comparing…' : 'Compare characters'}
              </button>
            </form>

            <p className="field-note character-info-search-note">
              Compares two public KuroMS character cards side by side, read-only,
              with each character&apos;s own saved Lookup settings and fused states.
            </p>
            <p className="character-info-group-note" role="note">
              <strong>Group Ironman:</strong> Group Ironman characters are not shared
              in the public character lookup, so their IGNs cannot be found here.
              KuroMS also does not expose public guild or gear information for them.
            </p>

            {compareErrors.p1 && (
              <p className="special-rule character-info-error" role="alert">
                Player 1: {compareErrors.p1}
              </p>
            )}
            {compareErrors.p2 && (
              <p className="special-rule character-info-error" role="alert">
                Player 2: {compareErrors.p2}
              </p>
            )}
            {compareLoading && (
              <p className="hint character-info-loading" role="status">
                Loading both character cards…
              </p>
            )}
          </>
        )}
      </section>

      {viewMode === 'single' ? (
        card ? (
          <CharacterInfoResult card={card} state={state} setState={setState} />
        ) : (
          !loading &&
          !error && (
            <section className="card character-info-empty-card">
              <p className="sim-placeholder">
                Enter a KuroMS IGN above to load that character&apos;s public
                profile, equipment stat sheet, and gear progression review.
              </p>
            </section>
          )
        )
      ) : compareLoading ? null : compareCards.p1 && compareCards.p2 ? (
        <CharacterComparePanel
          leftCard={compareCards.p1}
          rightCard={compareCards.p2}
          state={state}
        />
      ) : compareErrors.p1 || compareErrors.p2 ? (
        <section className="card character-info-empty-card">
          <p className="sim-placeholder">
            Fix the lookup error above and compare both characters again.
          </p>
        </section>
      ) : (
        <section className="card character-info-empty-card">
          <p className="sim-placeholder">
            Enter two KuroMS IGNs above to compare equipped gear side by side by
            slot.
          </p>
        </section>
      )}
    </div>
  );
}
