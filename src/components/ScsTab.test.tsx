// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { ScsTab } from './ScsTab';

afterEach(cleanup);

describe('ScsTab', () => {
  it('renders Results and switches to Deep Dive sections', () => {
    const state = createDefaultState();
    render(<ScsTab state={state} setState={() => {}} />);

    expect(screen.getByRole('heading', { name: 'SCS Optimizer' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Batch SCS Planner' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Budget & Settle Advisor' }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Deep Dive/ }));

    expect(
      screen.getByRole('heading', { name: 'Scroll Outcomes' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Compare Two Thresholds' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Active Thresholds' }),
    ).toBeTruthy();
  });
});
