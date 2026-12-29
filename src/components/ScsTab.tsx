import { CharacterOnboardingCard } from './CharacterOnboardingCard';
import { ScsDeepDiveView } from './ScsDeepDiveView';
import { ScsQuickRangeCard } from './ScsQuickRangeCard';
import { ScsResultsView } from './ScsResultsView';
import { ScsSetupCard } from './ScsSetupCard';
import { ScsStep } from './ScsStep';
import { StatWatkRatioCard } from './StatWatkRatioCard';
import { useScsTabModel } from './useScsTabModel';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import type { Dispatch, SetStateAction } from 'react';

interface ScsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  manualOnly?: boolean;
  mode?: SiteMode;
}

export function ScsTab({
  state,
  setState,
  manualOnly = false,
  mode,
}: ScsTabProps) {
  const effectiveMode: SiteMode = mode ?? (manualOnly ? 'regular' : 'ironman');
  const model = useScsTabModel({ state, setState, mode: effectiveMode });
  const { scsSubTab, setScsSubTab, mainStatLabel, watkStatReference } = model;
  const characterSetupComplete = state.character.setupComplete;
  const deepDiveOpen = scsSubTab === 'deepDive';
  const toggleDeepDive = () => {
    const next = deepDiveOpen ? 'results' : 'deepDive';
    setScsSubTab(next);
    if (next === 'deepDive') {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document
            .getElementById('scs-deepdive-panel')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    }
  };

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
        description="Choose the SCS tier you are generating, how many scroll slots you want to fill, and your maximum PP budget. The Watt-to-stat reference shows how this character values SCS Watt versus main stat, and the Quick Roll Calculator previews one stat/Watt roll's range increase and expected PP for this roll or better. Weapon attack buffs follow the saved job, mode, and party buff options in My Character."
        helpText="Superior Chaos Scrolls roll +10 to +20 main stat and +5 to +10 Watt, each equally likely (11 × 6 = 66 outcomes per roll). Tiers have the same roll ranges and only differ in PP costs. The optimizer uses your saved My Character stats and Weapon attack multiplier. The Watt-to-stat reference uses your saved character's current stats, weapon multiplier, effective mastery, secondary stats, and active Watt buff multiplier. The Quick Roll Calculator applies one chosen roll to your saved character and shows expected self-generation PP for that roll or better using this tier and slot count."
      >
        <div className="scs-step-two-col scs-step-1-grid">
          <div className="scs-step-1-side">
            <ScsSetupCard model={model} />
            <StatWatkRatioCard
              mainStatLabel={mainStatLabel}
              reference={watkStatReference}
            />
          </div>
          <ScsQuickRangeCard model={model} />
        </div>
      </ScsStep>

      <ScsResultsView model={model} manualOnly={manualOnly} />

      <div
        className="scs-deepdive-bottom-toggle"
        aria-label="Deep Dive advanced tools"
      >
        <div>
          <strong>Deep Dive</strong>
          <span>
            Advanced outcome explorer, threshold lab, simulation &amp; policy explorer
          </span>
        </div>
        <button
          type="button"
          className="secondary-button scs-deepdive-toggle-button"
          aria-expanded={deepDiveOpen}
          aria-controls="scs-deepdive-panel"
          onClick={toggleDeepDive}
        >
          {deepDiveOpen ? 'Hide Deep Dive' : 'Show Deep Dive'}
        </button>
      </div>

      {deepDiveOpen && (
        <div id="scs-deepdive-panel" className="scs-deepdive-panel">
          <ScsDeepDiveView model={model} />
        </div>
      )}
    </div>
  );
}
