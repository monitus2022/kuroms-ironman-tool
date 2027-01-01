import type { Dispatch, SetStateAction } from 'react';
import {
  HYPER1_MAX_REINFORCE,
  HYPER1_SPREAD_MAX_LEVEL,
  HYPER2_BOSS_DAMAGE_MAX,
  HYPER2_MAX_FD,
  HYPER3_EXTRA_LINES_MAX,
  HYPER3_MAX_FD,
  HYPER_STAT_MAX_FD,
  HYPER_STAT_MAX_TARGET_DAMAGE,
  KUROS_BLESSING_BOSS_DAMAGE,
  LEGION_MAX_LEVEL,
  LEGION_WILD_HUNTER_MAX_FD,
  mtSignatureTargets,
  SOUL_SPLITTER_BOSS_DAMAGE,
} from '../domain/calculator';
import type { AppState } from '../domain/types';
import { BucketList } from './BucketList';
import { HelpHint } from './HelpHint';
import { LevelBonusField } from './LevelBonusField';
import { NumInput } from './NumInput';

interface DamageBonusesPanelProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

const IRONMAN_DEFAULT_SKILL_BADGES: Record<string, string> = {
  'skill-combat-orders': 'Ironman default',
  'skill-holy-shield': 'Ironman default',
};

