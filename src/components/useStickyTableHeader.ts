import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

export interface StickyTableHeaderState {
  left: number;
  width: number;
  scrollLeft: number;
  tableWidth: number;
  columnWidths: number[];
}

export function useStickyTableHeader(
  wrapRef: RefObject<HTMLDivElement | null>,
  tableSelector: string,
  signature: string,
): StickyTableHeaderState | null {
  const [overlay, setOverlay] = useState<StickyTableHeaderState | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let frame = 0;
    const round = (value: number) => Math.round(value * 100) / 100;
    const update = () => {
      frame = 0;
      const table = wrap.querySelector<HTMLTableElement>(tableSelector);
      const thead = table?.querySelector<HTMLTableSectionElement>('thead');
      const headerRow = thead?.querySelector<HTMLTableRowElement>('tr');
      if (!table || !thead || !headerRow) {
        setOverlay((previous) => (previous === null ? previous : null));
        return;
      }
      const headerRect = thead.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      const tableRect = table.getBoundingClientRect();
      if (
        headerRect.top >= 0 ||
        tableRect.bottom <= headerRect.height ||
        wrapRect.bottom <= 0
      ) {
        setOverlay((previous) => (previous === null ? previous : null));
        return;
      }
      // Measure header cells, not a body row: body rows may contain a
      // colSpan cell for unknown items, which would shift the overlay columns.
      const columnWidths = Array.from(headerRow.children).map((cell) =>
        round(cell.getBoundingClientRect().width),
      );
      const tableWidth = round(
        columnWidths.reduce((sum, width) => sum + width, 0),
      );
      const next: StickyTableHeaderState = {
        left: round(wrapRect.left),
        width: round(wrapRect.width),
        scrollLeft: round(wrap.scrollLeft),
        tableWidth,
        columnWidths,
      };
      setOverlay((previous) => {
        if (
          previous &&
          Math.abs(previous.left - next.left) < 0.5 &&
          Math.abs(previous.width - next.width) < 0.5 &&
          Math.abs(previous.scrollLeft - next.scrollLeft) < 0.5 &&
          Math.abs(previous.tableWidth - next.tableWidth) < 0.5 &&
          previous.columnWidths.length === next.columnWidths.length &&
          previous.columnWidths.every(
            (width, index) => Math.abs(width - next.columnWidths[index]) < 0.5,
          )
        ) {
          return previous;
        }
        return next;
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrapRef, tableSelector, signature]);

  return overlay;
}
