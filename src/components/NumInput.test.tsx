// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Num } from '../domain/types';
import { NumInput } from './NumInput';

afterEach(cleanup);

function NumInputHarness() {
  const [value, setValue] = useState<Num>('');
  return (
    <NumInput
      aria-label="Test value"
      value={value}
      min={0}
      max={5}
      step={1}
      onValueChange={setValue}
    />
  );
}

function LargeNumberHarness({ integerOnly = false }: { integerOnly?: boolean }) {
  const [value, setValue] = useState<Num>('');
  return (
    <>
      <NumInput
        aria-label="Large value"
        value={value}
        min={0}
        step={integerOnly ? 1 : 'any'}
        onValueChange={setValue}
      />
      <output data-testid="raw-value">{value === '' ? '' : String(value)}</output>
    </>
  );
}

describe('NumInput', () => {
  it('renders an empty field instead of undefined when no value exists', () => {
    render(
      <NumInput
        aria-label="Missing value"
        value={undefined as unknown as Num}
        onValueChange={() => {}}
      />,
    );
    const input = screen.getByLabelText('Missing value') as HTMLInputElement;
    expect(input.value).toBe('');
  });

  it('rejects out-of-range input and clamps it on blur', () => {
    render(<NumInputHarness />);
    const input = screen.getByLabelText('Test value') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '9' } });
    expect(input.value).toBe('9');
    expect(screen.getByRole('status').textContent).toContain('Allowed 0–5');
    fireEvent.blur(input);
    expect(input.value).toBe('5');
    expect(screen.getByRole('status').textContent).toContain(
      'Allowed 0–5 — adjusted to 5',
    );
  });

  it('formats large integer inputs with comma separators while keeping raw state', () => {
    render(<LargeNumberHarness integerOnly />);
    const input = screen.getByLabelText('Large value') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1000000' } });
    expect(input.value).toBe('1,000,000');
    expect(screen.getByTestId('raw-value').textContent).toBe('1000000');
  });

  it('accepts pasted comma-formatted values and preserves decimal typing', () => {
    render(<LargeNumberHarness />);
    const input = screen.getByLabelText('Large value') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2,500,000' } });
    expect(input.value).toBe('2,500,000');
    expect(screen.getByTestId('raw-value').textContent).toBe('2500000');

    fireEvent.change(input, { target: { value: '1234567.50' } });
    expect(input.value).toBe('1,234,567.50');
    expect(screen.getByTestId('raw-value').textContent).toBe('1234567.5');
  });

  it('preserves the caret after formatting while typing in the middle', () => {
    render(<LargeNumberHarness integerOnly />);
    const input = screen.getByLabelText('Large value') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1000' } });
    expect(input.value).toBe('1,000');
    fireEvent.change(input, { target: { value: '10900', selectionStart: 3, selectionEnd: 3 } });
    expect(input.value).toBe('10,900');
    expect(input.selectionStart).toBe(4);
  });

  it('rejects invalid pasted text', () => {
    render(<LargeNumberHarness integerOnly />);
    const input = screen.getByLabelText('Large value') as HTMLInputElement;
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(paste, 'clipboardData', {
      value: { getData: () => '1,000abc' },
    });
    input.dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(true);
  });
});
