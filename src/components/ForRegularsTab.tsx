import type { Dispatch, SetStateAction } from 'react';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import { ScsMarketComparisonCard } from './ScsMarketComparisonCard';
import { useScsTabModel } from './useScsTabModel';

interface ForRegularsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  mode?: SiteMode;
}

export function ForRegularsTab({
  state,
  setState,
  mode = 'regular',
}: ForRegularsTabProps) {
  const model = useScsTabModel({ state, setState, mode });

  return (
    <div className="tab-content for-regulars-tab">
      <div className="for-regulars-heading">
        <h2>SCS Market Comparison</h2>
        <p>
          Compare Superior Chaos Scroll market prices with self-generation cost.
        </p>
      </div>
      <ScsMarketComparisonCard
        scs={model.scs}
        slots={model.slots}
        mainStatLabel={model.mainStatLabel}
        metricLabel={model.metricLabel}
        attackLabel={model.attackLabel}
        outcomes={model.rankedOutcomes}
        hasRangeStats={model.hasRangeStats}
        farmingPpHour={model.farmingPpHour}
        farmingRateLabel={model.farmingRateLabel}
        onUpdate={model.updateScs}
      />
    </div>
  );
}
