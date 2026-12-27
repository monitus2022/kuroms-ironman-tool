export const CHARACTER_INFO_API_BASE =
  'https://playkuro.com/api/rankings/card/by-name';

export type CharacterInfoErrorKind =
  | 'empty'
  | 'not-found'
  | 'timeout'
  | 'network'
  | 'server'
  | 'invalid';

export class CharacterInfoLookupError extends Error {
  kind: CharacterInfoErrorKind;
  status: number | null;

  constructor(
    kind: CharacterInfoErrorKind,
    message: string,
    status: number | null = null,
  ) {
    super(message);
    this.name = 'CharacterInfoLookupError';
    this.kind = kind;
    this.status = status;
  }
}

export interface CharacterInfoGearItem {
  position: number | null;
  itemId: number | null;
  name: string;
  slot: string;
  slotIndex: number | null;
  layer: string;
  group: string;
  cosmetic: boolean;
  stats: Record<string, number>;
  upgrades: number | null;
  slotsLeft: number | null;
  hammers: number | null;
  itemLevel: number | null;
  gems: number | null;
}

export interface CharacterInfoCard {
  id: number | null;
  name: string;
  level: number;
  exp: number | null;
  expToNext: number | null;
  expRemaining: number | null;
  expPercent: number | null;
  maxLevel: number | null;
  job: number | null;
  fame: number | null;
  rank: number | null;
  guildName: string;
  mapName: string;
  created: string;
  generatedAt: string;
  stats: {
    str: number | null;
    dex: number | null;
    int: number | null;
    luk: number | null;
    maxHp: number | null;
    maxMp: number | null;
  };
  ironman: {
    mode: number | null;
    deaths: number | null;
    bossesKilled: number | null;
    playtimeMs: number | null;
    startDate: string;
  };
  grinding: {
    avgPerDay: number | null;
    etaDays: number | null;
    lastFullWeekExp: number | null;
  };
  equipment: {
    gear: CharacterInfoGearItem[];
    cosmetic: CharacterInfoGearItem[];
    pet: CharacterInfoGearItem[];
  };
}

const JOB_LABELS: Record<number, string> = {
  0: 'Beginner',
  100: 'Swordsman',
  110: 'Fighter',
  111: 'Crusader',
  112: 'Hero',
  120: 'Page',
  121: 'White Knight',
  122: 'Paladin',
  130: 'Spearman',
  131: 'Dragon Knight',
  132: 'Dark Knight',
  200: 'Magician',
  210: 'F/P Wizard',
  211: 'F/P Mage',
  212: 'F/P Arch Mage',
  220: 'I/L Wizard',
  221: 'I/L Mage',
  222: 'I/L Arch Mage',
  230: 'Cleric',
  231: 'Priest',
  232: 'Bishop',
  300: 'Archer',
  310: 'Hunter',
  311: 'Ranger',
  312: 'Bowmaster',
  320: 'Crossbowman',
  321: 'Sniper',
  322: 'Marksman',
  400: 'Thief',
  410: 'Assassin',
  411: 'Hermit',
  412: 'Night Lord',
  420: 'Bandit',
  421: 'Chief Bandit',
  422: 'Shadower',
  430: 'Blade Recruit',
  431: 'Blade Acolyte',
  432: 'Blade Specialist',
  433: 'Blade Lord',
  434: 'Dual Blade',
  500: 'Pirate',
  510: 'Brawler',
  511: 'Marauder',
  512: 'Buccaneer',
  520: 'Gunslinger',
  521: 'Outlaw',
  522: 'Corsair',
  530: 'Cannoneer',
  531: 'Cannon Trooper',
  532: 'Cannon Master',
};

