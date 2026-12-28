import type { CharacterInfoGearItem } from '../domain/characterInfo';
import { getIncompleteGearScrollProgress } from '../domain/characterInfo';
import { formatNumber } from '../format';

export function GearScrollBadge({
  item,
}: {
  item: Pick<CharacterInfoGearItem, 'upgrades' | 'slotsLeft'>;
}) {
  const progress = getIncompleteGearScrollProgress(item);
  if (!progress) return null;
  const label = `${formatNumber(progress.used, 0)} of ${formatNumber(
    progress.total,
    0,
  )} scroll slots used · ${formatNumber(progress.left, 0)} left`;
  return (
    <span
      className="gear-scroll-badge"
      title={label}
      aria-label={label}
    >
      {formatNumber(progress.used, 0)}/{formatNumber(progress.total, 0)}
    </span>
  );
}
