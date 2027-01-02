import { GEAR_CATALOGUE } from '../domain/gearCatalogue';
import { getGearCatalogueItemPath } from '../routing';
import type { SiteMode } from '../siteMode';

export function GearCatalogueItemLink({
  mode,
  itemId,
  name,
}: {
  mode: SiteMode;
  itemId: string | number | null;
  name: string;
}) {
  const normalizedId = itemId === null ? null : String(itemId);
  if (!normalizedId || !GEAR_CATALOGUE.byId.has(normalizedId)) {
    return <span>{name}</span>;
  }
  return (
    <a
      className="gear-item-link"
      href={getGearCatalogueItemPath(mode, normalizedId)}
      title={`Open ${name} in Gear Catalogue`}
    >
      {name}
    </a>
  );
}
