import { useMemo } from 'react';
import {
  buildEquipmentSlotLabels,
  formatEquipmentStatLabel,
  getEmphasizedStatKeys,
  getEquipmentStatColumns,
  hasEquipmentTableStats,
  isPetEquipmentItem,
  type CharacterInfoCard,
} from '../domain/characterInfo';
import {
  EquipmentStatTable,
  NoStatItemList,
  type EquipmentTableRow,
} from './CharacterInfoEquipment';
import { HelpHint } from './HelpHint';
import type { SiteMode } from '../siteMode';

export function EquipmentStatsView({
  card,
  mode,
}: {
  card: CharacterInfoCard;
  mode: SiteMode;
}) {
  const slotLabels = useMemo(
    () => buildEquipmentSlotLabels(card.equipment),
    [card],
  );
  const gear = card.equipment.gear;
  const cosmetic = card.equipment.cosmetic.filter(
    (item) => !isPetEquipmentItem(item),
  );
  const pet = [
    ...card.equipment.pet,
    ...card.equipment.cosmetic.filter((item) => isPetEquipmentItem(item)),
  ];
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
    <div className="gear-audit-equipment-view">
      <div className="card-header gear-audit-subview-header">
        <div className="card-title">
          <h3>Equipment &amp; Item Stats</h3>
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
            mode={mode}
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
          <NoStatItemList items={cosmeticNoStatRows} slotLabels={slotLabels} mode={mode} />
        </details>
      )}
      {petNoStatRows.length > 0 && (
        <details className="character-info-more">
          <summary>
            Pet equipment (no stats) · {petNoStatRows.length}
          </summary>
          <NoStatItemList items={petNoStatRows} slotLabels={slotLabels} mode={mode} />
        </details>
      )}
    </div>
  );
}
