import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatCharacterPlaytime } from '../domain/characterInfo';
import type { RankingGroupInfo } from '../domain/rankings';
import { formatNumber } from '../format';

interface RankingsGroupButtonProps {
  group: RankingGroupInfo;
}

interface PopoverCoords {
  top: number;
  left: number;
}

const VIEWPORT_PADDING = 8;
const POPOVER_GAP = 8;

function formatOptionalNumber(value: number | null): string {
  return value === null ? '—' : formatNumber(value, 0);
}

export function RankingsGroupButton({ group }: RankingsGroupButtonProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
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
      setOpen(false);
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

  if (!group.name) return <span>—</span>;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="rankings-group-link"
        aria-label={`Show Ironman group details for ${group.name}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? popoverId : undefined}
        title="Click for Ironman group details"
        onClick={() => setOpen((previous) => !previous)}
      >
        {group.name}
      </button>
      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            className="rankings-group-popover"
            role="dialog"
            aria-label={`${group.name} Ironman group details`}
            style={
              coords
                ? { top: coords.top, left: coords.left }
                : { top: 0, left: 0, visibility: 'hidden' }
            }
          >
            <div className="rankings-group-popover-header">
              <div>
                <strong>{group.name}</strong>
                <span>Group Ironman</span>
              </div>
              <button
                type="button"
                className="rankings-group-popover-close"
                aria-label="Close Ironman group details"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <dl className="rankings-group-facts">
              <div>
                <dt>Leader</dt>
                <dd>{group.leaderName || '—'}</dd>
              </div>
              <div>
                <dt>Members</dt>
                <dd>{formatNumber(group.memberCount, 0)}/6</dd>
              </div>
              <div>
                <dt>Average level</dt>
                <dd>{formatNumber(Math.round(group.averageLevel), 0)}</dd>
              </div>
              <div>
                <dt>Total level</dt>
                <dd>{formatNumber(group.totalLevel, 0)}</dd>
              </div>
              <div>
                <dt>Days active</dt>
                <dd>{formatOptionalNumber(group.daysActive)}</dd>
              </div>
              <div>
                <dt>Bosses killed</dt>
                <dd>{formatOptionalNumber(group.totalBossesKilled)}</dd>
              </div>
              <div>
                <dt>Deaths</dt>
                <dd>{formatOptionalNumber(group.totalDeaths)}</dd>
              </div>
              <div>
                <dt>Avg playtime</dt>
                <dd>
                  {group.avgPlaytimeMs === null
                    ? '—'
                    : formatCharacterPlaytime(group.avgPlaytimeMs)}
                </dd>
              </div>
            </dl>
            {group.members.length > 0 && (
              <div className="rankings-group-members">
                <strong>Members</strong>
                <table className="rankings-group-members-table">
                  <thead>
                    <tr>
                      <th scope="col">IGN</th>
                      <th scope="col" className="num">
                        Level
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.members.map((member, index) => (
                      <tr key={`${member.name}-${index}`}>
                        <td>{member.name}</td>
                        <td className="num">{formatNumber(member.level, 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
