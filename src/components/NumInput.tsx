import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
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

function formatGrouped(raw: string, integerOnly: boolean): string {
  if (!raw) return '';
  if (integerOnly) {
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  const [integerPart, decimalPart] = raw.split('.');
  const groupedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimalPart === undefined ? groupedInteger : `${groupedInteger}.${decimalPart}`;
}

function countSignificantBefore(value: string, position: number): number {
  let count = 0;
  const end = Math.min(position, value.length);
  for (let index = 0; index < end; index += 1) {
    if (value[index] !== ',') count += 1;
  }
  return count;
}

function indexForSignificant(display: string, significantCount: number): number {
  if (significantCount <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < display.length; index += 1) {
    if (display[index] === ',') continue;
    seen += 1;
    if (seen === significantCount) return index + 1;
  }
  return display.length;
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
  const acceptableRaw = (raw: string) =>
    integerOnly
      ? /^\d+$/.test(raw)
      : /^\d*\.?\d*$/.test(raw) && /\d/.test(raw);
  const parseableRaw = (raw: string) =>
    integerOnly
      ? /^\d+$/.test(raw)
      : /^\d*\.?\d+$/.test(raw) || /^\d+\.$/.test(raw);
  const rangeText =
    maxValue !== undefined
      ? `${minValue}–${maxValue}`
      : `≥ ${minValue}`;
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaretRef = useRef<number | null>(null);
  const normalizedValue: Num = value ?? '';
  const [draft, setDraft] = useState(() =>
    normalizedValue === '' ? '' : String(normalizedValue),
  );
  const [hint, setHint] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const displayValue = formatGrouped(draft, integerOnly);

  useEffect(() => {
    setDraft((previous) => {
      const nextValue: Num = value ?? '';
      if (nextValue === '') return previous === '' ? previous : '';
      const next = String(nextValue);
      if (previous !== '' && Number(previous) === Number(next)) return previous;
      return next;
    });
  }, [value]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || pendingCaretRef.current === null) return;
    const position = Math.min(pendingCaretRef.current, displayValue.length);
    pendingCaretRef.current = null;
    try {
      input.setSelectionRange(position, position);
    } catch {
      // Some input types/environments do not support selection APIs.
    }
  }, [displayValue, draft]);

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
    const sanitized = text.replace(/,/g, '');
    if (text && !parseableRaw(sanitized)) {
      event.preventDefault();
    }
    onPaste?.(event);
  };

  const isOutOfRange = (parsed: number) =>
    parsed < minValue || (maxValue !== undefined && parsed > maxValue);

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    const normalizedDraft =
      !integerOnly && draft.endsWith('.') ? draft.slice(0, -1) : draft;
    if (normalizedDraft !== '' && parseableRaw(normalizedDraft)) {
      const parsed = Number(normalizedDraft);
      if (Number.isFinite(parsed)) {
        if (isOutOfRange(parsed)) {
          const clamped =
            maxValue !== undefined && parsed > maxValue ? maxValue : minValue;
          setDraft(String(clamped));
          setInvalid(false);
          setHint(`Allowed ${rangeText} — adjusted to ${clamped}`);
          onValueChange(clamped);
        } else if (normalizedDraft !== draft) {
          setDraft(normalizedDraft);
        }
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
        ref={inputRef}
        type="text"
        inputMode={integerOnly ? 'numeric' : 'decimal'}
        value={displayValue}
        aria-describedby={describedBy}
        aria-invalid={invalid || ariaInvalid ? true : undefined}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={handleBlur}
        onChange={(event) => {
          const input = event.currentTarget;
          const rawDisplayed = input.value;
          const caretPosition = input.selectionStart ?? rawDisplayed.length;
          const raw = rawDisplayed.replace(/,/g, '');
          if (raw === '') {
            pendingCaretRef.current = 0;
            setDraft('');
            setHint(null);
            setInvalid(false);
            onValueChange('');
            return;
          }
          if (!acceptableRaw(raw)) {
            input.value = displayValue;
            return;
          }
          const nextDisplay = formatGrouped(raw, integerOnly);
          const significantBeforeCaret = countSignificantBefore(
            rawDisplayed,
            caretPosition,
          );
          const nextCaret = indexForSignificant(
            nextDisplay,
            significantBeforeCaret,
          );
          if (raw === draft) {
            input.value = nextDisplay;
            try {
              input.setSelectionRange(nextCaret, nextCaret);
            } catch {
              // Ignore selection if unsupported.
            }
            return;
          }
          pendingCaretRef.current = nextCaret;
          setDraft(raw);
          const parsed = Number(raw);
          if (!Number.isFinite(parsed)) return;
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