const EQUIPMENT_SLOT_LABELS: Record<string, string> = {
  weapon: 'Weapon',
  secondary: 'Secondary',
  shield: 'Shield',
  cap: 'Hat',
  faceAcc: 'Face Accessory',
  eyeAcc: 'Eye Accessory',
  earrings: 'Earrings',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  gloves: 'Gloves',
  cape: 'Cape',
  pendant: 'Pendant',
  ring: 'Ring',
  belt: 'Belt',
  shoulder: 'Shoulder',
  pocket: 'Pocket',
  medal: 'Medal',
  badge: 'Badge',
  emblem: 'Emblem',
  townEmblem: 'Town Emblem',
  title: 'Title',
  gem: 'Gem',
  totem: 'Totem',
  android: 'Android',
  heart: 'Heart',
  saddle: 'Saddle',
  other: 'Other',
};

const GEAR_STAT_LABELS: Array<[string, string]> = [
  ['str', 'STR'],
  ['dex', 'DEX'],
  ['int', 'INT'],
  ['luk', 'LUK'],
  ['hp', 'Max HP'],
  ['mp', 'Max MP'],
  ['watk', 'Watt'],
  ['matk', 'Matt'],
  ['wdef', 'Weapon def.'],
  ['mdef', 'Magic def.'],
  ['acc', 'Accuracy'],
  ['avoid', 'Avoidability'],
  ['speed', 'Speed'],
  ['jump', 'Jump'],
  ['critChance', 'Crit rate'],
  ['critDamage', 'Crit damage'],
];

export function normalizeCharacterIgn(value: string): string {
  return value.trim();
}

export function getCharacterJobLabel(job: number | null): string {
  if (job === null) return 'Unknown job';
  return JOB_LABELS[job] ?? `Job ${job}`;
}

function getBaseEquipmentSlotLabel(slot: string, itemName = ''): string {
  if (slot === 'other') {
    if (/spirit/i.test(itemName)) return 'Spirit';
    if (/^arcane symbol/i.test(itemName)) return 'Arcane Symbol';
  }
  return (
    EQUIPMENT_SLOT_LABELS[slot] ??
    slot.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (char) => char.toUpperCase())
  );
}

export function getEquipmentSlotLabel(
  slot: string,
  slotIndex: number | null,
  itemName?: string,
): string {
  const label = getBaseEquipmentSlotLabel(slot, itemName);
  return slotIndex !== null ? `${label} #${slotIndex}` : label;
}

/**
 * Build consistent display labels for every equipped item on a card. Duplicate
 * base slots (for example two Hats or four Pendants) are numbered sequentially
 * in card order, while single items keep their existing slot label.
 */
export function buildEquipmentSlotLabels(
  equipment: CharacterInfoCard['equipment'],
): Map<CharacterInfoGearItem, string> {
  const allItems = [
    ...equipment.gear,
    ...equipment.cosmetic,
    ...equipment.pet,
  ];
  const groups = new Map<string, CharacterInfoGearItem[]>();
  for (const item of allItems) {
    const base = getBaseEquipmentSlotLabel(item.slot, item.name);
    const group = groups.get(base);
    if (group) group.push(item);
    else groups.set(base, [item]);
  }
  const labels = new Map<CharacterInfoGearItem, string>();
  for (const [base, items] of groups) {
    if (items.length > 1) {
      items.forEach((item, index) => labels.set(item, `${base} #${index + 1}`));
    } else {
      const item = items[0];
      labels.set(item, getEquipmentSlotLabel(item.slot, item.slotIndex, item.name));
    }
  }
  return labels;
}

export function formatEquipmentStatLabel(statKey: string): string {
  const known = GEAR_STAT_LABELS.find(([key]) => key === statKey);
  if (known) return known[1];
  return statKey
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (char) => char.toUpperCase());
}

const IGNORED_TABLE_STAT_KEYS = new Set([
  'hp',
  'mp',
  'wdef',
  'mdef',
  'acc',
  'avoid',
  'speed',
  'jump',
]);

