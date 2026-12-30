export interface MobDrop {
  etcName: string;
  dropRate: number;
  etcId?: string;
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

export function getMobIconUrl(mobId: string | null | undefined): string | null {
  const normalized = (mobId ?? '').trim();
  if (!/^\d+$/.test(normalized)) return null;
  return `/mob-icons/${normalized}.png`;
}

export const HYPER_ETC_ICON_URL = '/etc-icons/hyper.svg';
export const CUSTOM_MOB_ICON_ID = '1210102';

export function getEtcIconUrl(
  etcId: string | null | undefined,
  etcName?: string,
): string | null {
  if (etcName && isHyperSkillEtc(etcName)) return HYPER_ETC_ICON_URL;
  const normalized = (etcId ?? '').trim();
  if (!/^\d+$/.test(normalized)) return null;
  return `/etc-icons/${normalized}.png`;
}

export function parseMobsCsv(csv: string): Mob[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];

  const header = lines[0]
    .replace(/^\uFEFF/, '')
    .split(',')
    .map((part) => part.trim().toLowerCase());
  const legacy = !header.includes('mob_id');
  const findColumn = (name: string, fallback: number): number => {
    const index = header.indexOf(name);
    return index >= 0 ? index : fallback;
  };
  const columns = {
    location: findColumn('location', 0),
    mobName: findColumn('mob_name', 1),
    hp: findColumn('hp', 2),
    mobId: findColumn('mob_id', -1),
    etcName: findColumn('etc_name', legacy ? 3 : 4),
    etcId: findColumn('etc_id', -1),
    dropRate: findColumn('drop_rate', legacy ? 4 : 5),
  };
  const mobs = new Map<string, Mob>();

  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const parts = line.split(',').map((part) => part.trim());
    const valueAt = (index: number) => (index >= 0 ? (parts[index] ?? '') : '');
    const location = valueAt(columns.location);
    const mobName = valueAt(columns.mobName);
    const hpRaw = valueAt(columns.hp);
    const mobIdRaw = valueAt(columns.mobId);
    const etcName = valueAt(columns.etcName);
    const etcIdRaw = valueAt(columns.etcId);
    const dropRaw = valueAt(columns.dropRate);
    const hp = Number(hpRaw);
    const dropRate = Number(dropRaw);
    if (!location || !mobName || !Number.isFinite(hp)) continue;

    const id = `${location}::${mobName}::${hp}`;
    let mob = mobs.get(id);
    if (!mob) {
      mob = { id, location, name: mobName, hp, mobId: mobIdRaw, drops: [] };
      mobs.set(id, mob);
    }
    if (etcName) {
      mob.drops.push({
        etcName,
        dropRate: Number.isFinite(dropRate) ? dropRate : 0,
        etcId: etcIdRaw,
      });
    }
  }

  return [...mobs.values()];
}
