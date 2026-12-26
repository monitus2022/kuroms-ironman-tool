import type { Bucket } from '../domain/types';
import { NumInput } from './NumInput';

interface BucketListProps {
  buckets: Bucket[];
  onChange: (buckets: Bucket[]) => void;
  addLabel: string;
  newRowName: string;
  ariaLabelPrefix: string;
  namePlaceholder?: string;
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
}: BucketListProps) {
  const update = (id: string, patch: Partial<Bucket>) => {
    onChange(buckets.map((bucket) => (bucket.id === id ? { ...bucket, ...patch } : bucket)));
  };

  const remove = (id: string) => {
    onChange(buckets.filter((bucket) => bucket.id !== id));
  };

  const add = () => {
    onChange([...buckets, { id: makeBucketId(), name: newRowName, value: 0 }]);
  };

  return (
    <>
      <div className="bucket-list">
        {buckets.map((bucket) => (
          <div className="bucket-row" key={bucket.id}>
            <input
              type="text"
              value={bucket.name}
              placeholder={namePlaceholder}
              aria-label={`${ariaLabelPrefix} name`}
              onChange={(event) => update(bucket.id, { name: event.target.value })}
            />
            <div className="input-with-suffix">
              <NumInput
                value={bucket.value}
                min={0}
                step="any"
                aria-label={`${bucket.name || ariaLabelPrefix} percent`}
                onValueChange={(value) => update(bucket.id, { value })}
              />
              <span>%</span>
            </div>
            <button
              type="button"
              className="icon-button"
              title="Remove row"
              aria-label={`Remove ${bucket.name || ariaLabelPrefix}`}
              onClick={() => remove(bucket.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="secondary-button" onClick={add}>
        + {addLabel}
      </button>
    </>
  );
}
