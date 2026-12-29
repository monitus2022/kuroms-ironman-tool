import type { Dispatch, SetStateAction } from 'react';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import { ScsMarketComparisonCard } from './ScsMarketComparisonCard';
import { useScsTabModel } from './useScsTabModel';

interface ForRegularsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  mode: SiteMode;
}

export function ForRegularsTab({ state, setState, mode }: ForRegularsTabProps) {
  const model = useScsTabModel({ state, setState });
  const isRegular = mode === 'regular';

  return (
    <div className="tab-content for-regulars-tab">
      <div className="for-regulars-heading">
        <h2>{isRegular ? 'SCS Market Comparison' : 'For Regulars'}</h2>
        <p>
          {isRegular
            ? 'Compare regular-server Superior Chaos Scroll prices with self-generation cost.'
            : 'For regular servers where Superior Chaos Scrolls are tradeable — compare market prices with self-generation cost.'}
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
