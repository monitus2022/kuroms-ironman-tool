import type { ScsTabModel } from './useScsTabModel';
import { RollCheckerCard } from './RollCheckerCard';
import { ScsBudgetAdvisorCard } from './ScsBudgetAdvisorCard';
import { ScsSimulationCard } from './ScsSimulationCard';
import { ScsOutcomesCard } from './ScsOutcomesCard';
import { ScsCompareThresholdsCard } from './ScsCompareThresholdsCard';
import { ScsActiveThresholdsCard } from './ScsActiveThresholdsCard';
import { ScsValueThresholdOptionsCard } from './ScsValueThresholdOptionsCard';
import { ScsWatkBuffsCard } from './ScsWatkBuffsCard';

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
    hasRangeStats,
    maxRangeGain,
    farmingPpHour,
    farmingRateLabel,
    rankedOutcomes,
    mainStatLabel,
    projectAverageRollRange,
    policyCandidates,
    advisorRecommendations,
    advisorImpactPolicyConfig,
    openOutcomesTable,
    viewAcceptedOnGrid,
    rollCheckAttribute,
    rollCheckAttack,
    rollCheckGain,
    rollCheckRank,
    rollCheckPolicyAccepts,
    rollCheckPercentOfMax,
  } = model;

  return (
    <>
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
        <ScsWatkBuffsCard model={model} />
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
