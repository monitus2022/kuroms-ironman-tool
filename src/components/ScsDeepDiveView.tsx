import type { ScsTabModel } from './useScsTabModel';
import { RollCheckerCard } from './RollCheckerCard';
import { ScsBudgetAdvisorCard } from './ScsBudgetAdvisorCard';
import { ScsSimulationCard } from './ScsSimulationCard';
import { ScsOutcomesCard } from './ScsOutcomesCard';
import { ScsCompareThresholdsCard } from './ScsCompareThresholdsCard';
import { ScsActiveThresholdsCard } from './ScsActiveThresholdsCard';
import { ScsValueThresholdOptionsCard } from './ScsValueThresholdOptionsCard';

export function ScsDeepDiveView({ model }: { model: ScsTabModel }) {
  const {
    scs,
    gridNotice,
    setGridNotice,
    metric,
    metricLabel,
    metricTitle,
    attackLabel,
    maxPercentHelp,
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
    impactPolicyConfig,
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
      <div className="scs-deepdive-heading">
        <h2>Deep Dive</h2>
        <p>
          Advanced threshold research. Most players should use the guided Steps
          1–4 above; use <strong>View progression impact</strong> in the
          threshold tools below to pin a custom policy to Step 4.
        </p>
      </div>

      <RollCheckerCard
        mainStatLabel={mainStatLabel}
        metricLabel={metricLabel}
        metricTitle={metricTitle}
        attackLabel={attackLabel}
        checkedAttribute={rollCheckAttribute}
        checkedAttack={rollCheckAttack}
        hasRangeStats={hasRangeStats}
        policyLabel={impactPolicyConfig.label}
        policyTone={impactPolicyConfig.tone}
        policyAvailable={impactPolicyConfig.available}
        policyAccepts={rollCheckPolicyAccepts}
        rank={rollCheckRank}
        rangeGain={rollCheckGain.rangeGain}
        rangeGainPercent={rollCheckGain.rangeGainPercent}
        percentOfMax={rollCheckPercentOfMax}
        perfectRangeGain={maxRangeGain}
        onChange={(patch) => updateScs(patch)}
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

      <section className="scs-deepdive-group" aria-label="Outcome Explorer">
        <div className="scs-deepdive-group-heading">
          <h3>Outcome Explorer</h3>
          <p>
            Explore all 66 outcomes and toggle rank, value, and % of max markers.
            Active Thresholds only control the colored markers on Scroll Outcomes.
          </p>
        </div>
        <div className="scs-outcome-explorer-grid">
          <ScsOutcomesCard model={model} />
          <ScsActiveThresholdsCard model={model} />
        </div>
      </section>

      <section className="scs-deepdive-group" aria-label="Threshold Lab">
        <div className="scs-deepdive-group-heading">
          <h3>Threshold Lab</h3>
          <p>
            Compare two acceptance policies or simulate PP cost and completion
            outcomes. Each tool uses its own selected policy; use View progression
            impact to pin a policy to Step 4.
          </p>
        </div>
        <div className="scs-threshold-lab-grid">
          <ScsCompareThresholdsCard model={model} />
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
            metric={metric}
          />
        </div>
      </section>

      <ScsValueThresholdOptionsCard model={model} />

      <details className="card collapsible scs-advanced-policy-collapsible">
        <summary>
          <span>
            <strong>Advanced Policy Explorer</strong>
            <small>
              Optional: Min-Max chase, confidence budgets, and threshold
              recommendations
            </small>
          </span>
          <span className="badge">Optional</span>
        </summary>
        <div className="collapsible-body">
          <ScsBudgetAdvisorCard
            scs={scs}
            tier={scs.tier}
            slots={slots}
            effectiveBudget={budget}
            farmingPpHour={farmingPpHour}
            farmingRateLabel={farmingRateLabel}
            hasRangeStats={hasRangeStats}
            mainStatLabel={mainStatLabel}
            metricLabel={metricLabel}
            metricTitle={metricTitle}
            attackLabel={attackLabel}
            maxPercentHelp={maxPercentHelp}
            outcomes={rankedOutcomes}
            candidates={policyCandidates}
            recommendations={advisorRecommendations}
            projectTotalRangeGain={projectAverageRollRange}
            onUpdate={updateScs}
            onViewAcceptedOnGrid={viewAcceptedOnGrid}
          />
        </div>
      </details>
    </>
  );
}
