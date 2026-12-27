import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import type { GearAuditStat } from '../domain/gearProgression';
import { formatNumber } from '../format';

interface PrimeBreakdownButtonProps {
  itemName: string;
  stat: GearAuditStat;
  selectedFused: boolean;
}

interface PopoverCoords {
  top: number;
  left: number;
}

const VIEWPORT_PADDING = 8;
const POPOVER_GAP = 8;
const BONUS_PATTERN = /(^|[^\d])(\+\d+(?:\.\d+)?)/g;

function renderBreakdownDetail(detail: string) {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  for (const match of detail.matchAll(BONUS_PATTERN)) {
    const index = match.index ?? 0;
    const prefix = match[1];
    const bonus = match[2];
    if (prefix) {
      parts.push(detail.slice(lastIndex, index) + prefix);
      lastIndex = index + prefix.length;
    }
    parts.push(
      <strong className="gear-breakdown-bonus" key={`${index}-${bonus}`}>
        {bonus}
      </strong>,
    );
    lastIndex = index + prefix.length + bonus.length;
  }
  if (lastIndex < detail.length) parts.push(detail.slice(lastIndex));
  return parts;
}

export function PrimeBreakdownButton({
  itemName,
  stat,
  selectedFused,
}: PrimeBreakdownButtonProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const value = selectedFused ? stat.primeFused : stat.primeUnfused;
  const breakdown = selectedFused ? stat.breakdownFused : stat.breakdownUnfused;
  const canShowFusedNote =
    !selectedFused && stat.breakdownFused !== null && stat.breakdownFused !== undefined;

  const reposition = useCallback(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger || !popover) return;
    const triggerRect = trigger.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;

    let top = triggerRect.bottom + POPOVER_GAP;
    if (top + popoverRect.height > viewportHeight - VIEWPORT_PADDING) {
      top = triggerRect.top - POPOVER_GAP - popoverRect.height;
    }
    top = Math.max(
      VIEWPORT_PADDING,
      Math.min(top, viewportHeight - VIEWPORT_PADDING - popoverRect.height),
    );

    let left = triggerRect.left + triggerRect.width / 2 - popoverRect.width / 2;
    left = Math.max(
      VIEWPORT_PADDING,
      Math.min(left, viewportWidth - VIEWPORT_PADDING - popoverRect.width),
    );
    setCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    reposition();
  }, [open, reposition]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      close();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, reposition]);

  if (value === null) {
    return <span className="gear-stat-prime">—</span>;
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="gear-prime-button"
        aria-label={`Show ${stat.label} prime breakdown for ${itemName}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? popoverId : undefined}
        title="Click for prime breakdown"
        onClick={() => setOpen((previous) => !previous)}
      >
        {formatNumber(value, 0)}
      </button>
      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            className="gear-breakdown-popover"
            role="dialog"
            aria-label={`${itemName} ${stat.label} prime breakdown`}
            style={
              coords
                ? { top: coords.top, left: coords.left }
                : { top: 0, left: 0, visibility: 'hidden' }
            }
          >
            <div className="gear-breakdown-header">
              <div>
                <strong>{itemName}</strong>
                <span>
                  {stat.label} prime · {selectedFused ? 'Fused' : 'Unfused'}
                </span>
              </div>
              <button
                type="button"
                className="gear-breakdown-close"
                aria-label="Close prime breakdown"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <p className="gear-breakdown-summary">
              Current {formatNumber(stat.current, 0)} → Prime{' '}
              {formatNumber(value, 0)}
            </p>
            {breakdown ? (
              <>
                <ul className="gear-breakdown-list">
                  {breakdown.components
                    .filter((component) => component.value !== 0)
                    .map((component) => (
                    <li key={component.key}>
                      <div className="gear-breakdown-line">
                        <span>{component.label}</span>
                        <strong>
                          {component.value === 0
                            ? '0'
                            : `+${formatNumber(component.value, 0)}`}
                        </strong>
                      </div>
                      <span className="gear-breakdown-detail">
                        {renderBreakdownDetail(component.detail)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="gear-breakdown-total">
                  <span>Total prime</span>
                  <strong>{formatNumber(breakdown.total, 0)}</strong>
                </div>
                {canShowFusedNote && (
                  <p className="gear-breakdown-note">
                    Unfused target. Check Fused to add 20% of the best
                    previous-set donor.
                  </p>
                )}
              </>
            ) : (
              <p className="gear-breakdown-note">
                Prime breakdown is unavailable for this stat.
              </p>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
