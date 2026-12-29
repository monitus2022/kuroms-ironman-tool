import { formatNumber } from '../format';
import type { ScsTabModel } from './useScsTabModel';
import { HelpHint } from './HelpHint';

export function ScsWatkBuffsCard({ model }: { model: ScsTabModel }) {
  const { character, watkMultiplier, updateCharacter } = model;

  return (
    <section className="card scs-watk-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Weapon Attack Buffs</h2>
          <HelpHint text="Same Watt buff checkboxes as My Character; edits here and on My Character stay in sync. Echo of Hero (+4%, all jobs), Call of the Wild (+10%, Wild Hunter and Ironman), and Empress's Prayer (+4%, Dawn Warrior and Ironman). Echo of Hero and Call of the Wild share one buff slot, so if both are checked only Call of the Wild applies. Empress's Prayer stacks multiplicatively with the active slot buff. The resulting multiplier applies to Power off-hand Watt exclusions and SCS attack gains. Ironman default: Call of the Wild × Empress's Prayer = 1.144." />
        </div>
      </div>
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
                updateCharacter({ hasCallOfTheWild: event.target.checked })
              }
            />
            <span>Call of the Wild (+10%, Wild Hunter &amp; Ironman)</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={character.hasEmpressPrayer}
              onChange={(event) =>
                updateCharacter({ hasEmpressPrayer: event.target.checked })
              }
            />
            <span>Empress&apos;s Prayer (+4%, Dawn Warrior &amp; Ironman)</span>
          </label>
        </div>
      </div>
    </section>
  );
}
