import { CharacterOnboardingCard } from './CharacterOnboardingCard';
import { ScsDeepDiveView } from './ScsDeepDiveView';
import { ScsResultsView } from './ScsResultsView';
import { ScsSetupCard } from './ScsSetupCard';
import { ScsStep } from './ScsStep';
import { StatWatkRatioCard } from './StatWatkRatioCard';
import { useScsTabModel } from './useScsTabModel';
import type { AppState } from '../domain/types';
import type { Dispatch, SetStateAction } from 'react';

interface ScsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export function ScsTab({ state, setState }: ScsTabProps) {
  const model = useScsTabModel({ state, setState });
  const { scsSubTab, setScsSubTab, mainStatLabel, watkStatReference } = model;
  const characterSetupComplete = state.character.setupComplete;

  return (
    <div className="tab-content scs-tab">
      <div className="scs-page-heading">
        <div>
          <h2>SCS Optimizer</h2>
          <p>
            Follow the numbered rows to plan SCS generation, choose a path, and
            review the scroll outcome and progression impact.
          </p>
        </div>
      </div>

      {!characterSetupComplete && (
        <ScsStep
          step={0}
          title="Enter character info"
          description="Enter your final in-game panel values once. This step disappears after saving; edit them later in My Character."
        >
          <CharacterOnboardingCard
            state={state}
            setState={setState}
            badgeLabel="Required for SCS"
          />
        </ScsStep>
      )}

      <ScsStep
        step={1}
        title="Enter SCS tier, slots to fill, and PP budget"
        description="Choose the SCS tier you are generating, how many scroll slots you want to fill, and your maximum PP budget. The Watt-to-stat reference shows how this character values SCS Watt versus main stat."
        helpText="Superior Chaos Scrolls roll +10 to +20 main stat and +5 to +10 Watt, each equally likely (11 × 6 = 66 outcomes per roll). Tiers have the same roll ranges and only differ in PP costs. The optimizer uses your saved My Character stats and Weapon attack multiplier. The Watt-to-stat reference uses your saved character's current stats, weapon multiplier, effective mastery, secondary stats, and active Watt buff multiplier."
      >
        <div className="scs-step-two-col scs-step-1-grid">
          <ScsSetupCard model={model} />
          <StatWatkRatioCard
            mainStatLabel={mainStatLabel}
            reference={watkStatReference}
          />
        </div>
      </ScsStep>

      <div className="scs-subtabs" role="tablist" aria-label="SCS Optimizer view">
        <button
          type="button"
          role="tab"
          aria-selected={scsSubTab === 'results'}
          className={`scs-subtab${scsSubTab === 'results' ? ' active' : ''}`}
          onClick={() => setScsSubTab('results')}
        >
          <strong>Results</strong>
          <span className="scs-subtab-subtitle">
            Guided steps 2–4
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={scsSubTab === 'deepDive'}
          className={`scs-subtab${scsSubTab === 'deepDive' ? ' active' : ''}`}
          onClick={() => setScsSubTab('deepDive')}
        >
          <strong>Deep Dive</strong>
          <span className="scs-subtab-subtitle">
            Roll checker, advisor, thresholds &amp; simulation
          </span>
        </button>
      </div>

      {scsSubTab === 'results' ? (
        <ScsResultsView model={model} />
      ) : (
        <ScsDeepDiveView model={model} />
      )}
    </div>
  );
}
