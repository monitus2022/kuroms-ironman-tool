import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { RefObject } from 'react';
import {
  getEquipmentSlotLabel,
  type CharacterInfoGearItem,
} from '../domain/characterInfo';
import { formatNumber } from '../format';
import type { SiteMode } from '../siteMode';
import { GearCatalogueItemLink } from './GearCatalogueItemLink';
import { useStickyTableHeader } from './useStickyTableHeader';
import { GearScrollBadge } from './GearScrollBadge';

export function formatNullableNumber(value: number | null, digits = 0): string {
  return value === null ? '—' : formatNumber(value, digits);
}

export type EquipmentCategory = 'gear' | 'cosmetic' | 'pet';

export interface EquipmentTableRow {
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

export function NoStatItemList({
  items,
  slotLabels,
  mode,
}: {
  items: EquipmentTableRow[];
  slotLabels: Map<CharacterInfoGearItem, string>;
  mode: SiteMode;
}) {
  return (
    <ul className="character-info-no-stat-list">
      {items.map((row, index) => (
        <li key={`${row.item.position ?? 'x'}-${row.item.itemId ?? row.item.name}-${index}`}>
          <span className="character-info-no-stat-slot">
            {getEquipmentRowSlotLabel(row, slotLabels)}
          </span>{' '}
          <strong>
            <GearCatalogueItemLink
              mode={mode}
              itemId={row.item.itemId}
              name={row.item.name}
            />
          </strong>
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

export function EquipmentStatTable({
  rows,
  columns,
  totals,
  characterRow,
  emphasizedColumnKeys,
  slotLabels,
  mode,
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
  mode: SiteMode;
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
                  <GearCatalogueItemLink
                    mode={mode}
                    itemId={row.item.itemId}
                    name={row.item.name}
                  />
                  <GearScrollBadge item={row.item} />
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

export function CharacterPortrait({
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

