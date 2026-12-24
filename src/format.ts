export function formatNumber(value: number, maximumFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { maximumFractionDigits });
}

export function formatShortNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${Math.trunc(value / 1e12)}t`;
  if (abs >= 1e9) return `${Math.trunc(value / 1e9)}b`;
  if (abs >= 1e6) return `${Math.trunc(value / 1e6)}m`;
  if (abs >= 1e3) return `${Math.trunc(value / 1e3)}k`;
  return formatNumber(value, 0);
}

export function formatSharePercent(part: number, total: number): string {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return '—';
  return formatPercent((part / total) * 100, 2);
}

export function formatPercent(value: number, maximumFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return `${formatNumber(value, maximumFractionDigits)}%`;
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
