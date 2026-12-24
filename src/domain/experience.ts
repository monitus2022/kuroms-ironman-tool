export interface ExperienceRow {
  level: number;
  expToNext: number | null;
  cumulativeExp: number;
  source: string;
}

export function parseExperienceCsv(csv: string): ExperienceRow[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];
  const rows: ExperienceRow[] = [];
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const [levelRaw, expRaw, cumulativeRaw, sourceRaw] = line
      .split(',')
      .map((part) => part.trim());
    const level = Number(levelRaw);
    const cumulativeExp = Number(cumulativeRaw);
    const expToNext = expRaw === '' ? null : Number(expRaw);
    if (!Number.isInteger(level) || level < 1 || !Number.isFinite(cumulativeExp)) {
      continue;
    }
    if (expToNext !== null && (!Number.isFinite(expToNext) || expToNext <= 0)) {
      continue;
    }
    rows.push({
      level,
      expToNext,
      cumulativeExp,
      source: sourceRaw || '',
    });
  }
  return rows;
}

export interface LevelProgressInput {
  currentLevel: number;
  currentExpPercent: number;
  gainedExp: number;
}

export interface LevelProgressResult {
  startLevel: number;
  startExpPercent: number;
  finalLevel: number;
  finalExpPercent: number;
  levelsGained: number;
  totalExpGained: number;
  maxLevelReached: boolean;
  expRemainingToNextLevel: number | null;
}

export function calculateLevelProgress(
  input: LevelProgressInput,
  table: ExperienceRow[],
): LevelProgressResult | null {
  const { currentLevel, currentExpPercent, gainedExp } = input;
  if (!Number.isInteger(currentLevel) || currentLevel < 1 || currentLevel > 300) {
    return null;
  }
  if (
    !Number.isFinite(currentExpPercent) ||
    currentExpPercent < 0 ||
    currentExpPercent > 100
  ) {
    return null;
  }
  if (!Number.isFinite(gainedExp) || gainedExp < 0) return null;

  const byLevel = new Map(table.map((row) => [row.level, row]));
  const startRow = byLevel.get(currentLevel);
  if (!startRow) return null;

  if (currentLevel === 300) {
    return {
      startLevel: 300,
      startExpPercent: currentExpPercent,
      finalLevel: 300,
      finalExpPercent: 0,
      levelsGained: 0,
      totalExpGained: gainedExp,
      maxLevelReached: true,
      expRemainingToNextLevel: null,
    };
  }

  const startNeeded = startRow.expToNext;
  if (startNeeded === null || startNeeded <= 0) return null;

  let level = currentLevel;
  let progress = startNeeded * (currentExpPercent / 100) + gainedExp;
  while (level < 300) {
    const needed = byLevel.get(level)?.expToNext;
    if (needed === null || needed === undefined || needed <= 0) break;
    if (progress < needed) break;
    progress -= needed;
    level += 1;
  }

  let maxLevelReached = false;
  if (level >= 300) {
    level = 300;
    maxLevelReached = true;
    progress = 0;
  }
  const finalNeeded = byLevel.get(level)?.expToNext ?? null;
  const finalExpPercent =
    !maxLevelReached && finalNeeded !== null && finalNeeded > 0
      ? Math.min(100, Math.max(0, (progress / finalNeeded) * 100))
      : 0;

  return {
    startLevel: currentLevel,
    startExpPercent: currentExpPercent,
    finalLevel: level,
    finalExpPercent,
    levelsGained: level - currentLevel,
    totalExpGained: gainedExp,
    maxLevelReached,
    expRemainingToNextLevel:
      !maxLevelReached && finalNeeded !== null && finalNeeded > 0
        ? Math.max(0, finalNeeded - progress)
        : null,
  };
}
