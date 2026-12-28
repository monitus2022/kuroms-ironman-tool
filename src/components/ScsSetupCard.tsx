import { formatPp, type ScsTabModel } from './useScsTabModel';
import type { ScsTier } from '../domain/types';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import { formatNumber } from '../format';

export function ScsSetupCard({ model }: { model: ScsTabModel }) {
  const {
    character,
    scs,
    watkMultiplier,
    hasRangeStats,
    tierConfig,
    farmingPpHour,
    farmingRateLabel,
    budget,
    updateScs,
    updateCharacter,
  } = model;

  return (
      <section className="card">
        <div className="card-header">
          <div className="card-title">
            <h2>SCS Optimizer</h2>
            <HelpHint text="Superior Chaos Scrolls roll +10 to +20 main stat and +5 to +10 Watt, each equally likely (11 × 6 = 66 outcomes per roll). Tiers have the same roll ranges and only differ in PP costs. The optimizer uses your saved My Character stats and Weapon attack multiplier." />
          </div>
          <span className="badge">Superior Chaos Scroll</span>
        </div>

        <div className="scs-input-grid">
          <label className="field">
            <span>SCS tier</span>
            <select
              value={scs.tier}
              onChange={(event) =>
                updateScs({ tier: Number(event.target.value) as ScsTier })
              }
            >
              {([1, 2, 3, 4, 5, 6] as ScsTier[]).map((tier) => (
                <option key={tier} value={tier}>
                  SCS {tier}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Scroll slots to fill</span>
            <NumInput
              value={scs.slots}
              min={0}
              step={1}
              onValueChange={(value) => updateScs({ slots: value })}
            />
          </label>
          <div className="field scs-budget-field">
            <span className="field-label">Budget source &amp; amount</span>
            <div
              className="dpm-mode-options"
              role="group"
              aria-label="Budget source mode"
            >
              <button
                type="button"
                className={
                  scs.budgetMode === 'pp'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={scs.budgetMode === 'pp'}
                onClick={() => updateScs({ budgetMode: 'pp' })}
              >
                PP budget
              </button>
              <button
                type="button"
                className={
                  scs.budgetMode === 'hours'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={scs.budgetMode === 'hours'}
                onClick={() => updateScs({ budgetMode: 'hours' })}
              >
                Farming hours
              </button>
            </div>
            <label className="field scs-budget-value-field">
              <span>
                {scs.budgetMode === 'hours'
                  ? 'Farming hours available'
                  : 'PP budget available'}
              </span>
              {scs.budgetMode === 'hours' ? (
                <NumInput
                  value={scs.budgetHours}
                  min={0}
                  step="any"
                  placeholder="e.g. 2"
                  aria-label="Farming hours available"
                  onValueChange={(value) => updateScs({ budgetHours: value })}
                />
              ) : (
                <NumInput
                  value={scs.budget}
                  min={0}
                  step="any"
                  placeholder="e.g. 1000000"
                  aria-label="PP budget available"
                  onValueChange={(value) => updateScs({ budget: value })}
                />
              )}
            </label>
            <small className="field-note">
              {scs.budgetMode === 'hours'
                ? farmingPpHour > 0
                  ? `× ${formatNumber(farmingPpHour, 2)} PP/hour (${farmingRateLabel}) = ${formatPp(budget)} available budget`
                  : 'Saved Farming Calculator PP/hour is unavailable'
                : `Budget available: ${budget > 0 ? formatPp(budget) : '—'}`}
            </small>
          </div>
          <div className="field scs-watk-field">
            <span className="field-label">
              Weapon attack buffs
              <HelpHint text="Same Watt buff checkboxes as My Character; edits here and on My Character stay in sync. Echo of Hero (+4%, all jobs), Call of the Wild (+10%, Wild Hunter and Ironman), and Empress's Prayer (+4%, Dawn Warrior and Ironman). Echo of Hero and Call of the Wild share one buff slot, so if both are checked only Call of the Wild applies. Empress's Prayer stacks multiplicatively with the active slot buff. The resulting multiplier applies to Power off-hand Watt exclusions and SCS attack gains. Ironman default: Call of the Wild × Empress's Prayer = 1.144." />
            </span>
            <div className="scs-watk-body">
              <div className="stat-box scs-readonly-box scs-watk-multiplier">
                <span>Weapon attack multiplier</span>
                <strong>×{formatNumber(watkMultiplier, 3)}</strong>
                <small className="stat-sub">shared with My Character</small>
              </div>
              <div className="watk-buff-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasEchoOfHero}
                    onChange={(event) =>
                      updateCharacter({ hasEchoOfHero: event.target.checked })
                    }
                  />
                  <span>Echo of Hero (+4%, all jobs)</span>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasCallOfTheWild}
                    onChange={(event) =>
                      updateCharacter({
                        hasCallOfTheWild: event.target.checked,
                      })
                    }
                  />
                  <span>Call of the Wild (+10%, Wild Hunter &amp; Ironman)</span>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasEmpressPrayer}
                    onChange={(event) =>
                      updateCharacter({
                        hasEmpressPrayer: event.target.checked,
                      })
                    }
                  />
                  <span>Empress&apos;s Prayer (+4%, Dawn Warrior &amp; Ironman)</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="scs-tier-costs">
          <div className="stat-box">
            <span>Generate new scroll</span>
            <strong>{formatPp(tierConfig.generatePp)}</strong>
          </div>
          <div className="stat-box">
            <span>Reroll</span>
            <strong>{formatPp(tierConfig.rerollPp)}</strong>
          </div>
          <div className="stat-box">
            <span>Take out scroll</span>
            <strong>{formatPp(tierConfig.takeoutPp)}</strong>
          </div>
        </div>

        {!hasRangeStats && (
          <p className="special-rule scs-character-reminder">
            Please input your character stats and Weapon attack in My Character first so SCS
            range increase calculations are meaningful.
          </p>
        )}
      </section>
  );
}
