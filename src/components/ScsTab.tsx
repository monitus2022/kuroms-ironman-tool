import { ScsDeepDiveView } from './ScsDeepDiveView';
import { ScsResultsView } from './ScsResultsView';
import { ScsSetupCard } from './ScsSetupCard';
import { useScsTabModel } from './useScsTabModel';
import type { AppState } from '../domain/types';
import type { Dispatch, SetStateAction } from 'react';

interface ScsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export function ScsTab({ state, setState }: ScsTabProps) {
  const model = useScsTabModel({ state, setState });
  const { scsSubTab, setScsSubTab } = model;
  return (
    <div className="tab-content scs-tab">
      <ScsSetupCard model={model} />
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
            Quick answer &amp; progression impact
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
            Outcomes, thresholds, compare &amp; simulation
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
