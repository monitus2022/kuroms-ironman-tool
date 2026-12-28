export interface MobDrop {
  etcName: string;
  dropRate: number;
}

export function isHyperSkillEtc(etcName: string): boolean {
  return /^Hyper\s+[123]$/i.test(etcName.trim());
}

export interface Mob {
  id: string;
  location: string;
  name: string;
  hp: number;
  drops: MobDrop[];
}

export function parseMobsCsv(csv: string): Mob[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];

  const mobs = new Map<string, Mob>();

  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const [location, mobName, hpRaw, etcName, dropRaw] = line
      .split(',')
      .map((part) => part.trim());
    const hp = Number(hpRaw);
    const dropRate = Number(dropRaw);
    if (!location || !mobName || !Number.isFinite(hp)) continue;

    const id = `${location}::${mobName}::${hp}`;
    let mob = mobs.get(id);
    if (!mob) {
      mob = { id, location, name: mobName, hp, drops: [] };
      mobs.set(id, mob);
    }
    if (etcName) {
      mob.drops.push({
        etcName,
        dropRate: Number.isFinite(dropRate) ? dropRate : 0,
      });
    }
  }

  return [...mobs.values()];
}
