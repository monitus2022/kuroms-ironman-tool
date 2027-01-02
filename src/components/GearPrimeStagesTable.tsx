import { Fragment, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  GEAR_PRIME_STAGE_DEFINITIONS,
  type AuditedGearItem,
  type GearPrimeStage,
  type GearPrimeStageComponent,
  type GearStatColumn,
} from '../domain/gearProgression';
import { formatNumber } from '../format';
import type { SiteMode } from '../siteMode';
import { GearCatalogueItemLink } from './GearCatalogueItemLink';
import { GearScrollBadge } from './GearScrollBadge';
import { HelpHint } from './HelpHint';
import { useStickyTableHeader } from './useStickyTableHeader';

function formatStageTotal(
  stage: GearPrimeStage | undefined,
  primaryLabel: string,
  attackLabel: string,
): string {
  if (
    !stage ||
    stage.primaryValue === null ||
    stage.attackValue === null
  ) {
    return '—';
  }
  return `${formatNumber(stage.primaryValue, 0)} ${primaryLabel} / ${formatNumber(stage.attackValue, 0)} ${attackLabel}`;
}

function formatComponentValues(
  component: GearPrimeStageComponent,
  primaryLabel: string,
  attackLabel: string,
): string {
  const parts: string[] = [];
  if (component.primaryValue !== 0) {
    parts.push(`+${formatNumber(component.primaryValue, 0)} ${primaryLabel}`);
  }
  if (component.attackValue !== 0) {
    parts.push(`+${formatNumber(component.attackValue, 0)} ${attackLabel}`);
  }
  return parts.length > 0 ? parts.join(' / ') : '0';
}

function componentTitle(
  component: GearPrimeStageComponent,
  primaryLabel: string,
  attackLabel: string,
): string {
  const details: string[] = [];
  if (component.primaryDetail) {
    details.push(`${primaryLabel}: ${component.primaryDetail}`);
  }
  if (
    component.attackDetail &&
    component.attackDetail !== component.primaryDetail
  ) {
    details.push(`${attackLabel}: ${component.attackDetail}`);
  }
  return details.length > 0
    ? `${component.label} — ${details.join(' · ')}`
    : component.label;
}

function PrimeStagesHeaderRow({
  primaryLabel,
  attackLabel,
}: {
  primaryLabel: string;
  attackLabel: string;
}) {
  return (
    <tr>
      <th className="gear-slot-cell gear-slot-header-cell" scope="col">
        Slot
      </th>
      <th className="gear-item-cell gear-item-header-cell" scope="col">
        Item
      </th>
      {GEAR_PRIME_STAGE_DEFINITIONS.map((stage) => (
        <th
          key={stage.key}
          className={`num gear-stage-header${
            stage.key === 'preScroll' ? ' is-highlighted' : ''
          }`}
          data-stage={stage.key}
          scope="col"
          title={`Cumulative prime ${primaryLabel} / ${attackLabel}`}
        >
          <span className="gear-stage-header-label">{stage.label}</span>
          <span className="gear-stage-header-legend">
            {stage.legend}
          </span>
        </th>
      ))}
    </tr>
  );
}

