import {
  getLookupRangeBasisUnavailableMessage,
  type LookupRangeBasisDetails,
  type LookupRangeBasisUnavailableReason,
} from '../domain/gearRangeBasis';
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
    'Range gain basis is unavailable for this character; Gear Progression falls back to raw stat gaps.';
  return (
    <section className="card character-info-range-basis-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Range Gain Basis</h2>
          <HelpHint text="Shows how Gear Progression Range gain is estimated for this looked-up character. Uses maximum range so no job mastery percentage is assumed: boosted base stats + equipment stats, gear attack with active Watt buffs and the automatic individual job weapon attack buff, and equipped weapon multiplier. Ironman uses fixed @buffme settings; Regular uses lookup settings. Other passives and set bonuses are not invented." />
        </div>
        <span className="badge">Max-range estimate</span>
      </div>

      {!basis ? (
        <p className="sim-placeholder">{unavailableMessage}</p>
      ) : (
        <>
          <dl className="character-info-range-basis-list">
            <dt>Base stats</dt>
            <dd>{formatStatList(basis.baseStats)}</dd>

            <dt>Maple / Monkey Warrior</dt>
            <dd>
              Lv {formatNumber(basis.mapleWarriorLevel, 0)} (+
              {formatNumber(basis.mapleWarriorBoostPercent, 0)}% to base stats only)
            </dd>

            <dt>Boosted base stats</dt>
            <dd>{formatStatList(basis.boostedBaseStats)}</dd>

            <dt>Equipment stats</dt>
            <dd>
              {formatStatList({
                str: basis.equipmentStats.str ?? 0,
                dex: basis.equipmentStats.dex ?? 0,
                int: basis.equipmentStats.int ?? 0,
                luk: basis.equipmentStats.luk ?? 0,
              })}{' '}
              · {basis.attackKey === 'watk' ? 'Watt' : 'Matt'}{' '}
              {formatNumber(basis.gearAttack, 2)}
            </dd>

            <dt>Total stats used</dt>
            <dd>
              {STAT_LABELS[basis.mainStatKey]} {formatNumber(basis.mainStat, 2)} (main) ·{' '}
              {basis.secondaryStatKeys.map((key) => STAT_LABELS[key]).join(' + ')}{' '}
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
              {basis.secondaryStatKeys.map((key) => STAT_LABELS[key]).join('/')} ={' '}
              {formatNumber(basis.rangePerSecondaryStat, 2)} · +1 pre-buff Watt ={' '}
              {formatNumber(basis.rangePerPreBuffWatt, 2)}
            </dd>
          </dl>
          <p className="sim-meta">
            Uses maximum-range weights for Gear Progression Range gain and Gear % with
            no mastery assumption. Includes the automatic individual job weapon attack
            buff when applicable. Ignores other job passives, set bonuses, and unlisted
            buffs.
          </p>
        </>
      )}
    </section>
  );
}
