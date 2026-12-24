export type VisualMeterTone =
  | 'accent'
  | 'green'
  | 'blue'
  | 'purple'
  | 'warning';

export interface VisualMeterSegment {
  value: number;
  tone?: VisualMeterTone;
  label?: string;
}

interface VisualMeterProps {
  value?: number;
  tone?: VisualMeterTone;
  marker?: number;
  label?: string;
  valueText?: string;
  className?: string;
  segments?: VisualMeterSegment[];
}

export function VisualMeter({
  value = 0,
  tone = 'accent',
  marker,
  label,
  valueText,
  className = '',
  segments,
}: VisualMeterProps) {
  const normalizedSegments = segments?.map((segment) => ({
    ...segment,
    value: Number.isFinite(segment.value)
      ? Math.max(0, segment.value)
      : 0,
  }));
  const total = normalizedSegments
    ? normalizedSegments.reduce((sum, segment) => sum + segment.value, 0)
    : Number.isFinite(value)
      ? Math.min(100, Math.max(0, value))
      : 0;
  const markerValue =
    marker === undefined || !Number.isFinite(marker)
      ? null
      : Math.min(100, Math.max(0, marker));
  return (
    <div
      className={`visual-meter${className ? ` ${className}` : ''}`}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? Math.round(Math.min(100, total)) : undefined}
      aria-valuetext={label ? valueText : undefined}
    >
      {normalizedSegments ? (
        normalizedSegments.map((segment, index) => (
          <div
            key={`${segment.label ?? 'segment'}-${index}`}
            className={`visual-meter-fill visual-meter-fill-${segment.tone ?? tone}`}
            style={{ width: `${segment.value}%` }}
            title={segment.label}
          />
        ))
      ) : (
        <div
          className={`visual-meter-fill visual-meter-fill-${tone}`}
          style={{ width: `${total}%` }}
        />
      )}
      {markerValue !== null && (
        <span
          className="visual-meter-marker"
          style={{ left: `${markerValue}%` }}
        />
      )}
    </div>
  );
}
