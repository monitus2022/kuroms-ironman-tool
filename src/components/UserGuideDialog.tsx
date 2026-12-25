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
            <p>Four steps to plan your SCS rolls.</p>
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
              <h3>1. Set your character</h3>
              <ul>
                <li>
                  Enter final in-game panel stats, Weapon attack, Mastery %, Crit rate %, and Crit
                  damage % in <strong>My Character</strong>.
                </li>
                <li>
                  First time on SCS? Complete the <strong>Set up your character first</strong>{' '}
                  card once (same essential fields); it then disappears and remains editable in
                  My Character.
                </li>
                <li>
                  Use <strong>Quick Range Calculator</strong> in My Character to test a main-stat
                  and Watt increase; active Watt buffs apply and you see the new range.
                </li>
                <li>Select active Watt buffs; they are shared with SCS Optimizer.</li>
                <li>All inputs save automatically in this browser.</li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>2. Check your roll</h3>
              <ul>
                <li>
                  In <strong>SCS Optimizer → Results</strong>, choose the roll in{' '}
                  <strong>Roll Checker</strong> for the take/pass verdict, rank out of 66, and
                  gain vs perfect <code>+20/+10</code>.
                </li>
                <li>
                  Use <strong>Watt-to-stat Reference</strong> for{' '}
                  <code>1 SCS Watt ≈ X main stat</code> and DPM gains from saved rotations.
                </li>
                <li>
                  Click <strong>View full 66-outcome table in Deep Dive</strong> to open
                  Deep Dive and show its active tab.
                </li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>3. Choose what to accept</h3>
              <ul>
                <li>
                  <strong>Finish gear</strong> is the default and uses a broad cutoff (
                  <code>+16/+9 or better</code>); switch to <strong>Recommend threshold</strong>{' '}
                  for budget-based advice.
                </li>
                <li>
                  <strong>Min-Max chase</strong> accepts only Top <code>1–6</code> outcomes
                  (default <code>4</code>) and compares range increase and average PP for each
                  Top k.
                </li>
                <li>
                  Set a PP budget or Farming hours, then click{' '}
                  <strong>Apply &amp; view all viable SCS combinations</strong> to mark the grid.
                </li>
              </ul>
            </section>

            <section className="guide-card">
              <h3>4. Inspect and refine</h3>
              <ul>
                <li>
                  <strong>Deep Dive</strong> opens in Range increase view. Colors:{' '}
                  <span className="guide-chip guide-chip-rank">Blue</span> rank / top roll ·{' '}
                  <span className="guide-chip guide-chip-value">Green</span> value ·{' '}
                  <span className="guide-chip guide-chip-percent">Purple</span> % of max.
                </li>
                <li>
                  Compare thresholds or simulate, then use{' '}
                  <strong>View progression impact</strong> to pin a policy to Results.
                </li>
                <li>
                  Farming and Boss are optional support calculators; Boss is labeled{' '}
                  <strong>Beta</strong>.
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
