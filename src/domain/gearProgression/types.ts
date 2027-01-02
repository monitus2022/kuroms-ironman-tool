export type GearStatKey = 'str' | 'dex' | 'int' | 'luk' | 'watk' | 'matk';
export type GearPrimaryStat = 'str' | 'dex' | 'int' | 'luk';
export type GearStatRole = 'primary' | 'secondary' | 'attack';

export interface GearStatColumn {
  key: GearStatKey;
  label: string;
  role: GearStatRole;
}

export interface GearMagicianSpellPowerContext {
  /** Total INT including boosted base stats and equipment INT. */
  totalInt: number;
  /** Pre-buff equipment Matt (no Base INT and before attack-buff multiplier). */
  gearMatk: number;
  /** Active attack-buff multiplier applied to Gear Matt (Call/Empress/job buffs). */
  attackMultiplier: number;
  spellPower: number;
}

export interface GearRangeWeights {
  /** Estimated average range gain per +1 primary stat, or spell-power gain for magicians. */
  primary: number;
  /** Estimated average range gain per +1 secondary stat (0 for magicians). */
  secondary: number;
  /** Estimated average range gain per +1 pre-buff Watt/Matt. */
  attack: number;
  /**
   * Present for magicians so non-linear INT breakpoint gains can be evaluated
   * exactly instead of approximated from marginal weights.
   */
  magician?: GearMagicianSpellPowerContext;
}

export type DetectedGearStageKind = 'standard' | 'cra-in-progress' | 'cra-complete';

export interface DetectedGearStage {
  order: number;
  name: string;
  kind: DetectedGearStageKind;
  evidence: Array<{ itemId: string; name: string }>;
  craMissing?: string[];
}

export interface ProgressionBossClear {
  bossId: string;
  bossName: string;
  apiType: string;
  clears: number;
  firstClear: string;
  lastClear: string;
  bestMs: number | null;
  /** True when the clear is inferred from another boss (e.g. Gollux from Magnus). */
  derived?: boolean;
}

export interface NextBossRecommendation {
  id: string;
  name: string;
  order: number;
  keyItemIds: string[];
  /** Present when the public card boss history confirms this boss was cleared. */
  clear?: ProgressionBossClear | null;
}

export type ProgressionTimelineStatus =
  | 'completed'
  | 'current'
  | 'next'
  | 'future';

export type ProgressionTimelineNodeKind = 'start' | 'boss' | 'group';

export interface ProgressionTimelinePiece {
  label: string;
  equipped: boolean;
}

export interface ProgressionNonBossItem {
  itemId: string;
  name: string;
  timingLabel: string;
  obtainedBy: string;
  equipped: boolean;
}

export interface ProgressionTimelineNode {
  id: string;
  name: string;
  kind: ProgressionTimelineNodeKind;
  status: ProgressionTimelineStatus;
  upcoming: boolean;
  bosses?: string[];
  pieces?: ProgressionTimelinePiece[];
  nonBossItems?: ProgressionNonBossItem[];
  nextBosses?: string[];
  keyDrops?: string[];
  /** Confirmed clear history for this boss node or the cleared CRA group bosses. */
  bossClears?: ProgressionBossClear[];
}

export interface GearAuditStat {
  key: GearStatKey;
  label: string;
  current: number;
  baseMin: number | null;
  baseMax: number | null;
  primeUnfused: number | null;
  primeFused: number | null;
  gapUnfused: number | null;
  gapFused: number | null;
  breakdownUnfused: GearPrimeBreakdown | null;
  breakdownFused: GearPrimeBreakdown | null;
}

export interface GearFusionBonusStat {
  key: GearStatKey;
  label: string;
  value: number;
}

export interface GearFusionSuggestion {
  donor: { itemId: string; name: string };
  bonuses: GearFusionBonusStat[];
  rawGain: number;
  rangeGain: number | null;
}

export interface AuditedGearItem {
  position: number | null;
  slot: string;
  slotIndex: number | null;
  slotLabel: string;
  itemId: string | null;
  name: string;
  upgrades: number | null;
  slotsLeft: number | null;
  recognized: boolean;
  isSuperior: boolean;
  fusible: boolean;
  autoFused: boolean;
  primeUnknown: boolean;
  stats: GearAuditStat[];
  fusion: GearFusionSuggestion | null;
  rawGapUnfused: number | null;
  rawGapFused: number | null;
  rangeGainUnfused: number | null;
  rangeGainFused: number | null;
  percentileUnfused: number | null;
  percentileFused: number | null;
  currentSummary: string;
  primeStages?: GearPrimeStage[] | null;
}

export interface GearProgressionReport {
  stage: DetectedGearStage;
  nextBoss: NextBossRecommendation | null;
  recommendedBosses: NextBossRecommendation[];
  timeline: ProgressionTimelineNode[];
  statColumns: GearStatColumn[];
  rangeWeights: GearRangeWeights | null;
  items: AuditedGearItem[];
  /** Stat-bearing pet equipment, audited separately from regular gear. */
  petItems: AuditedGearItem[];
  suggestions: AuditedGearItem[];
}

export type GearPrimeComponentKey =
  | 'base'
  | 'crafting'
  | 'leveling'
  | 'absorption'
  | 'scrolling'
  | 'superiorGems'
  | 'fusion';

export interface GearPrimeComponent {
  key: GearPrimeComponentKey;
  label: string;
  value: number;
  detail: string;
}

export interface GearPrimeBreakdown {
  statKey: GearStatKey;
  statLabel: string;
  mode: 'unfused' | 'fused';
  total: number;
  components: GearPrimeComponent[];
}

export type GearPrimeStageKey =
  | 'clean'
  | 'crafted'
  | 'preScroll'
  | 'postScroll'
  | 'fused';

export interface GearPrimeStageComponent {
  key: GearPrimeComponentKey;
  label: string;
  primaryValue: number;
  attackValue: number;
  primaryDetail: string | null;
  attackDetail: string | null;
}

export interface GearPrimeStage {
  key: GearPrimeStageKey;
  label: string;
  legend: string;
  primaryValue: number | null;
  attackValue: number | null;
  components: GearPrimeStageComponent[];
}

export interface PrimeValues {
  unfused: Record<GearStatKey, number | null>;
  fused: Record<GearStatKey, number | null> | null;
  fusible: boolean;
  breakdowns: {
    unfused: Record<GearStatKey, GearPrimeBreakdown | null>;
    fused: Record<GearStatKey, GearPrimeBreakdown | null> | null;
  };
  donor: { itemId: string; name: string } | null;
}
