import type { ScsTabModel } from './useScsTabModel';
import { RollCheckerCard } from './RollCheckerCard';
import { ScsBatchPlannerCard } from './ScsBatchPlannerCard';
import { ScsBudgetAdvisorCard } from './ScsBudgetAdvisorCard';
import { ScsOutcomesCard } from './ScsOutcomesCard';
import { ScsMarketComparisonCard } from './ScsMarketComparisonCard';
import { ScsProgressionImpactCard } from './ScsProgressionImpactCard';
import { StatWatkRatioCard } from './StatWatkRatioCard';

export function ScsResultsView({ model }: { model: ScsTabModel }) {
  const {
    state,
    scs,
    setScsSubTab,
    pinnedImpactSource,
    hasRangeStats,
    maxRangeGain,
    slots,
    farmingPpHour,
    farmingRateLabel,
    budget,
    rankedOutcomes,
    updateScs,
    mainStatLabel,
    projectAverageRollRange,
    policyCandidates,
    advisorRecommendations,
    advisorImpactPolicyConfig,
    impactPolicyConfig,
    clearPinnedImpactPolicy,
    openOutcomesTable,
    viewAcceptedOnGrid,
    rollCheckAttribute,
    rollCheckAttack,
    rollCheckGain,
    rollCheckRank,
    rollCheckPolicyAccepts,
    rollCheckPercentOfMax,
    watkStatReference,
  } = model;

  return (
    <>
      <ScsBatchPlannerCard
        scs={scs}
        tier={scs.tier}
        slots={slots}
        budget={budget}
        hasRangeStats={hasRangeStats}
        mainStatLabel={mainStatLabel}
        outcomes={rankedOutcomes}
        projectTotalRangeGain={projectAverageRollRange}
        onUpdate={updateScs}
      />

      <ScsOutcomesCard model={model} variant="results" />

      <div className="scs-quick-tools-grid">
        <RollCheckerCard
          mainStatLabel={mainStatLabel}
          checkedAttribute={rollCheckAttribute}
          checkedAttack={rollCheckAttack}
          hasRangeStats={hasRangeStats}
          policyLabel={advisorImpactPolicyConfig.label}
          policyTone={advisorImpactPolicyConfig.tone}
          policyAvailable={advisorImpactPolicyConfig.available}
          policyAccepts={rollCheckPolicyAccepts}
          rank={rollCheckRank}
          rangeGain={rollCheckGain.rangeGain}
          rangeGainPercent={rollCheckGain.rangeGainPercent}
          percentOfMax={rollCheckPercentOfMax}
          perfectRangeGain={maxRangeGain}
          onOpenOutcomesTable={openOutcomesTable}
          onChange={(patch) => updateScs(patch)}
        />
        <StatWatkRatioCard
          mainStatLabel={mainStatLabel}
          reference={watkStatReference}
        />
      </div>

      <ScsBudgetAdvisorCard
        scs={scs}
        tier={scs.tier}
        slots={slots}
        effectiveBudget={budget}
        farmingPpHour={farmingPpHour}
        farmingRateLabel={farmingRateLabel}
        hasRangeStats={hasRangeStats}
        mainStatLabel={mainStatLabel}
        outcomes={rankedOutcomes}
        candidates={policyCandidates}
        recommendations={advisorRecommendations}
        projectTotalRangeGain={projectAverageRollRange}
        onUpdate={updateScs}
        onViewAcceptedOnGrid={viewAcceptedOnGrid}
      />

      <ScsProgressionImpactCard
        state={state}
        slots={slots}
        mainStatLabel={mainStatLabel}
        hasRangeStats={hasRangeStats}
        policy={impactPolicyConfig}
        onClearPin={
          pinnedImpactSource ? clearPinnedImpactPolicy : undefined
        }
        onOpenDeepDive={() => setScsSubTab('deepDive')}
      />

      <ScsMarketComparisonCard
        scs={scs}
        slots={slots}
        mainStatLabel={mainStatLabel}
        outcomes={rankedOutcomes}
        hasRangeStats={hasRangeStats}
        farmingPpHour={farmingPpHour}
        farmingRateLabel={farmingRateLabel}
        onUpdate={updateScs}
      />

    </>
  );
}
