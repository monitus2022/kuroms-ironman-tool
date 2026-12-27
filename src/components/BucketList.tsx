import type { Bucket } from '../domain/types';
import { NumInput } from './NumInput';

interface BucketListProps {
  buckets: Bucket[];
  onChange: (buckets: Bucket[]) => void;
  addLabel: string;
  newRowName: string;
  ariaLabelPrefix: string;
  namePlaceholder?: string;
  showBossOnlyToggle?: boolean;
  bucketBadges?: Record<string, string>;
}

function makeBucketId(): string {
  return `bucket-${Math.random().toString(36).slice(2, 9)}`;
}

export function BucketList({
  buckets,
  onChange,
  addLabel,
  newRowName,
  ariaLabelPrefix,
  namePlaceholder = 'Source name',
  showBossOnlyToggle = false,
  bucketBadges,
}: BucketListProps) {
  const update = (id: string, patch: Partial<Bucket>) => {
    onChange(buckets.map((bucket) => (bucket.id === id ? { ...bucket, ...patch } : bucket)));
  };

  const remove = (id: string) => {
    onChange(buckets.filter((bucket) => bucket.id !== id));
  };

  const add = () => {
    onChange([
      ...buckets,
      {
        id: makeBucketId(),
        name: newRowName,
        value: 0,
        ...(showBossOnlyToggle ? { bossOnly: false } : {}),
      },
    ]);
  };

  const labelCounts = new Map<string, number>();
  for (const bucket of buckets) {
    const base = bucket.name.trim() || ariaLabelPrefix;
    const key = base.toLowerCase();
    labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
  }

  return (
    <>
      <div className="bucket-list">
        {buckets.map((bucket, index) => {
          const rowNumber = index + 1;
          const trimmedName = bucket.name.trim();
          const base = trimmedName || ariaLabelPrefix;
          const rowLabel =
            (labelCounts.get(base.toLowerCase()) ?? 0) > 1
              ? `${base} ${rowNumber}`
              : base;
          return (
            <div
              className={`bucket-row${
                showBossOnlyToggle ? ' bucket-row-scoped' : ''
              }`}
              key={bucket.id}
            >
              <div className="bucket-name-cell">
                <input
                  type="text"
                  value={bucket.name}
                  placeholder={namePlaceholder}
                  aria-label={`${ariaLabelPrefix} ${rowNumber} name`}
                  onChange={(event) => update(bucket.id, { name: event.target.value })}
                />
                {bucketBadges?.[bucket.id] && (
                  <span className="bucket-default-badge">
                    {bucketBadges[bucket.id]}
                  </span>
                )}
              </div>
              <div className="input-with-suffix">
                <NumInput
                  value={bucket.value}
                  min={0}
                  step="any"
                  aria-label={`${rowLabel} percent`}
                  onValueChange={(value) => update(bucket.id, { value })}
                />
                <span>%</span>
              </div>
              {showBossOnlyToggle && (
                <label
                  className="bucket-scope-toggle"
                  title="Apply only in Boss Calculator single-target mode; ignored in Farming"
                >
                  <input
                    type="checkbox"
                    checked={bucket.bossOnly === true}
                    aria-label={`${rowLabel} boss only`}
                    onChange={(event) =>
                      update(bucket.id, { bossOnly: event.target.checked })
                    }
                  />
                  <span>Boss only</span>
                </label>
              )}
              <button
                type="button"
                className="icon-button"
                title="Remove row"
                aria-label={`Remove ${rowLabel}`}
                onClick={() => remove(bucket.id)}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
      <button type="button" className="secondary-button" onClick={add}>
        + {addLabel}
      </button>
    </>
  );
}
