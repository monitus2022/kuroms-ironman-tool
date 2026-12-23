import type { ClipboardEvent, InputHTMLAttributes, KeyboardEvent } from 'react';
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

export function NumInput({ value, onValueChange, ...rest }: NumInputProps) {
  const { min, max, step, onKeyDown, onPaste, ...inputProps } = rest;
  const minValue = toBound(min) ?? 0;
  const maxValue = toBound(max);
  const integerOnly = step === 1 || step === '1';
  const allowedChars = integerOnly ? /^[0-9]$/ : /^[0-9.]$/;
  const validRaw = integerOnly ? /^\d+$/ : /^\d*\.?\d+$/;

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

  return (
    <input
      {...inputProps}
      type="number"
      inputMode="decimal"
      min={minValue}
      max={maxValue}
      step={step}
      value={value === '' ? '' : value}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onChange={(event) => {
        const raw = event.target.value;
        if (raw === '') {
          onValueChange('');
          return;
        }
        if (!validRaw.test(raw)) return;
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) return;
        if (parsed < minValue) return;
        if (maxValue !== undefined && parsed > maxValue) return;
        onValueChange(parsed);
      }}
    />
  );
}