export function DamageBonusesPanel({ state, setState }: DamageBonusesPanelProps) {
  const { bonuses } = state;
  const updateBonuses = (patch: Partial<AppState['bonuses']>) => {
    setState((prev) => ({ ...prev, bonuses: { ...prev.bonuses, ...patch } }));
  };

  return (
    <>
      <section
        className="my-character-optional-heading"
        aria-label="Optional damage bonuses"
      >
        <div className="card-title">
          <h2>Damage bonuses</h2>
          <span className="badge">Optional</span>
          <HelpHint text="These inputs are optional and required only for Calculate DPM (automatic DPM in Farming and Boss). Manual DPM input, SCS range estimates, and SCS Market do not use these damage bonuses." />
        </div>
        <p>
          Optional — required only for Calculate DPM. Skip these when using
          manual DPM input or SCS range tools.
        </p>
      </section>

      <div className="bonus-columns">
        <div className="bonus-column bonus-column-left">
        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Hyper 1</h2>
              <HelpHint text="MT Reinforce boosts the MT signature skill in Farming. Spread adds +1 MT target per level (base 6, max Lv 2 = 8). ST Reinforce boosts the ST signature skill in the Boss Calculator. They do not apply to other skills." />
            </div>
          </div>
          <div className="level-bonus-list">
            <LevelBonusField
              label="MT Reinforce"
              ariaLabel="Hyper 1 MT Reinforce level"
              level={bonuses.hyper1MtReinforceLevel}
              maxPercentAt10={HYPER1_MAX_REINFORCE}
              onChange={(level) => updateBonuses({ hyper1MtReinforceLevel: level })}
            />
            <LevelBonusField
              label="Spread"
              ariaLabel="Hyper 1 Spread level"
              level={bonuses.hyper1SpreadLevel}
              maxLevel={HYPER1_SPREAD_MAX_LEVEL}
              formatValue={(level) => `${mtSignatureTargets(level)} targets`}
              onChange={(level) => updateBonuses({ hyper1SpreadLevel: level })}
            />
            <LevelBonusField
              label="ST Reinforce"
              ariaLabel="Hyper 1 ST Reinforce level"
              level={bonuses.hyper1StReinforceLevel}
              maxPercentAt10={HYPER1_MAX_REINFORCE}
              onChange={(level) => updateBonuses({ hyper1StReinforceLevel: level })}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Hyper 2</h2>
              <HelpHint text="Reinforce boosts Final Damage for all skills. Bossrush boosts Boss Damage in the Boss Calculator only." />
            </div>
          </div>
          <div className="level-bonus-list">
            <LevelBonusField
              label="Reinforce"
              ariaLabel="Hyper 2 Reinforce level"
              level={bonuses.hyper2FinalDamageLevel}
              maxPercentAt10={HYPER2_MAX_FD}
              onChange={(level) => updateBonuses({ hyper2FinalDamageLevel: level })}
            />
            <LevelBonusField
              label="Bossrush"
              ariaLabel="Hyper 2 Bossrush level"
              level={bonuses.hyper2BossDamageLevel}
              maxPercentAt10={HYPER2_BOSS_DAMAGE_MAX}
              onChange={(level) => updateBonuses({ hyper2BossDamageLevel: level })}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Hyper 3</h2>
              <HelpHint text="Extra Lines adds separate damage lines to active skills except the Hyper 3 FMA itself, scaling to 20% at Lv 10. Final Damage applies to active skills except the FMA, scaling to 10% at Lv 10. Hyper 3 also provides the FMA skill." />
            </div>
          </div>
          <div className="level-bonus-list">
            <LevelBonusField
              label="Extra Lines"
              ariaLabel="Hyper 3 Extra Lines level"
              level={bonuses.hyper3ExtraLinesLevel}
              maxPercentAt10={HYPER3_EXTRA_LINES_MAX}
              onChange={(level) => updateBonuses({ hyper3ExtraLinesLevel: level })}
            />
            <LevelBonusField
              label="Final Damage"
              ariaLabel="Hyper 3 Final Damage level"
              level={bonuses.hyper3FinalDamageLevel}
              maxPercentAt10={HYPER3_MAX_FD}
              onChange={(level) => updateBonuses({ hyper3FinalDamageLevel: level })}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Hyper Stat</h2>
              <HelpHint text="Final Damage applies to all skills. Normal Damage is used in Farming; Boss Damage is used in the Boss Calculator. Each scales linearly to 10% at Lv 10." />
            </div>
          </div>
          <div className="level-bonus-list">
            <LevelBonusField
              label="Final Damage"
              ariaLabel="Hyper Stat Final Damage level"
              level={bonuses.hyperStatFinalDamageLevel}
              maxPercentAt10={HYPER_STAT_MAX_FD}
              onChange={(level) => updateBonuses({ hyperStatFinalDamageLevel: level })}
            />
            <LevelBonusField
              label="Normal Damage"
              ariaLabel="Hyper Stat Normal Damage level"
              level={bonuses.hyperStatNormalDamageLevel}
              maxPercentAt10={HYPER_STAT_MAX_TARGET_DAMAGE}
              onChange={(level) => updateBonuses({ hyperStatNormalDamageLevel: level })}
            />
            <LevelBonusField
              label="Boss Damage"
              ariaLabel="Hyper Stat Boss Damage level"
              level={bonuses.hyperStatBossDamageLevel}
              maxPercentAt10={HYPER_STAT_MAX_TARGET_DAMAGE}
              onChange={(level) => updateBonuses({ hyperStatBossDamageLevel: level })}
            />
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Legion bonuses</h2>
              <HelpHint text="Wild Hunter Legion bonus gives +1% Final Damage per level, up to Lv 5 (+5%). It is added to the main Final Damage % pool alongside Hyper 2 Reinforce, Hyper Stat Final Damage, Guild Final Damage, Gear Final Damage, and other global FD sources — it is not a separate multiplier. Legion bonuses scale linearly to max at Lv 5 except Dawn Warrior HP, which uses a non-linear curve. This calculator currently models Wild Hunter Final Damage only." />
            </div>
          </div>
          <div className="level-bonus-list">
            <LevelBonusField
              label="Wild Hunter Final Damage"
              ariaLabel="Wild Hunter Legion Final Damage level"
              level={bonuses.legionWildHunterFinalDamageLevel}
              maxLevel={LEGION_MAX_LEVEL}
              maxPercentAtMax={LEGION_WILD_HUNTER_MAX_FD}
              onChange={(level) =>
                updateBonuses({ legionWildHunterFinalDamageLevel: level })
              }
            />
          </div>
        </section>
      </div>

      <div className="bonus-column bonus-column-right">
        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Buffs &amp; passives</h2>
              <HelpHint text="Kuro's Blessing is always active for every player (+5% Boss Damage). Soul Splitter is a buff active for Ironman players and for Shade party members (+10% Boss Damage); uncheck if you are a regular player and your party has no Shade. Boss Damage applies in the Boss Calculator only, not Normal Damage in Farming." />
            </div>
            <span className="badge">Boss Damage</span>
          </div>
          <div className="guild-skill-list">
            <div className="guild-skill-row kuros-blessing-row">
              <span>Kuro&apos;s Blessing (all players)</span>
              <strong>+{KUROS_BLESSING_BOSS_DAMAGE}%</strong>
            </div>
            <label className="guild-skill-row kuros-blessing-row soul-splitter-row">
              <span className="soul-splitter-label">
                <input
                  type="checkbox"
                  checked={bonuses.hasSoulSplitter}
                  aria-label="Soul Splitter buff"
                  onChange={(event) =>
                    updateBonuses({ hasSoulSplitter: event.target.checked })
                  }
                />
                <span>
                  Soul Splitter <small>(Ironman or Shade party)</small>
                </span>
              </span>
              <strong>+{SOUL_SPLITTER_BOSS_DAMAGE}%</strong>
            </label>
          </div>
          <p className="field-note">
            Soul Splitter is on by default. Uncheck if you are a regular player and
            your party has no Shade.
          </p>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Guild skill</h2>
              <HelpHint text="Enter the guild skill bonuses you have for each damage type." />
            </div>
          </div>
          <div className="guild-skill-list">
            <label className="guild-skill-row">
              <span>Final Damage</span>
              <div className="input-with-suffix">
                <NumInput
                  value={bonuses.guildFinalDamage}
                  min={0}
                  step="any"
                  aria-label="Guild skill final damage percent"
                  onValueChange={(value) => updateBonuses({ guildFinalDamage: value })}
                />
                <span>%</span>
              </div>
            </label>
            <label className="guild-skill-row">
              <span>Normal Damage</span>
              <div className="input-with-suffix">
                <NumInput
                  value={bonuses.guildNormalDamage}
                  min={0}
                  step="any"
                  aria-label="Guild skill normal damage percent"
                  onValueChange={(value) => updateBonuses({ guildNormalDamage: value })}
                />
                <span>%</span>
              </div>
            </label>
            <label className="guild-skill-row">
              <span>Boss Damage</span>
              <div className="input-with-suffix">
                <NumInput
                  value={bonuses.guildBossDamage}
                  min={0}
                  step="any"
                  aria-label="Guild skill boss damage percent"
                  onValueChange={(value) => updateBonuses({ guildBossDamage: value })}
                />
                <span>%</span>
              </div>
            </label>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Skill multipliers</h2>
              <HelpHint text="Enter class skills/passives and attack-time effects here. Global Final Damage passives/buffs (Combat Orders, Soul Link, Cross Surge, Elemental Drain, OOPArts Code, Hidden Peace, or a row named Final Damage) are added to the main additive Final Damage pool under the hood. Other rows multiply final damage independently as 1 + value/100: 50% = ×1.50, 5% = ×1.05, and both together = ×1.575. Dedicated riders such as Holy Shield, Dagger Mastery, Shadow Partner/Mirror Image clones, or True Sight multiply separately. Check Boss only for single-target/bossing effects that should be ignored in Farming." />
            </div>
            <span className="badge">Multiplicative</span>
          </div>
          <p className="field-note skill-multiplier-note">
            Recognized global Final Damage passives (e.g. Combat Orders, Soul
            Link, Cross Surge) are added to the additive Final Damage pool; other
            rows multiply independently. Enter bonus %: 50% = ×1.50, 5% = ×1.05.
            Check Boss only for ST/boss-only effects; those are ignored in
            Farming. <strong>Combat Orders and Holy Shield are on by default
            for Ironman players.</strong>
          </p>
          <BucketList
            buckets={bonuses.skillMultipliers}
            onChange={(skillMultipliers) =>
              updateBonuses({ skillMultipliers })
            }
            addLabel="Add skill multiplier"
            newRowName="Skill / passive"
            ariaLabelPrefix="Skill multiplier"
            namePlaceholder="Skill or passive name"
            bucketBadges={IRONMAN_DEFAULT_SKILL_BADGES}
            showBossOnlyToggle
          />
        </section>

        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <h2>Gear</h2>
              <HelpHint text="Add damage bonuses from your gear, set effects, titles, or event items." />
            </div>
          </div>
          <div className="bucket-groups">
            <div className="bucket-group">
              <h3 className="bucket-group-title">Normal Damage</h3>
              <p className="bucket-group-example">Example: Hyperburn title</p>
              <BucketList
                buckets={bonuses.gearNormalDamage}
                onChange={(gearNormalDamage) => updateBonuses({ gearNormalDamage })}
                addLabel="Add normal damage"
                newRowName=""
                ariaLabelPrefix="Gear normal damage"
              />
            </div>
            <div className="bucket-group">
              <h3 className="bucket-group-title">Boss Damage</h3>
              <p className="bucket-group-example">Example: Go West pocket item, Empress weapon</p>
              <BucketList
                buckets={bonuses.gearBossDamage}
                onChange={(gearBossDamage) => updateBonuses({ gearBossDamage })}
                addLabel="Add boss damage"
                newRowName=""
                ariaLabelPrefix="Gear boss damage"
              />
            </div>
            <div className="bucket-group">
              <h3 className="bucket-group-title">Final Damage</h3>
              <p className="bucket-group-example">Example: Hyperburn title, Empress weapon</p>
              <BucketList
                buckets={bonuses.gearFinalDamage}
                onChange={(gearFinalDamage) => updateBonuses({ gearFinalDamage })}
                addLabel="Add final damage"
                newRowName=""
                ariaLabelPrefix="Gear final damage"
              />
            </div>
          </div>
        </section>
        </div>
      </div>
    </>
  );
}