export function getEquipmentStatEntries(
  stats: Record<string, number>,
): Array<{ key: string; label: string; value: number }> {
  const orderedKeys = GEAR_STAT_LABELS.map(([key]) => key);
  const extraKeys = Object.keys(stats).filter((key) => !orderedKeys.includes(key));
  return [...orderedKeys, ...extraKeys]
    .filter((key) => typeof stats[key] === 'number' && stats[key] !== 0)
    .map((key) => ({
      key,
      label: formatEquipmentStatLabel(key),
      value: stats[key],
    }));
}

export function hasEquipmentTableStats(stats: Record<string, number>): boolean {
  return getEquipmentStatEntries(stats).some(
    (entry) => !IGNORED_TABLE_STAT_KEYS.has(entry.key),
  );
}

export function getAssumedMainStat(stats: {
  str: number | null;
  dex: number | null;
  int: number | null;
  luk: number | null;
}): 'str' | 'dex' | 'int' | 'luk' | null {
  const keys: Array<'str' | 'dex' | 'int' | 'luk'> = [
    'str',
    'dex',
    'int',
    'luk',
  ];
  let bestKey: 'str' | 'dex' | 'int' | 'luk' | null = null;
  let bestValue = 0;
  for (const key of keys) {
    const value = stats[key];
    if (
      value !== null &&
      Number.isFinite(value) &&
      value > bestValue
    ) {
      bestValue = value;
      bestKey = key;
    }
  }
  return bestKey;
}

export function getEmphasizedStatKeys(stats: {
  str: number | null;
  dex: number | null;
  int: number | null;
  luk: number | null;
}): string[] {
  const mainStat = getAssumedMainStat(stats);
  if (mainStat === null) return [];
  return [mainStat, mainStat === 'int' ? 'matk' : 'watk'];
}

export function getEquipmentStatColumns(
  items: CharacterInfoGearItem[],
): Array<{ key: string; label: string }> {
  const presentKeys = new Set<string>();
  for (const item of items) {
    for (const entry of getEquipmentStatEntries(item.stats)) {
      if (!IGNORED_TABLE_STAT_KEYS.has(entry.key)) {
        presentKeys.add(entry.key);
      }
    }
  }
  const knownKeys = GEAR_STAT_LABELS.map(([key]) => key).filter((key) =>
    presentKeys.has(key),
  );
  const extraKeys = [...presentKeys]
    .filter((key) => !knownKeys.includes(key))
    .sort((a, b) => a.localeCompare(b));
  return [...knownKeys, ...extraKeys].map((key) => ({
    key,
    label: formatEquipmentStatLabel(key),
  }));
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizeGearStats(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      result[key] = raw;
    }
  }
  return result;
}

function normalizeGearItems(value: unknown): CharacterInfoGearItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && !Array.isArray(item),
    )
    .map((item) => ({
      position: asFiniteNumber(item.position),
      itemId: asFiniteNumber(item.itemId),
      name: asString(item.name) || 'Unknown item',
      slot: asString(item.slot),
      slotIndex: asFiniteNumber(item.slotIndex),
      layer: asString(item.layer),
      group: asString(item.group),
      cosmetic: item.cosmetic === true,
      stats: normalizeGearStats(item.stats),
      upgrades: asFiniteNumber(item.upgrades),
      slotsLeft: asFiniteNumber(item.slotsLeft),
      hammers: asFiniteNumber(item.hammers),
      itemLevel: asFiniteNumber(item.itemLevel),
      gems: asFiniteNumber(item.gems),
    }));
}

