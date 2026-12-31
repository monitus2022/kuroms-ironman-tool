import type { ScsStatReference } from '../domain/scsRatios';
import { formatNumber } from '../format';
import { HelpHint } from './HelpHint';

interface StatWatkRatioCardProps {
  mainStatLabel: string;
  attackLabel: 'Watt' | 'Matt';
  metricTitle: string;
  metricLabel: string;
  reference: ScsStatReference | null;
}

export function StatWatkRatioCard({
  mainStatLabel,
  attackLabel,
  metricTitle,
  metricLabel,
  reference,
}: StatWatkRatioCardProps) {
  const reciprocal =
    reference !== null && reference.mainStatPerScsAttack > 0
      ? 1 / reference.mainStatPerScsAttack
      : null;

  return (
    <section className="card scs-ratio-card">
      <div className="card-header">
        <div className="card-title">
          <h2>
            {attackLabel}-to-{mainStatLabel} Reference
          </h2>
          <HelpHint
            text={
              metricLabel === 'spell power'
                ? `Approximate tradeoff at your saved Magician's current stats. Uses S = Total INT + 5 × Matt + max(0, Total INT − 10,000) with your current INT and active Matt buff multiplier. 1 SCS Matt is pre-buff gear Matt from the scroll; the active Matt buff multiplier is applied before adding it to your final panel Matt. The +1 ${mainStatLabel} / +1 SCS ${attackLabel} values are exact marginal gains except that outcomes crossing the 10,000 INT breakpoint are valued exactly by the Quick Roll Calculator and outcome tables.`
                : `Approximate tradeoff at your saved character's current stats. Uses the average damage-range formula including weapon multiplier, effective mastery, secondary stats, current Watt, and active Watt buff multiplier. 1 SCS Watt is pre-buff Watt from the scroll; your active Watt buff multiplier is applied before adding it to your final panel Weapon attack.`
            }
          />
        </div>
      </div>

      {reference === null ? (
        <p className="sim-placeholder">
          {metricLabel === 'spell power'
            ? 'Enter INT and Magic attack (Matt) in My Character to calculate your Matt-to-INT reference ratio.'
            : `Enter main stat, Weapon attack, and Mastery % in My Character to calculate your Watt-to-stat reference ratio.`}
        </p>
      ) : (
        <>
          <div className="scs-ratio-hero">
            <span>1 SCS {attackLabel} ≈</span>
            <strong>
              {formatNumber(reference.mainStatPerScsAttack, 2)} {mainStatLabel}
            </strong>
            <small>
              Includes active {attackLabel} multiplier ×
              {formatNumber(reference.attackMultiplier, 3)}
            </small>
          </div>

          <div className="table-wrap scs-ratio-gain-wrap">
            <table className="scs-ratio-gain-table">
              <thead>
                <tr>
                  <th>Gain from +1</th>
                  <th className="num">+1 {mainStatLabel}</th>
                  <th className="num">
                    +1 SCS {attackLabel}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{metricTitle}</td>
                  <td className="num">
                    +{formatNumber(reference.valuePerMainStat, 2)}
                  </td>
                  <td className="num">
                    +{formatNumber(reference.valuePerScsAttack, 2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="sim-meta">
            +1 {mainStatLabel} ≈{' '}
            {reciprocal !== null
              ? `${formatNumber(reciprocal, 2)} ${attackLabel}`
              : '—'}
          </p>
        </>
      )}
    </section>
  );
}
