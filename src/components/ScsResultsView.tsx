import type { ScsTabModel } from './useScsTabModel';
import { ScsBatchPlannerCard } from './ScsBatchPlannerCard';
import { ScsOutcomesCard } from './ScsOutcomesCard';
import { ScsPathSelectorCard } from './ScsPathSelectorCard';
import { ScsProgressionImpactCard } from './ScsProgressionImpactCard';
import { ScsStep } from './ScsStep';

export function ScsResultsView({
  model,
  manualOnly = false,
}: {
  model: ScsTabModel;
  manualOnly?: boolean;
}) {
  const {
    state,
    scs,
    openDeepDive,
    pinnedImpactSource,
    hasRangeStats,
    slots,
    budget,
    rankedOutcomes,
    updateScs,
    mainStatLabel,
    metricLabel,
    metricTitle,
    attackLabel,
    supportsDpmImpact,
    projectAverageRollRange,
    impactPolicyConfig,
    clearPinnedImpactPolicy,
  } = model;

  return (
    <>
      <ScsStep
        step={2}
        title="Select path: Loose vs Strict"
        description="Choose how the generator filters SCS: Loose (default) or Strict."
        helpText={`Loose (Top N by ${metricLabel} gain) keeps the best combinations for your saved character, derives the generator floor from their lowest main stat and ${attackLabel}, and leaves by-products to be discarded by hand. Strict threshold scrolls every generated scroll passing a rectangular min main stat / ${attackLabel} filter, which can exclude comparable off-corner rolls such as 20/9 under a 16/10 filter.`}
      >
        <ScsPathSelectorCard
          scs={scs}
          metricLabel={metricLabel}
          attackLabel={attackLabel}
          onUpdate={updateScs}
        />
      </ScsStep>

      <ScsStep
        step={3}
        title="Review the scroll matrix and planner outcome"
        description="Review the scroll outcome matrix on the left and the batch planner outcome on the right."
      >
        <div className="scs-step-3-grid">
          <ScsOutcomesCard model={model} variant="results" />
          <ScsBatchPlannerCard
            scs={scs}
            tier={scs.tier}
            slots={slots}
            budget={budget}
            hasRangeStats={hasRangeStats}
            mainStatLabel={mainStatLabel}
            attackLabel={attackLabel}
            metricLabel={metricLabel}
            metricTitle={metricTitle}
            outcomes={rankedOutcomes}
            projectTotalRangeGain={projectAverageRollRange}
            onUpdate={updateScs}
          />
        </div>
      </ScsStep>

      <ScsStep
        step={4}
        title="Review progression impact"
        description={
          !supportsDpmImpact
            ? `See how the current planner policy changes estimated ${metricLabel}. Farming and boss DPM impact are unavailable for Magician until the full Magician damage formula is supported.`
            : manualOnly
              ? `See how the current planner policy changes estimated ${metricLabel}. Farming and boss impact are unavailable in Regular mode because Farming uses manual DPM/KPM only and Boss Calculator is hidden.`
              : `See how the current planner policy changes estimated ${metricLabel}, farming rates, boss kill time, and farming payback.`
        }
      >
        <ScsProgressionImpactCard
          state={state}
          slots={slots}
          mainStatLabel={mainStatLabel}
          metricLabel={metricLabel}
          attackLabel={attackLabel}
          hasRangeStats={hasRangeStats}
          policy={impactPolicyConfig}
          manualOnly={manualOnly}
          onClearPin={pinnedImpactSource ? clearPinnedImpactPolicy : undefined}
          onOpenDeepDive={openDeepDive}
        />
      </ScsStep>
    </>
  );
}
