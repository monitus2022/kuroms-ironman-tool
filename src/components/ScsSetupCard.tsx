import { formatPp, type ScsTabModel } from './useScsTabModel';
import type { ScsTier } from '../domain/types';
import { NumInput } from './NumInput';

export function ScsSetupCard({ model }: { model: ScsTabModel }) {
  const {
    scs,
    hasRangeStats,
    tierConfig,
    budget,
    updateScs,
  } = model;

  return (
    <section className="card scs-setup-card">
      <div className="scs-input-grid scs-setup-inputs">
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
        <label className="field scs-budget-value-field">
          <span>PP budget available</span>
          <NumInput
            value={scs.budget}
            min={0}
            step="any"
            placeholder="e.g. 1000000"
            aria-label="PP budget available"
            onValueChange={(value) => updateScs({ budget: value })}
          />
          <small className="field-note">
            Budget available: {budget > 0 ? formatPp(budget) : '—'}
          </small>
        </label>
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
