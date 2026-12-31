import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  buildEquipmentSlotLabels,
  formatCharacterGeneratedAt,
  formatCharacterPlaytime,
  formatEquipmentStatLabel,
  getCharacterCardDiagnostics,
  getCharacterJobLabel,
  getEmphasizedStatKeys,
  getEquipmentStatColumns,
  hasEquipmentTableStats,
  type CharacterInfoCard,
} from '../domain/characterInfo';
import { resolveLookupRangeBasis } from '../domain/gearRangeBasis';
import type { SiteMode } from '../siteMode';
import type { AppState, CharacterLookupSettings } from '../domain/types';
import {
  getCharacterLookupKey,
  getCharacterLookupSettings,
} from '../state';
import { formatNumber, formatPercent, formatShortNumber } from '../format';
import {
  CharacterPortrait,
  EquipmentStatTable,
  NoStatItemList,
  formatNullableNumber,
  type EquipmentTableRow,
} from './CharacterInfoEquipment';
import { GearProgressionPanel } from './GearProgressionPanel';
import { HelpHint } from './HelpHint';
import { RangeBasisCard } from './RangeBasisCard';
import { VisualMeter } from './VisualMeter';

export function CharacterInfoResult({
  card,
  state,
  setState,
  mode,
}: {
  card: CharacterInfoCard;
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  mode: SiteMode;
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
        mode,
        mapleWarriorLevel,
        buffs: {
          hasEchoOfHero,
          hasCallOfTheWild,
          hasEmpressPrayer,
        },
      }),
    [
      card,
      mode,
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
  const diagnostics = useMemo(
    () => getCharacterCardDiagnostics(card),
    [card],
  );
  const showIronmanStats = card.ironman.mode !== null && card.ironman.mode !== 0;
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
          {showIronmanStats && (
            <>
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
            </>
          )}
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

      {diagnostics.length > 0 && (
        <section
          className="card character-info-diagnostics-card"
          role="status"
          aria-label="Game data compatibility notices"
        >
          <div className="card-header">
            <div className="card-title">
              <h2>Data compatibility notices</h2>
            </div>
            <span className="badge">
              {diagnostics.length} notice{diagnostics.length === 1 ? '' : 's'}
            </span>
          </div>
          <ul className="character-info-diagnostics-list">
            {diagnostics.map((diagnostic) => (
              <li key={diagnostic.code}>
                <strong>{diagnostic.title}:</strong> {diagnostic.message}
              </li>
            ))}
          </ul>
        </section>
      )}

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
          mode={mode}
          rangeBasis={rangeBasis}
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

