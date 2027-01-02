import { useEffect, useMemo, useState } from 'react';
import {
  GEAR_CATALOGUE,
  GEAR_CATALOGUE_CLASS_LABELS,
  GEAR_CATALOGUE_CLASS_ORDER,
  GEAR_CATALOGUE_SERIES_OPTIONS,
  GEAR_CATALOGUE_SOURCE_CATEGORY_LABELS,
  GEAR_CATALOGUE_SOURCE_CATEGORY_ORDER,
  GEAR_PRIME_STAGE_DEFINITIONS,
  getGearCatalogueDefaultMainStat,
  getGearCatalogueDetail,
  type GearCatalogueDetail,
  type GearCatalogueEntry,
} from '../domain/gearCatalogue';
import type {
  GearPrimaryStat,
  GearPrimeStageKey,
} from '../domain/gearProgression';
import { formatNumber } from '../format';
import { HelpHint } from './HelpHint';

const PRIMARY_STATS: GearPrimaryStat[] = ['str', 'dex', 'int', 'luk'];
const PRIMARY_STAT_LABELS: Record<GearPrimaryStat, string> = {
  str: 'STR',
  dex: 'DEX',
  int: 'INT',
  luk: 'LUK',
};
const JOB_CLASSES = GEAR_CATALOGUE_CLASS_ORDER.filter(
  (key) => key !== 'common',
);
const CATEGORY_OPTIONS = Array.from(
  new Set(GEAR_CATALOGUE.entries.map((entry) => entry.categoryLabel)),
).sort((a, b) => a.localeCompare(b));


function GearCatalogueIcon({
  entry,
  large = false,
}: {
  entry: GearCatalogueEntry;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className={`gear-catalogue-icon-fallback${large ? ' is-large' : ''}`}
        aria-hidden="true"
      >
        {entry.name.slice(0, 1)}
      </span>
    );
  }
  return (
    <img
      className={`gear-catalogue-icon${large ? ' is-large' : ''}`}
      src={entry.iconPath}
      alt=""
      loading={large ? undefined : 'lazy'}
      onError={() => setFailed(true)}
    />
  );
}

function formatStageValue(value: number | null): string {
  return value === null ? '—' : formatNumber(value, 0);
}

function formatBaseRollRange(
  baseMin: number | null,
  baseMax: number | null,
): string {
  if (baseMin === null || baseMax === null || baseMin === baseMax) return '';
  return `(${formatNumber(baseMin, 0)}~${formatNumber(baseMax, 0)})`;
}

function componentSummary(
  detail: GearCatalogueDetail,
  stageKey: GearPrimeStageKey,
): string {
  const stage = detail.stages.find((entry) => entry.key === stageKey);
  if (!stage || stage.primaryValue === null || stage.attackValue === null) {
    return 'Unavailable for this item';
  }
  const parts = stage.components
    .filter(
      (component) =>
        component.primaryValue !== 0 || component.attackValue !== 0,
    )
    .map((component) => {
      const values: string[] = [];
      if (component.primaryValue !== 0) {
        values.push(
          `+${formatNumber(component.primaryValue, 0)} ${detail.primaryLabel}`,
        );
      }
      if (component.attackValue !== 0) {
        values.push(
          `+${formatNumber(component.attackValue, 0)} ${detail.attackLabel}`,
        );
      }
      return `${component.label} ${values.join(' / ')}`;
    });
  return parts.length > 0 ? parts.join(' · ') : 'No additions at this stage';
}

function getInitialCatalogueItemId(): string {
  if (typeof window === 'undefined') {
    return GEAR_CATALOGUE.entries[0]?.itemId ?? '';
  }
  const requested = new URLSearchParams(window.location.search).get('item');
  if (requested && GEAR_CATALOGUE.byId.has(requested)) return requested;
  return GEAR_CATALOGUE.entries[0]?.itemId ?? '';
}

