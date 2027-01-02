import type {
  GearPrimeBreakdown,
  GearPrimeComponentKey,
  GearPrimeStage,
  GearPrimeStageComponent,
  GearPrimeStageKey,
} from './types';

export interface GearPrimeStageDefinition {
  key: GearPrimeStageKey;
  label: string;
  legend: string;
}

export const GEAR_PRIME_STAGE_DEFINITIONS: GearPrimeStageDefinition[] = [
  { key: 'clean', label: 'Clean', legend: 'base roll' },
  { key: 'crafted', label: 'Crafted', legend: '+ crafting + superior gems' },
  { key: 'preScroll', label: 'Pre-scroll', legend: '+ leveling + absorption' },
  { key: 'postScroll', label: 'Post-scroll', legend: '+ scrolling' },
  { key: 'fused', label: 'Fused', legend: '+ fusion' },
];

const STAGE_COMPONENT_KEYS: Record<GearPrimeStageKey, GearPrimeComponentKey[]> = {
  clean: ['base'],
  crafted: ['crafting', 'superiorGems'],
  preScroll: ['leveling', 'absorption'],
  postScroll: ['scrolling'],
  fused: ['fusion'],
};

const STAGE_CUMULATIVE_KEYS: Record<Exclude<GearPrimeStageKey, 'fused'>, GearPrimeComponentKey[]> = {
  clean: ['base'],
  crafted: ['base', 'crafting', 'superiorGems'],
  preScroll: ['base', 'crafting', 'superiorGems', 'leveling', 'absorption'],
  postScroll: [
    'base',
    'crafting',
    'superiorGems',
    'leveling',
    'absorption',
    'scrolling',
  ],
};

const COMPONENT_LABELS: Record<GearPrimeComponentKey, string> = {
  base: 'Base roll',
  crafting: 'Maker crafting',
  leveling: 'Leveling',
  absorption: 'Absorption',
  scrolling: 'Scrolling',
  superiorGems: 'Superior gems',
  fusion: 'Fusion donor bonus',
};

function componentMap(breakdown: GearPrimeBreakdown | null) {
  return new Map(
    (breakdown?.components ?? []).map((component) => [component.key, component]),
  );
}

function cumulativeValue(
  breakdown: GearPrimeBreakdown | null,
  keys: GearPrimeComponentKey[],
): number | null {
  if (!breakdown) return null;
  const components = componentMap(breakdown);
  return keys.reduce(
    (sum, key) => sum + (components.get(key)?.value ?? 0),
    0,
  );
}

function stageComponents(
  primaryBreakdown: GearPrimeBreakdown | null,
  attackBreakdown: GearPrimeBreakdown | null,
  keys: GearPrimeComponentKey[],
): GearPrimeStageComponent[] {
  const primaryComponents = componentMap(primaryBreakdown);
  const attackComponents = componentMap(attackBreakdown);
  return keys.map((key) => {
    const primary = primaryComponents.get(key);
    const attack = attackComponents.get(key);
    return {
      key,
      label: primary?.label ?? attack?.label ?? COMPONENT_LABELS[key],
      primaryValue: primary?.value ?? 0,
      attackValue: attack?.value ?? 0,
      primaryDetail: primary?.detail ?? null,
      attackDetail: attack?.detail ?? null,
    };
  });
}

export function buildGearPrimeStages(
  unfusedPrimary: GearPrimeBreakdown | null,
  unfusedAttack: GearPrimeBreakdown | null,
  fusedPrimary: GearPrimeBreakdown | null,
  fusedAttack: GearPrimeBreakdown | null,
  fusible: boolean,
  scrollable: boolean,
): GearPrimeStage[] {
  return GEAR_PRIME_STAGE_DEFINITIONS.map(({ key, label, legend }) => {
    if (key === 'fused') {
      if (!fusible) {
        return {
          key,
          label,
          legend,
          primaryValue: null,
          attackValue: null,
          components: [],
        };
      }
      return {
        key,
        label,
        legend,
        primaryValue: fusedPrimary?.total ?? null,
        attackValue: fusedAttack?.total ?? null,
        components: stageComponents(
          fusedPrimary,
          fusedAttack,
          STAGE_COMPONENT_KEYS.fused,
        ),
      };
    }
    if (key === 'postScroll' && !scrollable) {
      return {
        key,
        label,
        legend,
        primaryValue: null,
        attackValue: null,
        components: [],
      };
    }
    return {
      key,
      label,
      legend,
      primaryValue: cumulativeValue(
        unfusedPrimary,
        STAGE_CUMULATIVE_KEYS[key],
      ),
      attackValue: cumulativeValue(
        unfusedAttack,
        STAGE_CUMULATIVE_KEYS[key],
      ),
      components: stageComponents(
        unfusedPrimary,
        unfusedAttack,
        STAGE_COMPONENT_KEYS[key],
      ),
    };
  });
}