function normalizeCharacterInfoPayload(raw: unknown): CharacterInfoCard {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CharacterInfoLookupError(
      'invalid',
      'Character lookup returned an unexpected response.',
    );
  }
  const data = raw as Record<string, unknown>;
  const name = asString(data.name);
  const level = asFiniteNumber(data.level);
  if (!name || level === null) {
    throw new CharacterInfoLookupError(
      'invalid',
      'Character lookup response did not include a name and level.',
    );
  }
  const stats =
    data.stats && typeof data.stats === 'object'
      ? (data.stats as Record<string, unknown>)
      : {};
  const ironman =
    data.ironman && typeof data.ironman === 'object'
      ? (data.ironman as Record<string, unknown>)
      : {};
  const grinding =
    data.grinding && typeof data.grinding === 'object'
      ? (data.grinding as Record<string, unknown>)
      : {};
  const equipment =
    data.equipment && typeof data.equipment === 'object'
      ? (data.equipment as Record<string, unknown>)
      : {};

  return {
    id: asFiniteNumber(data.id),
    name,
    level,
    exp: asFiniteNumber(data.exp),
    expToNext: asFiniteNumber(data.expToNext),
    expRemaining: asFiniteNumber(data.expRemaining),
    expPercent: asFiniteNumber(data.expPercent),
    maxLevel: asFiniteNumber(data.maxLevel),
    job: asFiniteNumber(data.job),
    fame: asFiniteNumber(data.fame),
    rank: asFiniteNumber(data.rank),
    guildName: asString(data.guildName),
    mapName: asString(data.mapName),
    created: asString(data.created),
    generatedAt: asString(data.generatedAt),
    stats: {
      str: asFiniteNumber(stats.str),
      dex: asFiniteNumber(stats.dex),
      int: asFiniteNumber(stats.int),
      luk: asFiniteNumber(stats.luk),
      maxHp: asFiniteNumber(stats.maxhp),
      maxMp: asFiniteNumber(stats.maxmp),
    },
    ironman: {
      mode: asFiniteNumber(ironman.mode),
      deaths: asFiniteNumber(ironman.deaths),
      bossesKilled: asFiniteNumber(ironman.bossesKilled),
      playtimeMs: asFiniteNumber(ironman.playtimeMs),
      startDate: asString(ironman.startDate),
    },
    grinding: {
      avgPerDay: asFiniteNumber(grinding.avgPerDay),
      etaDays: asFiniteNumber(grinding.etaDays),
      lastFullWeekExp: asFiniteNumber(grinding.lastFullWeekExp),
    },
    equipment: {
      gear: normalizeGearItems(equipment.gear),
      cosmetic: normalizeGearItems(equipment.cosmetic),
      pet: normalizeGearItems(equipment.pet),
    },
  };
}

export async function fetchCharacterInfo(
  ign: string,
  options: {
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  } = {},
): Promise<CharacterInfoCard> {
  const normalized = normalizeCharacterIgn(ign);
  if (!normalized) {
    throw new CharacterInfoLookupError('empty', 'Enter a character IGN first.');
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 12_000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchImpl(
      `${CHARACTER_INFO_API_BASE}/${encodeURIComponent(normalized)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      },
    );
  } catch (error) {
    if (controller.signal.aborted) {
      throw new CharacterInfoLookupError(
        'timeout',
        'Character lookup timed out.',
      );
    }
    throw new CharacterInfoLookupError(
      'network',
      error instanceof Error ? error.message : 'Network request failed.',
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 404) {
    throw new CharacterInfoLookupError(
      'not-found',
      'Player not found.',
      404,
    );
  }
  if (!response.ok) {
    throw new CharacterInfoLookupError(
      'server',
      `Character lookup failed with HTTP ${response.status}.`,
      response.status,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new CharacterInfoLookupError(
      'invalid',
      'Character lookup returned invalid JSON.',
    );
  }
  return normalizeCharacterInfoPayload(payload);
}

export function formatCharacterPlaytime(playtimeMs: number | null): string {
  if (playtimeMs === null || !Number.isFinite(playtimeMs) || playtimeMs < 0) {
    return '—';
  }
  const totalMinutes = Math.floor(playtimeMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours.toLocaleString('en-US')}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatCharacterGeneratedAt(generatedAt: string): string {
  if (!generatedAt) return '—';
  const parsed = new Date(generatedAt);
  if (Number.isNaN(parsed.getTime())) return generatedAt;
  return parsed.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
