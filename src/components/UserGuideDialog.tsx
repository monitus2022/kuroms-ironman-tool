import { useEffect, useRef } from 'react';
import type { TabKey } from '../domain/types';

interface UserGuideDialogProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: TabKey) => void;
  onOpenMathDocs: () => void;
  onOpenIronmanGuide: () => void;
}

export function UserGuideDialog({
  open,
  onClose,
  onNavigate,
  onOpenMathDocs,
  onOpenIronmanGuide,
}: UserGuideDialogProps) {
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
            <p>SCS in four steps · click a tool card to jump there.</p>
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
          <section className="guide-callout" aria-label="Ironman guide">
            <div>
              <h3>New to Ironman?</h3>
              <p>
                Compare Ironman and regular play, pros and cons, and job choices before you
                start.
              </p>
            </div>
            <button type="button" className="secondary-button" onClick={onOpenIronmanGuide}>
              Read the Ironman Guide
            </button>
          </section>

          <div className="guide-flow" aria-label="SCS Optimizer flow">
            <section className="guide-flow-card">
              <span className="guide-step-number">1</span>
              <h3>Set character</h3>
              <ul>
                <li>My Character → final panel stats, Watt, Mastery/Crit</li>
                <li>Choose buffs + skill multipliers</li>
                <li>Auto-saves in this browser</li>
              </ul>
            </section>

            <section className="guide-flow-card">
              <span className="guide-step-number">2</span>
              <h3>Check roll</h3>
              <ul>
                <li>Results → <strong>Roll Checker</strong></li>
                <li>Verdict, rank/66, gain vs <code>+20/+10</code></li>
                <li>Watt-to-stat reference</li>
              </ul>
            </section>

            <section className="guide-flow-card">
              <span className="guide-step-number">3</span>
              <h3>Plan policy</h3>
              <ul>
                <li><strong>Finish gear</strong> (default) or <strong>Min-Max chase</strong></li>
                <li>Set PP budget or Farming hours</li>
                <li><strong>Apply &amp; view</strong> viable rolls</li>
              </ul>
            </section>

            <section className="guide-flow-card">
              <span className="guide-step-number">4</span>
              <h3>Inspect &amp; pin</h3>
              <ul>
                <li>Deep Dive: <span className="guide-chip guide-chip-rank">Blue</span> rank · <span className="guide-chip guide-chip-value">Green</span> value · <span className="guide-chip guide-chip-percent">Purple</span> % max</li>
                <li>Compare or simulate thresholds</li>
                <li><strong>View progression impact</strong></li>
              </ul>
            </section>
          </div>

          <div className="guide-grid">
            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>Boss Calculator</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Pick a <strong>Boss preset</strong> → choose HP scaling (<code>1/6</code>–<code>6/6</code>)</li>
                <li>Ironman solo <code>1/6</code> gives the same loot as <code>6/6</code></li>
                <li>Set boss time limit (default 20m)</li>
                <li>Manual DPM works; skill DPM formula is under construction</li>
              </ul>
              <button
                type="button"
                className="guide-card-hit"
                aria-label="Open Boss Calculator"
                onClick={() => onNavigate('boss')}
              />
            </section>

            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>Farming Calculator</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Pick mob → enter DPM → see EXP/PP/ETC per hour</li>
                <li>Compare theoretical vs overkill-adjusted rates</li>
                <li>Check target time and leveling projection</li>
              </ul>
              <button
                type="button"
                className="guide-card-hit"
                aria-label="Open Farming Calculator"
                onClick={() => onNavigate('farming')}
              />
            </section>

            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>Character Lookup</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Enter IGN → <strong>Gear Progression</strong> opens by default</li>
                <li>See stage, next boss, max-range suggestions, and click any prime for its breakdown</li>
                <li>Switch to <strong>Equipment Stats</strong> for the table + Range Gain Basis</li>
                <li>Read-only; Group Ironman characters can&apos;t be looked up here</li>
              </ul>
              <button
                type="button"
                className="guide-card-hit"
                aria-label="Open Character Lookup"
                onClick={() => onNavigate('characterInfo')}
              />
            </section>

            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>Ironman Rankings</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Combined Hardcore + Fallen + Group Ironman leaderboard for Lv 280+ endgame Ironmen</li>
                <li>Filter by base class (All Thieves) or one job (Shadower)</li>
                <li>Search by name; ranked by level and EXP; Group Ironman rows have no Look up button</li>
                <li>Open <strong>View infographics</strong> for job and guild distributions</li>
              </ul>
              <button
                type="button"
                className="guide-card-hit"
                aria-label="Open Ironman Rankings"
                onClick={() => onNavigate('rankings')}
              />
            </section>

            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>My Character</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Choose active Watt buffs, skill multipliers, and Legion bonuses</li>
                <li><strong>Quick Range Calculator</strong> is at the bottom</li>
                <li><strong>Reset to default</strong> clears all My Character inputs</li>
              </ul>
              <button
                type="button"
                className="guide-card-hit"
                aria-label="Open My Character"
                onClick={() => onNavigate('character')}
              />
            </section>
          </div>

          <p className="guide-footer-note">
            Need formulas or assumptions?{' '}
            <button
              type="button"
              className="guide-inline-link"
              onClick={onOpenMathDocs}
            >
              Open How the math works
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
