import type {
  BossHpScale,
  Num,
  ScsAdvisorGoal,
  ScsAdvisorMode,
  ScsBatchMode,
  ScsBudgetMode,
  ScsConfidenceTarget,
  ScsState,
  ScsThresholdMode,
  ScsTier,
} from '../domain/types';

const validOutcomeId = /^(1\d|20)\/([5-9]|10)$/;

export function normalizeScsState(
  parsed: Partial<ScsState> | undefined,
  defaults: ScsState,
): ScsState {
  const tierNumber = Number(parsed?.tier);
  const tier: ScsTier =
    [1, 2, 3, 4, 5, 6].includes(tierNumber) ? (tierNumber as ScsTier) : defaults.tier;
  const minAttribute =
    typeof parsed?.minAttribute === 'number' && Number.isFinite(parsed.minAttribute)
      ? Math.min(20, Math.max(10, Math.round(parsed.minAttribute)))
      : defaults.minAttribute;
  const minAttack =
    typeof parsed?.minAttack === 'number' && Number.isFinite(parsed.minAttack)
      ? Math.min(10, Math.max(5, Math.round(parsed.minAttack)))
      : defaults.minAttack;
  const clampAttr = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(20, Math.max(10, Math.round(value)))
      : fallback;
  const clampAttack = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(10, Math.max(5, Math.round(value)))
      : fallback;
  const parseMode = (
    value: unknown,
    fallback: ScsThresholdMode,
  ): ScsThresholdMode =>
    value === 'value' || value === 'rank' || value === 'maxPercent'
      ? value
      : fallback;
  const clampPercent = (value: unknown, fallback: Num): Num => {
    if (value === '') return '';
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.min(100, Math.max(0, value))
      : fallback;
  };
  const numOrEmpty = (value: unknown, fallback: Num, min = 0): Num => {
    if (value === '') return '';
    return typeof value === 'number' && Number.isFinite(value) && value >= min
      ? value
      : fallback;
  };
  const parseBudgetMode = (value: unknown): ScsBudgetMode =>
    value === 'hours' ? 'hours' : 'pp';
  const parseConfidence = (value: unknown): ScsConfidenceTarget =>
    value === 50 || value === 80 || value === 90 || value === 95 ? value : 80;
  const parseAdvisorMode = (value: unknown): ScsAdvisorMode =>
    value === 'recommend' ? 'recommend' : 'fixed';
  const parseBatchMode = (value: unknown): ScsBatchMode =>
    value === 'threshold' ? 'threshold' : 'rank';
  const parseAdvisorGoal = (
    value: unknown,
    fallback: ScsAdvisorGoal,
  ): ScsAdvisorGoal =>
    value === 'minmax' ? 'minmax' : value === 'finish' ? 'finish' : fallback;
  const legacy = parsed as
    | (Partial<ScsState> & { compareAId?: string; compareBId?: string })
    | undefined;
  const parseLegacy = (id: string | undefined) => {
    if (!id || !validOutcomeId.test(id)) return null;
    const [attribute, attack] = id.split('/').map(Number);
    return { attribute, attack };
  };
  const legacyA = parseLegacy(legacy?.compareAId);
  const legacyB = parseLegacy(legacy?.compareBId);
  return {
    tier,
    slots:
      parsed?.slots === '' || typeof parsed?.slots === 'number'
        ? parsed.slots
        : defaults.slots,
    minAttribute,
    minAttack,
    rankThreshold:
      parsed?.rankThreshold === '' || typeof parsed?.rankThreshold === 'number'
        ? parsed.rankThreshold
        : defaults.rankThreshold,
    maxPercentThreshold: clampPercent(
      parsed?.maxPercentThreshold,
      defaults.maxPercentThreshold,
    ),
    budget:
      parsed?.budget === '' || typeof parsed?.budget === 'number'
        ? parsed.budget
        : defaults.budget,
    budgetMode: parseBudgetMode(parsed?.budgetMode),
    budgetHours: numOrEmpty(parsed?.budgetHours, defaults.budgetHours),
    advisorConfidence: parseConfidence(parsed?.advisorConfidence),
    advisorGoal: parseAdvisorGoal(parsed?.advisorGoal, defaults.advisorGoal),
    minmaxTopN: (() => {
      const value = parsed?.minmaxTopN;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return defaults.minmaxTopN;
      }
      return Math.min(6, Math.max(1, Math.round(value)));
    })(),
    advisorMode: parseAdvisorMode(parsed?.advisorMode),
    advisorTargetMode: parseMode(parsed?.advisorTargetMode, 'value'),
    advisorTargetMinAttribute: clampAttr(
      parsed?.advisorTargetMinAttribute,
      defaults.advisorTargetMinAttribute,
    ),
    advisorTargetMinAttack: clampAttack(
      parsed?.advisorTargetMinAttack,
      defaults.advisorTargetMinAttack,
    ),
    advisorTargetRank: numOrEmpty(
      parsed?.advisorTargetRank,
      defaults.advisorTargetRank,
      1,
    ),
    advisorTargetMaxPercent: clampPercent(
      parsed?.advisorTargetMaxPercent,
      defaults.advisorTargetMaxPercent,
    ),
    rollCheckAttribute:
      typeof parsed?.rollCheckAttribute === 'number' &&
      Number.isFinite(parsed.rollCheckAttribute)
        ? Math.min(20, Math.max(10, Math.round(parsed.rollCheckAttribute)))
        : defaults.rollCheckAttribute,
    rollCheckAttack:
      typeof parsed?.rollCheckAttack === 'number' &&
      Number.isFinite(parsed.rollCheckAttack)
        ? Math.min(10, Math.max(5, Math.round(parsed.rollCheckAttack)))
        : defaults.rollCheckAttack,
    simPolicy: parseMode(parsed?.simPolicy, 'rank'),
    compareAMode: parseMode(parsed?.compareAMode, 'value'),
    compareAMinAttribute: clampAttr(
      parsed?.compareAMinAttribute ?? legacyA?.attribute,
      defaults.compareAMinAttribute,
    ),
    compareAMinAttack: clampAttack(
      parsed?.compareAMinAttack ?? legacyA?.attack,
      defaults.compareAMinAttack,
    ),
    compareARank:
      parsed?.compareARank === '' || typeof parsed?.compareARank === 'number'
        ? parsed.compareARank
        : defaults.compareARank,
    compareAMaxPercent: clampPercent(
      parsed?.compareAMaxPercent,
      defaults.compareAMaxPercent,
    ),
    compareBMode: parseMode(parsed?.compareBMode, 'value'),
    compareBMinAttribute: clampAttr(
      parsed?.compareBMinAttribute ?? legacyB?.attribute,
      defaults.compareBMinAttribute,
    ),
    compareBMinAttack: clampAttack(
      parsed?.compareBMinAttack ?? legacyB?.attack,
      defaults.compareBMinAttack,
    ),
    compareBRank:
      parsed?.compareBRank === '' || typeof parsed?.compareBRank === 'number'
        ? parsed.compareBRank
        : defaults.compareBRank,
    compareBMaxPercent: clampPercent(
      parsed?.compareBMaxPercent,
      defaults.compareBMaxPercent,
    ),
    marketAttribute: clampAttr(
      parsed?.marketAttribute,
      defaults.marketAttribute,
    ),
    marketAttack: clampAttack(parsed?.marketAttack, defaults.marketAttack),
    marketPrice:
      parsed?.marketPrice === '' || typeof parsed?.marketPrice === 'number'
        ? parsed.marketPrice
        : defaults.marketPrice,
    batchMinAttribute: clampAttr(
      parsed?.batchMinAttribute,
      defaults.batchMinAttribute,
    ),
    batchMinAttack: clampAttack(
      parsed?.batchMinAttack,
      defaults.batchMinAttack,
    ),
    batchMode: parseBatchMode(parsed?.batchMode),
    batchTopN: (() => {
      const value = parsed?.batchTopN;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return defaults.batchTopN;
      }
      return Math.min(66, Math.max(1, Math.round(value)));
    })(),
  };
}

export function normalizeBossHpScale(
  value: unknown,
  fallback: BossHpScale,
): BossHpScale {
  return value === 1 ||
    value === 2 ||
    value === 3 ||
    value === 4 ||
    value === 5 ||
    value === 6
    ? value
    : fallback;
}
