import { HelpHint } from './HelpHint';

export function ScsTab() {
  return (
    <div className="tab-content">
      <section className="card placeholder-card">
        <div className="card-header">
          <div className="card-title">
            <h2>SCS Optimizer</h2>
            <HelpHint text="Base probabilities: each attribute value from +10 to +20 and each attack value from +5 to +10 has equal chance, so a perfect 20/10 roll is 1/66 (1.52%)." />
          </div>
        </div>
        <p>
          This section is planned for the next phase. The scroll rules and optimization inputs are not
          available yet.
        </p>
      </section>
    </div>
  );
}
