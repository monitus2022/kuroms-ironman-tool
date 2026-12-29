// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import type { AppState } from '../domain/types';
import type { SiteMode } from '../siteMode';
import { CharacterPanel } from './CharacterPanel';

afterEach(cleanup);

function Harness({
  mode,
  initial = createDefaultState(),
}: {
  mode: SiteMode;
  initial?: AppState;
}) {
  const [state, setState] = useState(initial);
  return (
    <CharacterPanel
      state={state}
      setState={setState}
      mode={mode}
      onReset={() => {}}
    />
  );
}

describe('CharacterPanel weapon attack buffs', () => {
  it('shows Ironman automatic buffs without checkboxes or Echo of Hero', () => {
    render(<Harness mode="ironman" />);
    expect(screen.getByText('Call of the Wild')).toBeTruthy();
    expect(screen.getByText("Empress's Prayer")).toBeTruthy();
    expect(screen.getByText('+10% Watt')).toBeTruthy();
    expect(screen.getByText('+4% Watt')).toBeTruthy();
    expect(screen.queryByText('Echo of Hero')).toBeNull();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.getByText(/automatic multiplier ×1\.144/)).toBeTruthy();
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'shadower',
    );
  });

  it('auto-selects Regular job attack buffs when the job changes', () => {
    const initial = createDefaultState();
    initial.character.classKey = 'bowman';
    initial.character.weaponId = 'bowman-bow';
    initial.character.jobId = 'bowmaster';
    render(<Harness mode="regular" initial={initial} />);

    expect(screen.getByText('Marksmanship')).toBeTruthy();
    expect(screen.getByText('+25% Watt')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.25\b/)).toBeTruthy();
    expect(screen.queryByText('Call of the Wild')).toBeNull();

    fireEvent.change(screen.getByLabelText('Job'), {
      target: { value: 'marksman' },
    });
    expect(screen.queryByText('Marksmanship')).toBeNull();
    expect(screen.getByText('No job attack buffs for Marksman')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\b/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'pirateRanged' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'corsair',
    );
    expect(screen.getByText('Jolly Roger')).toBeTruthy();
    expect(screen.getByText('+20% Watt')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.2\b/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Base class'), {
      target: { value: 'pirateMelee' },
    });
    expect((screen.getByLabelText('Job') as HTMLSelectElement).value).toBe(
      'buccaneer',
    );
    expect(screen.getByText('Crossbones')).toBeTruthy();
    expect(screen.getByText('+15% Watt')).toBeTruthy();
    expect(screen.getByText(/automatic multiplier ×1\.15\b/)).toBeTruthy();
  });
});
