import type { Num } from '../domain/types';
import { MAX_LEVEL, linearLevelPercent, linearLevelValue } from '../domain/calculator';
import { formatNumber } from '../format';
import { NumInput } from './NumInput';

interface LevelBonusFieldProps {
  label: string;
  level: Num;
  maxPercentAt10?: number;
  maxPercentAtMax?: number;
  maxLevel?: number;
  ariaLabel?: string;
  formatValue?: (level: Num) => string;
  onChange: (level: Num) => void;
}

export function LevelBonusField({
  label,
  level,
  maxPercentAt10 = 0,
  maxPercentAtMax,
  maxLevel = MAX_LEVEL,
  ariaLabel,
  formatValue,
  onChange,
}: LevelBonusFieldProps) {
  const displayValue = formatValue
    ? formatValue(level)
    : `${formatNumber(
        maxPercentAtMax !== undefined
          ? linearLevelValue(level, maxLevel, maxPercentAtMax)
          : linearLevelPercent(level, maxPercentAt10),
        2,
      )}%`;

  return (
    <div className="level-bonus-row">
      <div className="level-bonus-label">
        <strong>{label}</strong>
      </div>
      <label className="level-bonus-input">
        <span>Lv</span>
        <NumInput
          value={level}
          min={0}
          max={maxLevel}
          step={1}
          aria-label={ariaLabel ?? `${label} level`}
          onValueChange={(value) => {
            if (value === '') {
              onChange('');
              return;
            }
            onChange(Math.min(maxLevel, Math.max(0, value)));
          }}
        />
      </label>
      <output className="level-bonus-value">{displayValue}</output>
    </div>
  );
}
