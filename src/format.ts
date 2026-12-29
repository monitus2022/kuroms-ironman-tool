export function formatNumber(value: number, maximumFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { maximumFractionDigits });
}

export function formatPp(
  value: number | null | undefined,
  maximumFractionDigits = 2,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, maximumFractionDigits)} PP`;
}

const SHORT_NUMBER_UNITS = [
  { value: 1e12, suffix: 't' },
  { value: 1e9, suffix: 'b' },
  { value: 1e6, suffix: 'm' },
  { value: 1e3, suffix: 'k' },
] as const;

export function formatShortNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const unitIndex = SHORT_NUMBER_UNITS.findIndex((unit) => abs >= unit.value);
  if (unitIndex === -1) return formatNumber(value, 0);
  const unit = SHORT_NUMBER_UNITS[unitIndex];
  const scaled = value / unit.value;
  const digits = Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2;
  const rounded = Number(scaled.toFixed(digits));
  if (Math.abs(rounded) >= 1000 && unitIndex > 0) {
    const largerUnit = SHORT_NUMBER_UNITS[unitIndex - 1];
    return `${Number((value / largerUnit.value).toFixed(2))}${largerUnit.suffix}`;
  }
  return `${rounded}${unit.suffix}`;
}

export function formatSharePercent(part: number, total: number): string {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return '—';
  return formatPercent((part / total) * 100, 2);
}

export function formatPercent(value: number, maximumFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return `${formatNumber(value, maximumFractionDigits)}%`;
}

export function formatProbabilityPercent(
  probability: number | null | undefined,
  maximumFractionDigits = 2,
): string {
  if (
    probability === null ||
    probability === undefined ||
    !Number.isFinite(probability)
  ) {
    return '—';
  }
  if (probability > 0 && probability * 100 < 0.005) return '<0.01%';
  return formatPercent(probability * 100, maximumFractionDigits);
}

export function formatHours(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours)) return '—';
  if (hours < 1) {
    const minutes = hours * 60;
    const formattedMinutes = formatNumber(minutes, 2);
    return formattedMinutes === '1' ? '1 minute' : `${formattedMinutes} minutes`;
  }
  return hours === 1 ? '1 hour' : `${formatNumber(hours, 2)} hours`;
}

export function formatDurationSeconds(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  if (seconds < 60) return `${formatNumber(seconds, 2)} seconds`;

  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  return `${minutes}m ${secs}s`;
}
