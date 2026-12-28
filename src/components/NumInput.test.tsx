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

describe('NumInput', () => {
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
});
