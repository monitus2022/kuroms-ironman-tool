import type { Bucket, Num, SkillSet } from '../domain/types';
import { newId } from './defaults';
import type { LegacyBucketInput } from './types';

export function mergeBuckets(fallback: Bucket[], incoming: unknown): Bucket[] {
  if (!Array.isArray(incoming)) return fallback;
  return incoming
    .filter((item): item is LegacyBucketInput => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : newId('bucket'),
      name: typeof item.name === 'string' ? item.name : '',
      value: typeof item.value === 'number' || item.value === '' ? item.value : '',
      ...(typeof item.bossOnly === 'boolean'
        ? { bossOnly: item.bossOnly }
        : {}),
    }));
}

export function normalizeGearPlaceholderNames(buckets: Bucket[]): Bucket[] {
  return buckets.map((bucket) =>
    bucket.name.trim() === 'Gear / source' ? { ...bucket, name: '' } : bucket,
  );
}

export function normalizeSkillMultipliers(
  incoming: unknown,
  fallback: Bucket[] = [],
): Bucket[] {
  return mergeBuckets(fallback, incoming).map((bucket) => ({
    ...bucket,
    bossOnly: bucket.bossOnly === true,
  }));
}

export function splitGuildBucket(
  buckets: Bucket[],
  fallbackValue: Num,
): { guild: Num; gear: Bucket[] } {
  const guildIndex = buckets.findIndex((bucket) => {
    const name = bucket.name.trim().toLowerCase();
    return bucket.id.endsWith('-guild') || name === 'guild skill';
  });
  if (guildIndex === -1) {
    return { guild: fallbackValue, gear: buckets };
  }
  return {
    guild: buckets[guildIndex].value,
    gear: buckets.filter((_, index) => index !== guildIndex),
  };
}

export function normalizeSkillSet(incoming: unknown, defaults: SkillSet): SkillSet {
  if (!incoming || typeof incoming !== 'object') return defaults;
  const parsed = incoming as Partial<SkillSet>;
  return {
    signature:
      parsed.signature && typeof parsed.signature === 'object'
        ? { ...defaults.signature, ...parsed.signature }
        : defaults.signature,
    fma:
      parsed.fma && typeof parsed.fma === 'object'
        ? { ...defaults.fma, ...parsed.fma }
        : defaults.fma,
    extras: Array.isArray(parsed.extras) ? parsed.extras : defaults.extras,
    signatureCastMode: parsed.signatureCastMode === 'manual' ? 'manual' : 'meter',
    meterSignatureCasts:
      parsed.meterSignatureCasts === '' || typeof parsed.meterSignatureCasts === 'number'
        ? parsed.meterSignatureCasts
        : defaults.meterSignatureCasts,
    meterFmaCasts:
      parsed.meterFmaCasts === '' || typeof parsed.meterFmaCasts === 'number'
        ? parsed.meterFmaCasts
        : defaults.meterFmaCasts,
  };
}
