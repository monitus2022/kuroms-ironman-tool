import { useEffect, useRef } from 'react';
import type { TabKey } from '../domain/types';
import type { SiteMode } from '../siteMode';

interface UserGuideDialogProps {
  open: boolean;
  mode: SiteMode;
  onClose: () => void;
  onNavigate: (tab: TabKey) => void;
  onOpenMathDocs: () => void;
  onOpenIronmanGuide: () => void;
}

export function UserGuideDialog({
  open,
  mode,
  onClose,
  onNavigate,
  onOpenMathDocs,
  onOpenIronmanGuide,
}: UserGuideDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isRegular = mode === 'regular';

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
            <p>
              {isRegular
                ? 'Hyper prices and SCS in a few steps · click a tool card to jump there.'
                : 'SCS in four steps · click a tool card to jump there.'}
            </p>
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
          {!isRegular && (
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
          )}

          <div className="guide-flow" aria-label="SCS Optimizer flow">
            <section className="guide-flow-card">
              <span className="guide-step-number">1</span>
              <h3>Set character &amp; budget</h3>
              <ul>
                <li><strong>Step 0</strong>: enter character info once; disappears after saving</li>
                <li><strong>Step 1</strong>: SCS tier, slots to fill, PP budget</li>
                <li>Watt-to-stat reference on the left; Quick Roll Calculator on the right</li>
              </ul>
            </section>

            <section className="guide-flow-card">
              <span className="guide-step-number">2</span>
              <h3>Choose path</h3>
              <ul>
                <li><strong>Loose</strong> (default): Top N by range gain; discard by-products</li>
                <li><strong>Strict</strong>: rectangular threshold filter</li>
                <li>Path selection is <strong>Step 2</strong></li>
              </ul>
            </section>

            <section className="guide-flow-card">
              <span className="guide-step-number">3</span>
              <h3>Review matrix &amp; outcome</h3>
              <ul>
                <li><strong>Step 3</strong>: matrix on the left, planner outcome on the right</li>
                <li>Blue = kept Top N · green = strict · amber = by-product</li>
                <li>Choose Manual or a <strong>Recommended - based on PP budget</strong> option</li>
              </ul>
            </section>

            <section className="guide-flow-card">
              <span className="guide-step-number">4</span>
              <h3>Impact &amp; Deep Dive</h3>
              <ul>
                <li><strong>Step 4</strong>: progression impact</li>
                <li>Deep Dive: Roll Checker, Outcome Explorer, Threshold Lab &amp; Advanced Policy Explorer</li>
                {isRegular && (
                  <li>Hyper prices live in Hyper Prices; SCS market comparison is in SCS Market</li>
                )}
              </ul>
            </section>
          </div>

          <div className="guide-grid">
            {isRegular && (
              <section className="guide-card guide-card-action">
                <div className="guide-card-heading">
                  <h3>Hyper Prices</h3>
                  <span className="guide-card-open" aria-hidden="true">Open →</span>
                </div>
                <ul>
                  <li>All 40 jobs for Hyper 1, Hyper 2, and Hyper 3</li>
                  <li>Base-class categories, typical (median PP), lowest, maximum, listings, and stock</li>
                  <li>15-minute cache with manual refresh and expandable listings</li>
                </ul>
                <button
                  type="button"
                  className="guide-card-hit"
                  aria-label="Open Hyper Prices"
                  onClick={() => onNavigate('hyperPrices')}
                />
              </section>
            )}

            {isRegular && (
              <section className="guide-card guide-card-action">
                <div className="guide-card-heading">
                  <h3>SCS Market</h3>
                  <span className="guide-card-open" aria-hidden="true">Open →</span>
                </div>
                <ul>
                  <li>Compare tradable SCS market prices with self-generation PP cost</li>
                  <li>See break-even price, savings, and verdict</li>
                </ul>
                <button
                  type="button"
                  className="guide-card-hit"
                  aria-label="Open SCS Market"
                  onClick={() => onNavigate('regulars')}
                />
              </section>
            )}

            {!isRegular && (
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
            )}

            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>Farming Calculator</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Pick mob → enter DPM or KPM → see EXP/PP/ETC per hour</li>
                {isRegular ? (
                  <>
                    <li>Manual DPM or KPM only in Regular mode (party skills vary)</li>
                    <li>Check target time and leveling projection</li>
                  </>
                ) : (
                  <>
                    <li>Compare theoretical vs overkill-adjusted rates</li>
                    <li>Check target time and leveling projection</li>
                  </>
                )}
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
                <li>Enter IGN → see progression stage, next boss, max-range (or Magician spell-power) suggestions, and click any prime for its breakdown</li>
                <li>Use Gear Audit tabs: <strong>Current view</strong>, <strong>Check Prime for each stage</strong>, and <strong>Equipment Stats</strong></li>
                <li><strong>Equipment Stats</strong> shows the item table + Range Gain Basis (Spell Power Basis for Magicians)</li>
                <li>Read-only; Group Ironman characters can&apos;t be looked up here</li>
              </ul>
              <button
                type="button"
                className="guide-card-hit"
                aria-label="Open Character Lookup"
                onClick={() => onNavigate('characterInfo')}
              />
            </section>

            {!isRegular && (
              <section className="guide-card guide-card-action">
                <div className="guide-card-heading">
                  <h3>Ironman Ranking</h3>
                  <span className="guide-card-open" aria-hidden="true">Open →</span>
                </div>
                <ul>
                  <li>Combined Hardcore + Fallen + Group Ironman leaderboard for Lv 280+ endgame Ironmen</li>
                  <li>Filter by base class (All Thieves) or one job (Shadower)</li>
                  <li>Search by name; ranked by level and EXP; Group Ironman rows have no Look up button</li>
                  <li>Open <strong>View infographics</strong> for job, guild, and level distributions</li>
                </ul>
                <button
                  type="button"
                  className="guide-card-hit"
                  aria-label="Open Ironman Ranking"
                  onClick={() => onNavigate('rankings')}
                />
              </section>
            )}

            {isRegular && (
              <section className="guide-card guide-card-action">
                <div className="guide-card-heading">
                  <h3>Player Ranking</h3>
                  <span className="guide-card-open" aria-hidden="true">Open →</span>
                </div>
                <ul>
                  <li>Combined Regular, Hardcore, and Fallen leaderboard for Lv 280+ players</li>
                  <li>Filter status, level (280+ / 291+), class, or search by name</li>
                  <li>Open <strong>View infographics</strong> for job, guild, and level distributions</li>
                </ul>
                <button
                  type="button"
                  className="guide-card-hit"
                  aria-label="Open Player Ranking"
                  onClick={() => onNavigate('rankings')}
                />
              </section>
            )}

            <section className="guide-card guide-card-action">
              <div className="guide-card-heading">
                <h3>My Character</h3>
                <span className="guide-card-open" aria-hidden="true">Open →</span>
              </div>
              <ul>
                <li>Magician uses INT and Magic attack (Matt) to show static <strong>Spell Power</strong>, SCS Optimizer value in Spell Power terms, and resulting Spell Power in the <strong>Quick Spell Power Calculator</strong>; Calculate DPM remains unavailable for Magician</li>
                {isRegular ? (
                  <>
                    <li>Enter the essential stats, including Job; individual job buffs are automatic in both modes, while Regular party buffs stay as checkboxes</li>
                    <li>Power exclusions are optional and affect the Power display only</li>
                    <li><strong>Quick Range Calculator</strong> sits below Character as an optional what-if</li>
                  </>
                ) : (
                  <>
                    <li>Enter the essential stats, including Job; Ironman job attack buffs plus Call of the Wild and Empress&apos;s Prayer are automatic</li>
                    <li><strong>Quick Range Calculator</strong> is optional above; Damage bonuses below are optional — required only for Calculate DPM (hidden for Magician)</li>
                    <li><strong>Reset to default</strong> is at the top of the Character card</li>
                  </>
                )}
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
