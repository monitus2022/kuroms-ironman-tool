import { useEffect, useId, useState } from 'react';
import type { ClipboardEvent, FocusEvent, InputHTMLAttributes, KeyboardEvent } from 'react';
import type { Num } from '../domain/types';

interface NumInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: Num;
  onValueChange: (value: Num) => void;
}

function toBound(value: number | string | undefined): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (value === undefined || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function NumInput({
  value,
  onValueChange,
  min,
  max,
  step,
  onKeyDown,
  onPaste,
  onBlur,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...inputProps
}: NumInputProps) {
  const minValue = toBound(min) ?? 0;
  const maxValue = toBound(max);
  const integerOnly = step === 1 || step === '1';
  const allowedChars = integerOnly ? /^[0-9]$/ : /^[0-9.]$/;
  const validRaw = integerOnly ? /^\d+$/ : /^\d*\.?\d+$/;
  const rangeText =
    maxValue !== undefined
      ? `${minValue}–${maxValue}`
      : `≥ ${minValue}`;
  const hintId = useId();
  const [draft, setDraft] = useState(() =>
    value === '' ? '' : String(value),
  );
  const [hint, setHint] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setDraft(value === '' ? '' : String(value));
  }, [value]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      event.key.length === 1 &&
      !allowedChars.test(event.key)
    ) {
      event.preventDefault();
    }
    onKeyDown?.(event);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData('text').trim();
    if (text && !validRaw.test(text)) {
      event.preventDefault();
    }
    onPaste?.(event);
  };

  const isOutOfRange = (parsed: number) =>
    parsed < minValue || (maxValue !== undefined && parsed > maxValue);

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    if (draft !== '' && validRaw.test(draft)) {
      const parsed = Number(draft);
      if (Number.isFinite(parsed) && isOutOfRange(parsed)) {
        const clamped =
          maxValue !== undefined && parsed > maxValue ? maxValue : minValue;
        setDraft(String(clamped));
        setInvalid(false);
        setHint(`Allowed ${rangeText} — adjusted to ${clamped}`);
        onValueChange(clamped);
      }
    }
    onBlur?.(event);
  };

  const describedBy =
    [ariaDescribedBy, hint ? hintId : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <span
      className="num-input-shell"
      data-invalid={invalid ? 'true' : undefined}
    >
      <input
        {...inputProps}
        type="number"
        inputMode="decimal"
        min={minValue}
        max={maxValue}
        step={step}
        value={draft}
        aria-describedby={describedBy}
        aria-invalid={invalid || ariaInvalid ? true : undefined}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={handleBlur}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw === '') {
            setDraft('');
            setHint(null);
            setInvalid(false);
            onValueChange('');
            return;
          }
          if (!validRaw.test(raw)) return;
          const parsed = Number(raw);
          if (!Number.isFinite(parsed)) return;
          setDraft(raw);
          if (isOutOfRange(parsed)) {
            setInvalid(true);
            setHint(`Allowed ${rangeText}`);
            return;
          }
          setHint(null);
          setInvalid(false);
          onValueChange(parsed);
        }}
      />
      {hint && (
        <span id={hintId} className="num-input-hint" role="status">
          {hint}
        </span>
      )}
    </span>
  );
}
