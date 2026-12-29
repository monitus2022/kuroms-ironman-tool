import { useId } from 'react';
import type { Num } from '../domain/types';
import { formatShortNumber } from '../format';
import { NumInput } from './NumInput';

export function ManualDpmField({
  value,
  onValueChange,
}: {
  value: Num;
  onValueChange: (value: Num) => void;
}) {
  const shorthandId = useId();
  const numericValue = typeof value === 'number' ? value : Number(value);
  const hasValue =
    value !== '' && Number.isFinite(numericValue) && numericValue > 0;
  const shorthand = hasValue ? formatShortNumber(numericValue) : null;

  return (
    <label className="field manual-dpm-field">
      <span>Manual DPM (from game)</span>
      <span className="manual-dpm-input-row">
        <NumInput
          aria-label="Manual DPM (from game)"
          aria-describedby={shorthandId}
          value={value}
          min={0}
          step="any"
          placeholder="e.g. 202499258191"
          onValueChange={onValueChange}
        />
        <span
          id={shorthandId}
          className={`manual-dpm-shorthand${hasValue ? '' : ' is-placeholder'}`}
          aria-live="polite"
          title={
            shorthand
              ? `Shorthand value: ${shorthand}`
              : 'Example shorthand: 100b'
          }
        >
          {shorthand ? `= ${shorthand}` : 'e.g. 100b'}
        </span>
      </span>
    </label>
  );
}