export function GearCatalogueTab() {
  const [query, setQuery] = useState('');
  const [sourceCategoryFilter, setSourceCategoryFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [seriesFilter, setSeriesFilter] = useState('all');
  const [selectedItemId, setSelectedItemId] = useState(
    getInitialCatalogueItemId,
  );
  const [mainStat, setMainStat] = useState<GearPrimaryStat>(() => {
    const entry = GEAR_CATALOGUE.byId.get(getInitialCatalogueItemId());
    return entry ? getGearCatalogueDefaultMainStat(entry) : 'str';
  });
  const [stage, setStage] = useState<GearPrimeStageKey>('clean');

  useEffect(() => {
    const entry = GEAR_CATALOGUE.byId.get(selectedItemId);
    if (entry) {
      setMainStat(getGearCatalogueDefaultMainStat(entry));
    }
  }, [selectedItemId]);

  const filteredGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return GEAR_CATALOGUE.groups
      .map((group) => {
        const classes = group.classes
          .map((classGroup) => ({
            ...classGroup,
            items: classGroup.items.filter(
              (entry) =>
                (!needle ||
                  entry.name.toLowerCase().includes(needle) ||
                  entry.itemId.includes(needle)) &&
                (sourceCategoryFilter === 'all' ||
                  entry.sourceCategory === sourceCategoryFilter) &&
                (categoryFilter === 'all' ||
                  entry.categoryLabel === categoryFilter) &&
                (seriesFilter === 'all' || entry.series === seriesFilter),
            ),
          }))
          .filter((classGroup) => classGroup.items.length > 0);
        return {
          ...group,
          classes,
          filteredCount: classes.reduce(
            (sum, classGroup) => sum + classGroup.items.length,
            0,
          ),
        };
      })
      .filter((group) => group.filteredCount > 0);
  }, [query, sourceCategoryFilter, categoryFilter, seriesFilter]);

  const filteredCategories = useMemo(
    () =>
      GEAR_CATALOGUE_SOURCE_CATEGORY_ORDER.map((sourceCategory) => ({
        sourceCategory,
        label: GEAR_CATALOGUE_SOURCE_CATEGORY_LABELS[sourceCategory],
        groups: filteredGroups.filter(
          (group) => group.sourceCategory === sourceCategory,
        ),
      })).filter((category) => category.groups.length > 0),
    [filteredGroups],
  );
  const visibleCount = filteredGroups.reduce(
    (sum, group) => sum + group.filteredCount,
    0,
  );
  useEffect(() => {
    if (!selectedItemId || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('item') === selectedItemId) return;
    url.searchParams.set('item', selectedItemId);
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [selectedItemId]);

  const detail = useMemo(
    () => getGearCatalogueDetail(selectedItemId, mainStat),
    [selectedItemId, mainStat],
  );
  const activeStage: GearPrimeStageKey =
    detail && !detail.availableStages.includes(stage) ? 'clean' : stage;
  useEffect(() => {
    if (activeStage !== stage) setStage(activeStage);
  }, [activeStage, stage]);
  const availableStageDefinitions = detail
    ? GEAR_PRIME_STAGE_DEFINITIONS.filter((definition) =>
        detail.availableStages.includes(definition.key),
      )
    : [];
  const displayStageLabel = (stageKey: GearPrimeStageKey) => {
    if (stageKey === 'preScroll' && detail && detail.totalSlots === 0) {
      return 'Final';
    }
    return (
      GEAR_PRIME_STAGE_DEFINITIONS.find(
        (definition) => definition.key === stageKey,
      )?.label ?? stageKey
    );
  };
  const selectedStageDefinition = GEAR_PRIME_STAGE_DEFINITIONS.find(
    (definition) => definition.key === activeStage,
  );
  const selectedStage = detail?.stages.find(
    (entry) => entry.key === activeStage,
  );

  return (
    <div className="gear-catalogue-page">
      <section className="card gear-catalogue-header-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Gear Catalogue</h2>
            <HelpHint text="Browse the gear included in the curated KuroMS progression dataset. Items are split into Crafted (boss sets crafted using boss materials), Boss drops (direct boss gear drops), and Non-boss categories, then grouped by boss/set and equipment type and divided by base class. Use the search, gear source, item category, and boss series filters to narrow the directory. Select a piece to view its stat window and toggle through Clean, Crafted, Pre-scroll, Post-scroll, and Fused prime stages. Use the main-stat selector to preview scroll rules, Superior gems, and other main-stat-dependent prime values." />
          </div>
          <span className="badge">{GEAR_CATALOGUE.entries.length} gear items</span>
        </div>
        <p className="gear-catalogue-intro">
          Search curated gear by name or filter by Crafted, Boss drops, Non-boss,
          item category, and boss series; then select an item to inspect its stat
          window and stage-by-stage prime values.
        </p>
      </section>

      <div className="gear-catalogue-layout">
        <section
          className="card gear-catalogue-detail-card"
          aria-labelledby="gear-catalogue-detail-title"
        >
          {detail ? (
            <>
              <div className="card-header">
                <div className="card-title">
                  <h2 id="gear-catalogue-detail-title">{detail.entry.name}</h2>
                  <HelpHint text="Stat window preview for the selected gear piece. Stage values use the same cumulative max-prime calculation as Gear Audit's Check Prime for each stage view. Parentheses show the curated base roll range where a stat rolls on the base item." />
                </div>
                <span className="badge">{detail.entry.groupLabel}</span>
              </div>

              <div className="gear-catalogue-detail-controls">
                <label
                  className="gear-catalogue-main-stat-field"
                  title="Defaults to the selected gear's class; universal and Pirate gear use the highest base stat (STR on ties)."
                >
                  <span>Preview main stat</span>
                  <select
                    value={mainStat}
                    aria-label="Preview main stat"
                    onChange={(event) =>
                      setMainStat(event.target.value as GearPrimaryStat)
                    }
                  >
                    {PRIMARY_STATS.map((stat) => (
                      <option key={stat} value={stat}>
                        {PRIMARY_STAT_LABELS[stat]}
                      </option>
                    ))}
                  </select>
                </label>
                <div
                  className="gear-catalogue-stage-controls"
                  role="group"
                  aria-label="Prime stage preview"
                >
                  <span>Stage</span>
                  <div className="gear-catalogue-stage-buttons">
                    {availableStageDefinitions.map((definition) => (
                      <button
                        key={definition.key}
                        type="button"
                        className={
                          activeStage === definition.key
                            ? 'is-selected'
                            : undefined
                        }
                        aria-pressed={activeStage === definition.key}
                        title={definition.legend}
                        onClick={() => setStage(definition.key)}
                      >
                        {displayStageLabel(definition.key)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <article className="gear-stat-window">
                <div className="gear-stat-window-head">
                  <div className="gear-stat-window-icon">
                    <GearCatalogueIcon
                      key={detail.entry.itemId}
                      entry={detail.entry}
                      large
                    />
                  </div>
                  <div className="gear-stat-window-title">
                    <h3>{detail.entry.name}</h3>
                    <p>
                      {detail.entry.categoryLabel}
                      {detail.entry.sets.length > 0
                        ? ` · ${detail.entry.sets
                            .map((set) => set.label)
                            .join(' / ')}`
                        : ''}
                    </p>
                    <div className="gear-stat-window-badges">
                      <span className="gear-mini-badge">
                        {detail.entry.sourceCategoryLabel}
                      </span>
                      {detail.entry.isSuperior && (
                        <span className="gear-mini-badge">Superior</span>
                      )}
                      {detail.isFusible && (
                        <span className="gear-mini-badge">Fusible</span>
                      )}
                      {!detail.canScroll && (
                        <span className="gear-mini-badge">Cannot scroll</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="gear-stat-window-requirements">
                  <span>
                    <em>REQ LEV</em> {detail.entry.reqLevel ?? '—'}
                  </span>
                  {(['str', 'dex', 'int', 'luk'] as const).map((stat) => (
                    <span key={stat}>
                      <em>REQ {stat.toUpperCase()}</em>{' '}
                      {detail.entry.reqStats[stat] ?? 0}
                    </span>
                  ))}
                </div>
                <div className="gear-stat-class-line">
                  {JOB_CLASSES.map((classKey) => {
                    const active =
                      detail.entry.classKeys.includes('common') ||
                      detail.entry.classKeys.includes(classKey);
                    return (
                      <span
                        key={classKey}
                        className={active ? 'is-active' : undefined}
                      >
                        {GEAR_CATALOGUE_CLASS_LABELS[classKey]}
                      </span>
                    );
                  })}
                </div>

                <div className="gear-stat-window-divider" />

                <ul
                  className="gear-stat-window-stats"
                  aria-label="Item stats at selected prime stage"
                >
                  {detail.statRows.map((row) => {
                    const value = row.values[activeStage];
                    const range = formatBaseRollRange(
                      row.baseMin,
                      row.baseMax,
                    );
                    return (
                      <li key={row.key} title={componentSummary(detail, stage)}>
                        <span className="gear-stat-window-stat-label">
                          {row.label}
                        </span>
                        <strong>{formatStageValue(value)}</strong>
                        {range && (
                          <span className="gear-stat-window-stat-range">
                            {range}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <div className="gear-stat-window-divider" />

                <div className="gear-stat-window-footer">
                  <span>
                    <em>Upgrade slots</em> {detail.tuc}
                    {detail.hammerSlots > 0
                      ? ` (+${detail.hammerSlots} hammer = ${detail.totalSlots} total)`
                      : ''}
                  </span>
                  <span>
                    <em>Set</em>{' '}
                    {detail.entry.sets.length > 0
                      ? detail.entry.sets.map((set) => set.label).join(' / ')
                      : '—'}
                  </span>
                  <span>
                    <em>Fused action</em>{' '}
                    {detail.isFusible
                      ? `Fusible${detail.donorName ? ` · donor ${detail.donorName}` : ''}`
                      : 'Not fusible'}
                  </span>
                </div>
                {detail.description && (
                  <p className="gear-stat-window-description">
                    {detail.description}
                  </p>
                )}
              </article>

              <p className="gear-catalogue-stage-note" role="status">
                Showing{' '}
                <strong>{displayStageLabel(activeStage)}</strong>{' '}
                ({selectedStageDefinition?.legend}) for{' '}
                <strong>{PRIMARY_STAT_LABELS[mainStat]}</strong> main stat
                {activeStage === 'fused' && detail.donorName
                  ? ` — includes the fusion donor bonus from ${detail.donorName}.`
                  : '.'}
              </p>

              {selectedStage && (
                <div className="gear-catalogue-stage-breakdown">
                  <h3>
                    {displayStageLabel(activeStage)} breakdown ·{' '}
                    {detail.primaryLabel} / {detail.attackLabel}
                  </h3>
                  {selectedStage.primaryValue === null ||
                  selectedStage.attackValue === null ? (
                    <p className="sim-placeholder">
                      Unavailable for this item.
                    </p>
                  ) : (
                    <ul>
                      {selectedStage.components
                        .filter(
                          (component) =>
                            component.primaryValue !== 0 ||
                            component.attackValue !== 0,
                        )
                        .map((component) => (
                          <li
                            key={component.key}
                            title={
                              [
                                component.primaryDetail,
                                component.attackDetail,
                              ]
                                .filter(
                                  (value, index, values): value is string =>
                                    Boolean(value) && values.indexOf(value) === index,
                                )
                                .join(' · ') || undefined
                            }
                          >
                            <span>{component.label}</span>
                            <strong>
                              {[
                                component.primaryValue !== 0
                                  ? `+${formatNumber(component.primaryValue, 0)} ${detail.primaryLabel}`
                                  : null,
                                component.attackValue !== 0
                                  ? `+${formatNumber(component.attackValue, 0)} ${detail.attackLabel}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' / ')}
                            </strong>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="gear-catalogue-detail-meta">
                <h3>Details</h3>
                <dl>
                  <dt>Item ID</dt>
                  <dd>{detail.entry.itemId}</dd>
                  <dt>Category</dt>
                  <dd>{detail.entry.categoryLabel}</dd>
                  <dt>Gear source</dt>
                  <dd>{detail.entry.sourceCategoryLabel}</dd>
                  <dt>Classes</dt>
                  <dd>{detail.entry.classLabels.join(' / ')}</dd>
                  <dt>Set</dt>
                  <dd>
                    {detail.entry.sets.length > 0
                      ? detail.entry.sets
                          .map((set) => set.label)
                          .join(' / ')
                      : '—'}
                  </dd>
                  <dt>Progression source</dt>
                  <dd>
                    {detail.entry.sourceLabels.length > 0
                      ? detail.entry.sourceLabels.join(' · ')
                      : '—'}
                  </dd>
                  <dt>Slots</dt>
                  <dd>
                    {detail.tuc} upgrade slots
                    {detail.hammerSlots > 0
                      ? ` + ${detail.hammerSlots} hammer slots = ${detail.totalSlots} total`
                      : ''}
                  </dd>
                  <dt>Superior</dt>
                  <dd>{detail.entry.isSuperior ? 'Yes' : 'No'}</dd>
                  <dt>Fusible</dt>
                  <dd>{detail.isFusible ? 'Yes' : 'No'}</dd>
                  {detail.donorName && (
                    <>
                      <dt>Fusion donor</dt>
                      <dd>{detail.donorName}</dd>
                    </>
                  )}
                </dl>
              </div>
            </>
          ) : (
            <p className="sim-placeholder">
              Select a piece of gear from the directory to view its details.
            </p>
          )}
        </section>
        <section className="card gear-catalogue-directory-card">
          <div className="card-header">
            <div className="card-title">
              <h3>Directory</h3>
            </div>
            <span className="badge">
              {visibleCount} of {GEAR_CATALOGUE.entries.length} items
            </span>
          </div>
          <div className="gear-catalogue-filter-row">
            <label className="gear-catalogue-search-field">
              <span>Search gear by name</span>
              <input
                type="search"
                value={query}
                placeholder="e.g. Raven Horn Baselard"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <label className="gear-catalogue-filter-field">
              <span>Gear source</span>
              <select
                value={sourceCategoryFilter}
                aria-label="Filter by gear source"
                onChange={(event) =>
                  setSourceCategoryFilter(event.target.value)
                }
              >
                <option value="all">All gear</option>
                {GEAR_CATALOGUE_SOURCE_CATEGORY_ORDER.map((category) => (
                  <option key={category} value={category}>
                    {GEAR_CATALOGUE_SOURCE_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
            </label>
            <label className="gear-catalogue-filter-field">
              <span>Item category</span>
              <select
                value={categoryFilter}
                aria-label="Filter by item category"
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="all">All categories</option>
                {CATEGORY_OPTIONS.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label className="gear-catalogue-filter-field">
              <span>Boss series</span>
              <select
                value={seriesFilter}
                aria-label="Filter by boss series"
                onChange={(event) => setSeriesFilter(event.target.value)}
              >
                <option value="all">All boss series</option>
                {GEAR_CATALOGUE_SERIES_OPTIONS.map((series) => (
                  <option key={series} value={series}>
                    {series}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="gear-catalogue-directory-list">
            {filteredGroups.length === 0 ? (
              <p className="gear-catalogue-empty" role="status">
                No gear matches the current search or filters.
              </p>
            ) : (
              filteredCategories.map((categoryBlock) => (
                <section
                  key={categoryBlock.sourceCategory}
                  className="gear-catalogue-source-category"
                  aria-labelledby={`gear-catalogue-source-${categoryBlock.sourceCategory}`}
                >
                  <h4
                    className="gear-catalogue-source-category-heading"
                    id={`gear-catalogue-source-${categoryBlock.sourceCategory}`}
                  >
                    {categoryBlock.label}
                  </h4>
                  {categoryBlock.groups.map((group) => (
                    <section
                      key={group.id}
                      className="gear-catalogue-group"
                      aria-labelledby={`gear-catalogue-group-${group.id}`}
                    >
                      <div className="gear-catalogue-group-heading">
                        <h5 id={`gear-catalogue-group-${group.id}`}>
                          {group.label}
                        </h5>
                        <span>{group.filteredCount}</span>
                      </div>
                      {group.classes.map((classGroup) => (
                        <div
                          key={classGroup.key}
                          className="gear-catalogue-class-group"
                        >
                          <h6>
                            {classGroup.label}{' '}
                            <span>({classGroup.items.length})</span>
                          </h6>
                          <div className="gear-catalogue-item-list">
                            {classGroup.items.map((entry) => (
                              <button
                                key={entry.itemId}
                                type="button"
                                className={`gear-catalogue-item${
                                  entry.itemId === selectedItemId
                                    ? ' is-selected'
                                    : ''
                                }`}
                                aria-pressed={entry.itemId === selectedItemId}
                                onClick={() => setSelectedItemId(entry.itemId)}
                              >
                                <GearCatalogueIcon entry={entry} />
                                <span className="gear-catalogue-item-main">
                                  <strong>{entry.name}</strong>
                                  <small>
                                    {entry.categoryLabel} · Req Lv{' '}
                                    {entry.reqLevel ?? '—'}
                                  </small>
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </section>
                  ))}
                </section>
              ))
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
