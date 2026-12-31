import {
  getLookupRangeBasisUnavailableMessage,
  type LookupRangeBasisDetails,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
import { MAGICIAN_SPELL_POWER_INT_THRESHOLD } from '../domain/formula';
import { formatNumber } from '../format';
import { HelpHint } from './HelpHint';

const STAT_LABELS: Record<'str' | 'dex' | 'int' | 'luk', string> = {
  str: 'STR',
  dex: 'DEX',
  int: 'INT',
  luk: 'LUK',
};

const EQUIPMENT_STAT_KEYS: Array<'str' | 'dex' | 'int' | 'luk'> = [
  'str',
  'dex',
  'int',
  'luk',
];

function formatStatList(stats: Record<'str' | 'dex' | 'int' | 'luk', number>): string {
  return EQUIPMENT_STAT_KEYS.map(
    (key) => `${STAT_LABELS[key]} ${formatNumber(stats[key], 2)}`,
  ).join(' · ');
}

export function RangeBasisCard({
  basis,
  unavailableReason,
}: {
  basis: LookupRangeBasisDetails | null;
  unavailableReason?: LookupRangeBasisUnavailableReason | null;
}) {
  const unavailableMessage =
    getLookupRangeBasisUnavailableMessage(unavailableReason ?? null) ??
    'Gain estimate is unavailable for this character; Gear Progression falls back to raw stat gaps.';
  const isMagician = basis?.kind === 'magician';
  return (
    <section className="card character-info-range-basis-card">
      <div className="card-header">
        <div className="card-title">
          <h2>{isMagician ? 'Spell Power Basis' : 'Range Gain Basis'}</h2>
          <HelpHint
            text={
              isMagician
                ? "Shows how Gear Progression spell power gain is estimated for this looked-up magician. Uses S = Total INT + 5 × Gear Matt + max(0, Total INT − 10,000): boosted base stats + equipment stats, with active attack buffs multiplying equipment Matt. No weapon multiplier; other mage Matt buffs, passives, set bonuses, and unlisted sources are not included."
                : 'Shows how Gear Progression Range gain is estimated for this looked-up character. Uses maximum range so no job mastery percentage is assumed: boosted base stats + equipment stats, gear attack with active Watt buffs and the automatic individual job weapon attack buff, and equipped weapon multiplier. Ironman uses fixed @buffme settings; Regular uses lookup settings. Other passives and set bonuses are not invented.'
            }
          />
        </div>
        <span className="badge">
          {isMagician ? 'Spell power estimate' : 'Max-range estimate'}
        </span>
      </div>

      {!basis ? (
        <p className="sim-placeholder">{unavailableMessage}</p>
      ) : (
        <>
          <dl className="character-info-range-basis-list">
            <dt>Base stats</dt>
            <dd>
              {isMagician
                ? `INT ${formatNumber(basis.baseStats.int, 2)}`
                : formatStatList(basis.baseStats)}
            </dd>

            <dt>Maple / Monkey Warrior</dt>
            <dd>
              Lv {formatNumber(basis.mapleWarriorLevel, 0)} (+
              {formatNumber(basis.mapleWarriorBoostPercent, 0)}% to base stats only)
            </dd>

            <dt>Boosted base stats</dt>
            <dd>
              {isMagician
                ? `INT ${formatNumber(basis.boostedBaseStats.int, 2)}`
                : formatStatList(basis.boostedBaseStats)}
            </dd>

            <dt>Equipment stats</dt>
            <dd>
              {isMagician ? (
                <>
                  INT {formatNumber(basis.equipmentStats.int ?? 0, 2)} · Matt{' '}
                  {formatNumber(basis.gearAttack, 2)}
                </>
              ) : (
                <>
                  {formatStatList({
                    str: basis.equipmentStats.str ?? 0,
                    dex: basis.equipmentStats.dex ?? 0,
                    int: basis.equipmentStats.int ?? 0,
                    luk: basis.equipmentStats.luk ?? 0,
                  })}{' '}
                  · Watt {formatNumber(basis.gearAttack, 2)}
                </>
              )}
            </dd>

            {isMagician ? (
              <>
                <dt>Total stats used</dt>
                <dd>
                  INT {formatNumber(basis.mainStat, 2)} (spell power main stat)
                </dd>

                <dt>Gear Matt + buffs</dt>
                <dd>
                  {formatNumber(basis.gearAttack, 2)} Matt ×{' '}
                  {formatNumber(basis.watkMultiplier, 3)} (
                  {basis.activeBuffLabels.length > 0
                    ? basis.activeBuffLabels.join(' + ')
                    : 'no attack buffs'}
                  ) = {formatNumber(basis.panelWatt, 2)} gear Matt applied to S
                </dd>

                <dt>Current Spell Power</dt>
                <dd>
                  {formatNumber(basis.spellPower ?? 0, 2)} = INT{' '}
                  {formatNumber(basis.mainStat, 2)} + 5 × buffed Matt{' '}
                  {formatNumber(basis.panelWatt, 2)} + bonus INT above{' '}
                  {formatNumber(MAGICIAN_SPELL_POWER_INT_THRESHOLD, 0)}
                </dd>

                <dt>Spell Power weights</dt>
                <dd>
                  +1 INT = {formatNumber(basis.rangePerMainStat, 2)} spell power · +1
                  LUK = 0 · +1 pre-buff Matt ={' '}
                  {formatNumber(basis.rangePerPreBuffWatt, 2)}
                </dd>
              </>
            ) : (
              <>
                <dt>Total stats used</dt>
                <dd>
                  {STAT_LABELS[basis.mainStatKey]} {formatNumber(basis.mainStat, 2)}{' '}
                  (main) ·{' '}
                  {basis.secondaryStatKeys
                    .map((key) => STAT_LABELS[key])
                    .join(' + ')}{' '}
                  {formatNumber(basis.secondaryStat, 2)} (secondary sum)
                </dd>

                <dt>Equipped weapon</dt>
                <dd>
                  {basis.weaponName} ×{formatNumber(basis.weaponMultiplier, 2)}
                </dd>

                <dt>Gear attack + buffs</dt>
                <dd>
                  {formatNumber(basis.gearAttack, 2)} Watt ×{' '}
                  {formatNumber(basis.watkMultiplier, 3)} (
                  {basis.activeBuffLabels.length > 0
                    ? basis.activeBuffLabels.join(' + ')
                    : 'no Watt buffs'}
                  ) = {formatNumber(basis.panelWatt, 2)} estimated panel Watt
                </dd>

                <dt>Max-range weights</dt>
                <dd>
                  +1 {STAT_LABELS[basis.mainStatKey]} ={' '}
                  {formatNumber(basis.rangePerMainStat, 2)} range · +1{' '}
                  {basis.secondaryStatKeys
                    .map((key) => STAT_LABELS[key])
                    .join('/')}{' '}
                  = {formatNumber(basis.rangePerSecondaryStat, 2)} · +1 pre-buff
                  Watt = {formatNumber(basis.rangePerPreBuffWatt, 2)}
                </dd>
              </>
            )}
          </dl>
          <p className="sim-meta">
            {isMagician
              ? `Uses the KuroMS magician base power formula S = Total INT + 5 × Gear Matt + max(0, Total INT − 10,000). Equipment stats plus active lookup attack buffs multiplying gear Matt; INT above ${formatNumber(MAGICIAN_SPELL_POWER_INT_THRESHOLD, 0)} counts twice in S. Other mage Matt buffs, passives, set bonuses, and unlisted sources are not invented.`
              : 'Uses maximum-range weights for Gear Progression Range gain and Gear % with no mastery assumption. Includes the automatic individual job weapon attack buff when applicable. Ignores other job passives, set bonuses, and unlisted buffs.'}
          </p>
        </>
      )}
    </section>
  );
}
