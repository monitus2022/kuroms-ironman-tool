// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Num } from '../domain/types';
import { ManualDpmField } from './ManualDpmField';

afterEach(cleanup);

function Harness() {
  const [value, setValue] = useState<Num>('');
  return <ManualDpmField value={value} onValueChange={setValue} />;
}

describe('ManualDpmField', () => {
  it('shows shorthand hints with unit for thousands, millions, billions, and trillions', () => {
    render(<Harness />);
    const input = screen.getByLabelText('Manual DPM (from game)') as HTMLInputElement;
    expect(screen.getByText('e.g. 100b')).toBeTruthy();

    const cases: Array<[string, string]> = [
      ['1500', '= 1.5k'],
      ['2500000', '= 2.5m'],
      ['100000000000', '= 100b'],
      ['1200000000000', '= 1.2t'],
    ];
    for (const [raw, expected] of cases) {
      fireEvent.change(input, { target: { value: raw } });
      expect(screen.getByText(expected)).toBeTruthy();
    }
  });
});
