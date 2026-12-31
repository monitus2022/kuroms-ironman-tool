import type { ScsState } from '../domain/types';

interface ScsPathSelectorCardProps {
  scs: ScsState;
  metricLabel: string;
  attackLabel: string;
  onUpdate: (patch: Partial<ScsState>) => void;
}

export function ScsPathSelectorCard({
  scs,
  metricLabel,
  attackLabel,
  onUpdate,
}: ScsPathSelectorCardProps) {
  const mode = scs.batchMode === 'threshold' ? 'threshold' : 'rank';

  return (
    <section className="card scs-path-card">
      <div className="scs-path-options" role="group" aria-label="Batch SCS path">
        <button
          type="button"
          className={`scs-path-option${mode === 'rank' ? ' active' : ''}`}
          aria-pressed={mode === 'rank'}
          onClick={() => onUpdate({ batchMode: 'rank' })}
        >
          <span className="scs-path-option-title">
            Loose · Top N by {metricLabel} gain
            <span className="badge">Default</span>
          </span>
          <span className="scs-path-option-desc">
            Keep the best rolls for your character; discard by-products manually.
          </span>
        </button>
        <button
          type="button"
          className={`scs-path-option${mode === 'threshold' ? ' active' : ''}`}
          aria-pressed={mode === 'threshold'}
          onClick={() => onUpdate({ batchMode: 'threshold' })}
        >
          <span className="scs-path-option-title">
            Strict · Threshold filter
          </span>
          <span className="scs-path-option-desc">
            Set a rectangular stat/{attackLabel} threshold; scroll every roll that passes.
          </span>
        </button>
      </div>
    </section>
  );
}
