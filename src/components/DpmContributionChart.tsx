import type { DpmResult } from '../domain/calculator';
import { formatNumber, formatSharePercent, formatShortNumber } from '../format';

interface DpmContributionChartProps {
  dpm: DpmResult;
  extraLineRate: number;
}

export function DpmContributionChart({
  dpm,
  extraLineRate,
}: DpmContributionChartProps) {
  const items = dpm.rows
    .filter((row) => row.dpm > 0)
    .map((row) => ({
      id: row.id,
      label: row.name || row.kindLabel,
      sub: row.kindLabel,
      dpm: row.dpm,
    }));
  if (dpm.extraLineDpm > 0) {
    items.push({
      id: 'extra-line',
      label: 'Hyper 3 extra line',
      sub: `${formatNumber(extraLineRate * 100, 2)}% rate`,
      dpm: dpm.extraLineDpm,
    });
  }
  if (items.length === 0) return null;
  const maxDpm = Math.max(1, ...items.map((item) => item.dpm));

  return (
    <div className="dpm-visual" aria-label="DPM contribution by source">
      <div className="dpm-visual-header">
        <span>DPM contribution</span>
        <strong>{formatNumber(dpm.totalDpm, 0)}</strong>
      </div>
      <div className="dpm-visual-rows">
        {items.map((item, index) => (
          <div className="dpm-visual-row" key={item.id}>
            <div className="dpm-visual-label">
              <strong>{item.label}</strong>
              <span>{item.sub}</span>
            </div>
            <div className="dpm-visual-track">
              <div
                className={`dpm-visual-bar dpm-visual-color-${index % 4}`}
                style={{
                  width: `${Math.max(2, (item.dpm / maxDpm) * 100)}%`,
                }}
              />
            </div>
            <div className="dpm-visual-value">
              <strong>{formatSharePercent(item.dpm, dpm.totalDpm)}</strong>
              <span>{formatShortNumber(item.dpm)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
