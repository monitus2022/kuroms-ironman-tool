import type { AppState, DpmMode, Mode, Num, SkillSet } from './types';

export interface SimulationInputSnapshot {
  schemaVersion: 1;
  mode: Mode;
  dpmMode: DpmMode;
  manualDpm: Num;
  character: AppState['character'];
  bonuses: AppState['bonuses'];
  skills: SkillSet;
  range: { min: number; max: number };
}

export function buildSimulationInputSnapshot(
  state: AppState,
  mode: Mode,
  range: { min: number; max: number },
): SimulationInputSnapshot {
  return {
    schemaVersion: 1,
    mode,
    dpmMode: mode === 'boss' ? state.boss.dpmMode : state.farming.dpmMode,
    manualDpm: mode === 'boss' ? state.boss.manualDpm : state.farming.manualDpm,
    character: state.character,
    bonuses: state.bonuses,
    skills: mode === 'boss' ? state.boss.skills : state.farming.skills,
    range: { min: range.min, max: range.max },
  };
}