function PrimeStagesTableView({
  items,
  statColumns,
  showNote = true,
  mode,
}: {
  items: AuditedGearItem[];
  statColumns: GearStatColumn[];
  showNote?: boolean;
  mode: SiteMode;
}) {
  const primaryLabel =
    statColumns.find((column) => column.role === 'primary')?.label ??
    'Main stat';
  const attackLabel =
    statColumns.find((column) => column.role === 'attack')?.label ?? 'Attack';
  const wrapRef = useRef<HTMLDivElement>(null);
  const stickyScrollRef = useRef<HTMLDivElement>(null);
  const stickySignature = items
    .map((item) => {
      const stages = item.primeStages ?? [];
      return `${item.position ?? 'x'}-${item.slot}-${item.slotIndex ?? 'x'}-${item.itemId ?? item.name}:${stages
        .map((stage) => `${stage.key}:${stage.primaryValue ?? 'x'}:${stage.attackValue ?? 'x'}`)
        .join(',')}`;
    })
    .join('|');
  const stickyOverlay = useStickyTableHeader(
    wrapRef,
    '.gear-prime-stages-table',
    stickySignature,
  );

  useEffect(() => {
    if (stickyScrollRef.current && stickyOverlay) {
      stickyScrollRef.current.scrollLeft = stickyOverlay.scrollLeft;
    }
  }, [stickyOverlay]);

  return (
    <>
      {showNote && (
        <p className="gear-prime-stages-note">
          Cumulative max prime at each stage. Only main stat and attack are
          shown; the Fused column always shows the final fused prime for fusible
          items.
        </p>
      )}
      <div
        ref={wrapRef}
        className="table-wrap gear-audit-table-wrap gear-prime-stages-table-wrap"
      >
        <table className="gear-audit-table gear-prime-stages-table">
          <thead>
            <PrimeStagesHeaderRow
              primaryLabel={primaryLabel}
              attackLabel={attackLabel}
            />
          </thead>
          <tbody>
            {items.map((item) => (
              <Fragment
                key={`${item.position ?? 'x'}-${item.slot}-${item.slotIndex ?? 'x'}-${item.itemId ?? item.name}`}
              >
                <tr
                  className={item.primeUnknown ? 'gear-row-unknown' : undefined}
                >
                  <th className="gear-slot-cell" scope="row">
                    {item.slotLabel}
                  </th>
                  <th className="gear-item-cell" scope="row">
                    <GearCatalogueItemLink
                      mode={mode}
                      itemId={item.itemId}
                      name={item.name}
                    />
                    <GearScrollBadge item={item} />
                    {item.isSuperior && (
                      <span className="gear-mini-badge">Superior</span>
                    )}
                    {item.primeUnknown && (
                      <span className="gear-mini-badge gear-unknown-badge">
                        Prime unknown
                      </span>
                    )}
                  </th>
                  {!item.recognized ? (
                    <td
                      className="gear-stat-cell gear-unknown-cell"
                      colSpan={GEAR_PRIME_STAGE_DEFINITIONS.length}
                    >
                      Not in curated gear data — prime stages unavailable
                    </td>
                  ) : (
                    GEAR_PRIME_STAGE_DEFINITIONS.map((definition) => {
                      const stage = item.primeStages?.find(
                        (entry) => entry.key === definition.key,
                      );
                      const visibleComponents = (stage?.components ?? []).filter(
                        (component) =>
                          component.primaryValue !== 0 ||
                          component.attackValue !== 0,
                      );
                      const showBreakdown =
                        definition.key !== 'clean' &&
                        visibleComponents.length > 0;
                      return (
                        <td
                          key={definition.key}
                          className={`num gear-stage-cell${
                            definition.key === 'preScroll'
                              ? ' is-highlighted'
                              : ''
                          }`}
                          data-stage={definition.key}
                          title={
                            stage
                              ? `${definition.label}: ${formatStageTotal(stage, primaryLabel, attackLabel)}`
                              : `${definition.label}: unavailable`
                          }
                        >
                          <div className="gear-stage-total">
                            {formatStageTotal(stage, primaryLabel, attackLabel)}
                          </div>
                          {showBreakdown && (
                            <ul className="gear-stage-parts">
                              {visibleComponents.map((component) => (
                                <li
                                  key={component.key}
                                  title={componentTitle(
                                    component,
                                    primaryLabel,
                                    attackLabel,
                                  )}
                                >
                                  <span>{component.label}</span>
                                  <strong>
                                    {formatComponentValues(
                                      component,
                                      primaryLabel,
                                      attackLabel,
                                    )}
                                  </strong>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      );
                    })
                  )}
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {stickyOverlay &&
        createPortal(
          <div
            className="character-info-sticky-header gear-audit-sticky-header"
            style={{
              left: `${stickyOverlay.left}px`,
              width: `${stickyOverlay.width}px`,
            }}
          >
            <div
              ref={stickyScrollRef}
              className="character-info-sticky-header-scroll"
            >
              <table
                className="gear-audit-table gear-prime-stages-table gear-audit-sticky-table"
                style={{ width: `${stickyOverlay.tableWidth}px` }}
              >
                <colgroup>
                  {stickyOverlay.columnWidths.map((width, index) => (
                    <col key={index} style={{ width: `${width}px` }} />
                  ))}
                </colgroup>
                <thead>
                  <PrimeStagesHeaderRow
                    primaryLabel={primaryLabel}
                    attackLabel={attackLabel}
                  />
                </thead>
              </table>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function GearPrimeStagesTable({
  items,
  petItems,
  statColumns,
  mode,
}: {
  items: AuditedGearItem[];
  petItems: AuditedGearItem[];
  statColumns: GearStatColumn[];
  mode: SiteMode;
}) {
  return (
    <>
      <PrimeStagesTableView items={items} statColumns={statColumns} mode={mode} />
      {petItems.length > 0 && (
        <div className="gear-audit-pet-section">
          <div className="gear-audit-subview-header">
            <div className="card-title">
              <h3>Pet Equipment</h3>
              <HelpHint text="Stat-bearing pet equipment is shown separately from regular gear and is not included in Overall Prime % or Remake / Buy / Fuse Suggestions." />
            </div>
            <span className="badge">{petItems.length} pet equipment</span>
          </div>
          <PrimeStagesTableView
            items={petItems}
            statColumns={statColumns}
            showNote={false}
            mode={mode}
          />
        </div>
      )}
    </>
  );
}
