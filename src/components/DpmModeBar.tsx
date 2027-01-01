import type { DpmMode } from '../domain/types';
import { HelpHint } from './HelpHint';

export interface DpmModeChoice<T extends string> {
  value: T;
  label: string;
}

const DEFAULT_DPM_MODE_CHOICES: DpmModeChoice<DpmMode>[] = [
  { value: 'manual', label: 'Let me input my DPM' },
  { value: 'calculate', label: 'Calculate DPM' },
];

interface DpmModeBarProps<T extends string> {
  label: string;
  mode: T;
  helpText: string;
  onChange: (mode: T) => void;
  choices?: DpmModeChoice<T>[];
}

export function DpmModeBar<T extends string>({
  label,
  mode,
  helpText,
  onChange,
  choices,
}: DpmModeBarProps<T>) {
  const options = (choices ?? DEFAULT_DPM_MODE_CHOICES) as DpmModeChoice<T>[];
  return (
    <section className="dpm-mode-bar" aria-label={label}>
      <div className="dpm-mode-heading">
        <span className="dpm-mode-title">{label}</span>
        <HelpHint text={helpText} />
      </div>
      <div className="dpm-mode-options" role="group" aria-label={`${label} source`}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={
              mode === option.value ? 'dpm-mode-button active' : 'dpm-mode-button'
            }
            aria-pressed={mode === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}
