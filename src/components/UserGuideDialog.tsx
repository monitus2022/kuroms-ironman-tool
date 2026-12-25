import { useEffect, useRef } from 'react';

interface UserGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

export function UserGuideDialog({ open, onClose }: UserGuideDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="docs-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="docs-panel guide-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-guide-title"
      >
        <div className="docs-header">
          <div>
            <h2 id="user-guide-title">Quick Start Guide</h2>
            <p>A short walkthrough of each tab and how to read the results.</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button docs-close"
            aria-label="Close user guide"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="docs-body guide-body">
          <div className="guide-grid">
            <section className="guide-card">
              <h3>1. Start here</h3>
              <ul>
                <li>
                  <strong>My Character:</strong> enter final in-game panel values after buffs and
                  multipliers.
                </li>
                <li>
                  Select active Watt buffs (Echo of Hero, Call of the Wild, Empress&apos;s Prayer).
                  They stay shared between My Character and SCS. Final panel Watt already includes
                  buffs; the multiplier is used for raw off-hand Watt exclusions and SCS attack
                  gains.
                </li>
                <li>
                  Prefer in-game numbers? Switch Farming or Boss to{' '}
                  <strong>Let me input my DPM</strong>.
                </li>
                <li>All inputs save automatically in this browser.</li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>2. Farming Calculator</h3>
              <ul>
                <li>Choose a mob and rates, then configure skills or enter manual DPM.</li>
                <li>
                  Results show DPM, kills/min (soft cap 999), and hourly EXP / PP / ETC yields.
                </li>
                <li>
                  Compare theoretical vs overkill-adjusted yields; the green meter shows
                  overkill efficiency. Target time and Leveling Estimator use the
                  overkill-adjusted rate when available.
                </li>
                <li>
                  <strong>Leveling Estimator:</strong> enter current level, EXP %, and hours. Blue
                  bar = existing EXP, green bar = gained EXP; after level-ups the bar shows
                  progress on the final level.
                </li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>3. Boss Calculator (Beta)</h3>
              <ul>
                <li>
                  Enter boss HP and skills, or switch to manual DPM. Boss HP shows a
                  comma-formatted total HP preview and prompts if missing.
                </li>
                <li>Read total boss DPM and estimated kill time.</li>
                <li>
                  The time meter compares kill time with the 20-minute limit: green when under,
                  warning color when over.
                </li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>4. SCS Optimizer: Results</h3>
              <ul>
                <li>SCS Optimizer is the default landing tab; Results is the quick-answer sub-tab.</li>
                <li>
                  <strong>Roll Checker:</strong> choose a roll's attribute and Watt to see
                  take/pass vs your current policy, rank out of 66, range increase, and how it
                  compares with perfect <code>+20/+10</code>.
                </li>
                <li>
                  <strong>Watt-to-stat Reference:</strong> shows{' '}
                  <code>1 SCS Watt ≈ X main stat</code> and compares +1 main stat vs +1 SCS
                  Watt for range gain. Saved Farming and Boss rotations also add their DPM gain
                  per +1 main stat and +1 SCS Watt.
                </li>
                <li>
                  Results uses the same threshold colors as Deep Dive: blue = rank/top roll,
                  green = value threshold, purple = % of max. These tint the Roll Checker
                  policy box, Advisor threshold box/chips/selected rows, and Progression Impact
                  policy box.
                </li>
                <li>
                  <strong>Budget &amp; Settle Advisor:</strong> <strong>Finish gear</strong> is the
                  default and uses a broader cutoff, defaulting to <code>+16/+9 or better</code>.
                  Switch strategy to <strong>Recommend threshold</strong> for a budget-based
                  suggestion.
                </li>
                <li>
                  Toggle <strong>Min-Max chase</strong> to accept only Top 1–6 outcomes. Choose
                  Top N (default 4) to see each Top k row's added roll, range increase per
                  scroll/total, and average PP per scroll/total.
                </li>
                <li>
                  Choose a PP budget or Farming hours in shared Inputs; the source toggle sits
                  above the labeled amount field. Farming time uses the saved overkill-adjusted
                  PP/hour when available.
                </li>
                <li>
                  <strong>Average PP to finish</strong> is typical spend with no budget cap.{' '}
                  <strong>Budget needed</strong> cards show the minimum PP for each finish
                  chance.
                </li>
                <li>
                  <strong>Top N by range gain</strong> means the N outcomes with the highest
                  estimated range gain for your saved character. The Advisor lists the exact
                  rolls as chips, and <strong>Apply &amp; view all viable SCS combinations</strong>{' '}
                  opens the colored grid in Deep Dive.
                </li>
                <li>
                  Progression Impact follows the Advisor; Market Comparison checks regular-server
                  prices. Overkill-adjusted farming changes in whole-cast steps, so a scroll
                  upgrade can leave farming rates unchanged.
                </li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>5. SCS Optimizer: Deep Dive</h3>
              <ul>
                <li>
                  Explore the 66 outcomes, active thresholds, policy comparisons, simulation, and
                  threshold options.
                </li>
                <li>
                  Scroll Outcomes opens in <strong>Roll (+attr/+Watt)</strong> view by default;
                  switch to Range increase, % increase, or % of max when needed.
                </li>
                <li>
                  Color meaning:{' '}
                  <span className="guide-chip guide-chip-rank">Blue</span> rank ·{' '}
                  <span className="guide-chip guide-chip-value">Green</span> value ·{' '}
                  <span className="guide-chip guide-chip-percent">Purple</span> % of max.
                  Applying a recommendation turns on only its matching marker color.
                </li>
                <li>
                  Use <strong>View progression impact</strong> on Compare Two Thresholds or Active
                  Thresholds to pin a policy to the Results tab.
                </li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>6. FAQ &amp; reading visuals</h3>
              <ul>
                <li>
                  <strong>Why “—” results?</strong> Character stats, farming data, or boss inputs
                  are missing.
                </li>
                <li>
                  <strong>Theoretical vs overkill-adjusted:</strong> adjusted accounts for wasted
                  damage on the final cast.
                </li>
                <li>
                  <strong>Level-up stats:</strong> +5 main stat per level is ignored for
                  DPM/farming because it is negligible at high levels.
                </li>
                <li>
                  <strong>Simulation:</strong> runs only when you click <strong>Run simulation</strong>;
                  editing inputs clears results. Farming DPM shows formula expected vs sampled
                  average, median, and middle 90% range (P5–P95). SCS simulation notes that cost
                  and range stats include finished runs only.
                </li>
              </ul>
            </section>
          </div>

          <p className="guide-footer-note">
            Need formulas or assumptions? Close this guide and open{' '}
            <strong>How the math works</strong> in the header.
          </p>
        </div>
      </div>
    </div>
  );
}
