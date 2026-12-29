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
  mobId: string;
  drops: MobDrop[];
}

export const KURO_DB_MOB_ICON_BASE =
  'https://playkuro.com/database/entity-icons/mob/';

export function getMobIconUrl(mobId: string | null | undefined): string | null {
  const normalized = (mobId ?? '').trim();
  if (!/^\d+$/.test(normalized)) return null;
  return `${KURO_DB_MOB_ICON_BASE}${normalized}.png`;
}

export function parseMobsCsv(csv: string): Mob[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];

  const header = lines[0]
    .replace(/^\uFEFF/, '')
    .split(',')
    .map((part) => part.trim().toLowerCase());
  const hasMobIdColumn = header.includes('mob_id');
  const mobs = new Map<string, Mob>();

  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const parts = line.split(',').map((part) => part.trim());
    const [location, mobName, hpRaw, mobIdRaw, etcName, dropRaw] = hasMobIdColumn
      ? parts
      : [parts[0], parts[1], parts[2], '', parts[3], parts[4]];
    const hp = Number(hpRaw);
    const dropRate = Number(dropRaw);
    if (!location || !mobName || !Number.isFinite(hp)) continue;

    const id = `${location}::${mobName}::${hp}`;
    let mob = mobs.get(id);
    if (!mob) {
      mob = { id, location, name: mobName, hp, mobId: mobIdRaw ?? '', drops: [] };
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
