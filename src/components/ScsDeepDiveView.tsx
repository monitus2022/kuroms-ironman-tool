import type { ScsTabModel } from './useScsTabModel';
import { ScsSimulationCard } from './ScsSimulationCard';
import { ScsOutcomesCard } from './ScsOutcomesCard';
import { ScsCompareThresholdsCard } from './ScsCompareThresholdsCard';
import { ScsActiveThresholdsCard } from './ScsActiveThresholdsCard';
import { ScsValueThresholdOptionsCard } from './ScsValueThresholdOptionsCard';

export function ScsDeepDiveView({ model }: { model: ScsTabModel }) {
  const {
    character,
    scs,
    gridNotice,
    setGridNotice,
    classDef,
    weapon,
    baselineRange,
    slots,
    minAttribute,
    minAttack,
    maxPercentThreshold,
    maxPercentAcceptedOutcomeIds,
    budget,
    rankCount,
    updateScs,
    rankAcceptedOutcomeIds,
    valueAcceptedOutcomeIds,
  } = model;

  return (
    <>
      {gridNotice && (
        <div className="scs-grid-notice" role="status">
          <span>
            Showing <strong>{gridNotice.label}</strong> on Scroll Outcomes — only{' '}
            {gridNotice.tone === 'rank'
              ? 'blue rank markers'
              : gridNotice.tone === 'value'
                ? 'green value markers'
                : 'purple % of max markers'}{' '}
            are active. Other marker sets are toggled off; click their legend badges to
            compare.
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Dismiss grid notice"
            onClick={() => setGridNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      <p className="scs-deepdive-context-note">
        <strong>Active Thresholds</strong> only control the colored markers on Scroll
        Outcomes. Compare Two Thresholds, SCS Simulation, and Progression Impact each use
        their own selected policy.
      </p>
      <div className="scs-outcome-threshold-grid">
      <ScsOutcomesCard model={model} />
      <ScsCompareThresholdsCard model={model} />
      <ScsActiveThresholdsCard model={model} />

        <ScsSimulationCard
          tier={scs.tier}
          slots={slots}
          budget={budget}
          policy={scs.simPolicy}
          onPolicyChange={(simPolicy) => updateScs({ simPolicy })}
          rankCount={rankCount}
          minAttribute={minAttribute}
          minAttack={minAttack}
          rankAcceptedOutcomeIds={rankAcceptedOutcomeIds}
          valueAcceptedOutcomeIds={valueAcceptedOutcomeIds}
          maxPercentThreshold={maxPercentThreshold}
          maxPercentAcceptedOutcomeIds={maxPercentAcceptedOutcomeIds}
          character={character}
          classDef={classDef}
          weapon={weapon}
          baselineRange={baselineRange}
        />
      </div>
      <ScsValueThresholdOptionsCard model={model} />
    </>
  );
}
