import type { Dispatch, SetStateAction } from 'react';
import type { AppState } from '../domain/types';
import { ScsMarketComparisonCard } from './ScsMarketComparisonCard';
import { useScsTabModel } from './useScsTabModel';

interface ForRegularsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export function ForRegularsTab({ state, setState }: ForRegularsTabProps) {
  const model = useScsTabModel({ state, setState });

  return (
    <div className="tab-content for-regulars-tab">
      <div className="for-regulars-heading">
        <h2>SCS Market Comparison</h2>
        <p>
          Compare regular-server Superior Chaos Scroll prices with
          self-generation cost.
        </p>
      </div>
      <ScsMarketComparisonCard
        scs={model.scs}
        slots={model.slots}
        mainStatLabel={model.mainStatLabel}
        outcomes={model.rankedOutcomes}
        hasRangeStats={model.hasRangeStats}
        farmingPpHour={model.farmingPpHour}
        farmingRateLabel={model.farmingRateLabel}
        onUpdate={model.updateScs}
      />
    </div>
  );
}
