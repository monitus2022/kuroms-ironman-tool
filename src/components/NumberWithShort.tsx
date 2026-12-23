import { formatNumber, formatShortNumber } from '../format';

interface NumberWithShortProps {
  value: number;
  maximumFractionDigits?: number;
}

export function NumberWithShort({
  value,
  maximumFractionDigits = 0,
}: NumberWithShortProps) {
  const full = formatNumber(value, maximumFractionDigits);
  const short = formatShortNumber(value);
  return (
    <>
      {full}
      {short !== full && <span className="number-short">{short}</span>}
    </>
  );
}
