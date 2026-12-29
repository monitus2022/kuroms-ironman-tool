import type { DpmMode } from '../domain/types';
import { HelpHint } from './HelpHint';

interface DpmModeBarProps {
  label: string;
  mode: DpmMode;
  manualOnly?: boolean;
  helpText: string;
  onChange: (mode: DpmMode) => void;
}

export function DpmModeBar({
  label,
  mode,
  manualOnly = false,
  helpText,
  onChange,
}: DpmModeBarProps) {
  return (
    <section className="dpm-mode-bar" aria-label={label}>
      <div className="dpm-mode-heading">
        <span className="dpm-mode-title">{label}</span>
        <HelpHint text={helpText} />
      </div>
      <div className="dpm-mode-options" role="group" aria-label={`${label} DPM source`}>
        {manualOnly ? (
          <span
            className="dpm-mode-button active dpm-mode-manual-only"
            title="Manual DPM only in Regular mode"
          >
            Let me input my DPM
          </span>
        ) : (
          <>
            <button
              type="button"
              className={mode === 'manual' ? 'dpm-mode-button active' : 'dpm-mode-button'}
              aria-pressed={mode === 'manual'}
              onClick={() => onChange('manual')}
            >
              Let me input my DPM
            </button>
            <button
              type="button"
              className={mode === 'calculate' ? 'dpm-mode-button active' : 'dpm-mode-button'}
              aria-pressed={mode === 'calculate'}
              onClick={() => onChange('calculate')}
            >
              Calculate DPM
            </button>
          </>
        )}
      </div>
    </section>
  );
}
