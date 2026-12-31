import type { BossHpScale } from '../domain/types';

export interface BossPreset {
  id: string;
  name: string;
  /** KuroDB mob ID used for the bundled local monster icon. */
  mobId: string;
  /** Full 6-player (6/6) expedition HP from docs/game-knowledge/player_progression.md. */
  fullHp: number;
  note?: string;
}

export const BOSS_PRESETS: BossPreset[] = [
  { id: 'castellan-toad', name: 'Castellan Toad', mobId: '9400409', fullHp: 1_000_000_000 },
  { id: 'pink-bean', name: 'Pink Bean', mobId: '8820001', fullHp: 4_000_000_000 },
  { id: 'chaos-zakum', name: 'Chaos Zakum', mobId: '8800102', fullHp: 26_400_000_000 },
  // KuroDB's 8810025 entity icon is a 4x4 transparent placeholder, so use
  // Horntail's Head A (8810002) as the representative Horntail icon.
  { id: 'chaos-horntail', name: 'Chaos Horntail', mobId: '8810002', fullHp: 39_200_000_000 },
  { id: 'von-leon', name: 'Von Leon', mobId: '8840000', fullHp: 54_000_000_000 },
  { id: 'cygnus', name: 'Cygnus', mobId: '8850011', fullHp: 190_000_000_000 },
  { id: 'arkarium', name: 'Arkarium', mobId: '8644419', fullHp: 400_000_000_000 },
  {
    id: 'gollux',
    name: 'Gollux',
    mobId: '9390601',
    fullHp: 300_000_000_000,
    note: 'Head HP only; other Gollux parts are not included in this preset.',
  },
  { id: 'magnus', name: 'Magnus', mobId: '8880002', fullHp: 1_500_000_000_000 },
  { id: 'crimson-queen', name: 'Crimson Queen', mobId: '8920001', fullHp: 4_500_000_000_000 },
  { id: 'von-bon', name: 'Von Bon', mobId: '8910000', fullHp: 4_500_000_000_000 },
  { id: 'chaos-pierre', name: 'Chaos Pierre', mobId: '8900001', fullHp: 4_500_000_000_000 },
  { id: 'chaos-vellum', name: 'Chaos Vellum', mobId: '8930000', fullHp: 5_000_000_000_000 },
];

export const BOSS_HP_SCALES: BossHpScale[] = [1, 2, 3, 4, 5, 6];

export function getBossPreset(id: string): BossPreset | null {
  return BOSS_PRESETS.find((boss) => boss.id === id) ?? null;
}

export function getScaledBossHp(fullHp: number, scale: BossHpScale): number {
  return Math.round((fullHp * scale) / 6);
}
