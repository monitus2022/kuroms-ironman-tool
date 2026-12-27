import type { BossHpScale } from '../domain/types';

export interface BossPreset {
  id: string;
  name: string;
  /** Full 6-player (6/6) expedition HP from docs/player_progression.md. */
  fullHp: number;
  note?: string;
}

export const BOSS_PRESETS: BossPreset[] = [
  { id: 'castellan-toad', name: 'Castellan Toad', fullHp: 1_000_000_000 },
  { id: 'pink-bean', name: 'Pink Bean', fullHp: 4_000_000_000 },
  { id: 'chaos-zakum', name: 'Chaos Zakum', fullHp: 26_400_000_000 },
  { id: 'chaos-horntail', name: 'Chaos Horntail', fullHp: 39_200_000_000 },
  { id: 'von-leon', name: 'Von Leon', fullHp: 54_000_000_000 },
  { id: 'cygnus', name: 'Cygnus', fullHp: 190_000_000_000 },
  { id: 'arkarium', name: 'Arkarium', fullHp: 400_000_000_000 },
  {
    id: 'gollux',
    name: 'Gollux',
    fullHp: 300_000_000_000,
    note: 'Head HP only; other Gollux parts are not included in this preset.',
  },
  { id: 'magnus', name: 'Magnus', fullHp: 1_500_000_000_000 },
  { id: 'crimson-queen', name: 'Crimson Queen', fullHp: 4_500_000_000_000 },
  { id: 'von-bon', name: 'Von Bon', fullHp: 4_500_000_000_000 },
  { id: 'chaos-pierre', name: 'Chaos Pierre', fullHp: 4_500_000_000_000 },
  { id: 'chaos-vellum', name: 'Chaos Vellum', fullHp: 5_000_000_000_000 },
];

export const BOSS_HP_SCALES: BossHpScale[] = [1, 2, 3, 4, 5, 6];

export function getBossPreset(id: string): BossPreset | null {
  return BOSS_PRESETS.find((boss) => boss.id === id) ?? null;
}

export function getScaledBossHp(fullHp: number, scale: BossHpScale): number {
  return Math.round((fullHp * scale) / 6);
}
