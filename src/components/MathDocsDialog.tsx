import { useEffect, useRef } from 'react';

interface MathDocsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function MathDocsDialog({ open, onClose }: MathDocsDialogProps) {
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
        className="docs-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="math-docs-title"
      >
        <div className="docs-header">
          <div>
            <h2 id="math-docs-title">How the calculations work</h2>
            <p>The calculation steps used by this calculator.</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button docs-close"
            aria-label="Close calculation details"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="docs-body">
          <section className="docs-section">
            <h3>Damage range</h3>
            <pre className="formula-block">{`effective mastery = mastery % × 0.9
damage min = (main stat × weapon multiplier × effective mastery + secondary stats) × WATK / 100
damage max = (main stat × weapon multiplier + secondary stats) × WATK / 100
average range = (min + max) / 2`}</pre>
          </section>

          <section className="docs-section">
            <h3>Damage per skill</h3>
            <pre className="formula-block">{`damage per cast = average range × skill damage % × hits × targets × crit × Final Damage × Normal/Boss Damage × Hyper 3 Final Damage × Hyper 1 MT/ST Reinforce × Job skills`}</pre>
            <ul>
              <li>
                <strong>Final Damage:</strong> Hyper 2 Reinforce, Hyper Stat Final Damage, Guild
                skill Final Damage, and Gear Final Damage are added together, then applied as one
                multiplier.
              </li>
              <li>
                <strong>Normal / Boss Damage:</strong> Farming uses Normal Damage; Boss uses Boss
                Damage. Boss includes Hyper 2 Bossrush. Hyper Stat Normal/Boss Damage, Guild
                skill Normal/Boss Damage, and Gear Normal/Boss Damage are added within the active
                mode. Normal and Boss Damage are never combined.
              </li>
              <li>
                <strong>Hyper 3:</strong> Final Damage applies to active skills including the
                signature skill, but not to the Hyper 3 FMA itself. Hyper 3 also provides the FMA
                skill and adds an extra line to every other active skill, scaling to 20% at Extra
                Lines Lv 10.
              </li>
              <li>
                <strong>Hyper 1 MT Reinforce</strong> applies only to the MT signature skill in
                Farming. <strong>ST Reinforce</strong> applies only to the ST signature skill in
                the Boss Calculator. Neither applies to other skills.
              </li>
              <li>
                <strong>Hyper 1 Spread</strong> adds 1 MT target per level (base 6, max Lv 2 = 8).
              </li>
              <li>
                <strong>Job skills</strong> are multiplied individually (e.g. Combat Orders, Holy
                Shield, Dagger Mastery).
              </li>
              <li>
                <strong>Expected crit multiplier</strong> = crit rate × (1 + crit damage) + (1 −
                crit rate).
              </li>
            </ul>
          </section>

          <section className="docs-section">
            <h3>Hyper skill levels</h3>
            <p>All Hyper levels scale linearly from Lv 0 to max:</p>
            <ul>
              <li>Hyper 1 MT Reinforce / ST Reinforce: 2% per Lv, 20% max each.</li>
              <li>Hyper 1 Spread: +1 MT target per Lv, max Lv 2 (6 → 8 targets).</li>
              <li>Hyper 2 Reinforce (Final Damage) / Bossrush (Boss Damage): 2% per Lv, 20% max each.</li>
              <li>
                Hyper 3 Extra Lines: 2% per Lv, 20% max. Final Damage: 1% per Lv, 10% max. The FMA
                is unaffected by Hyper 3 Final Damage, MT/ST Reinforce, and extra lines.
              </li>
              <li>Hyper Stat Final / Normal / Boss Damage: 1% per Lv, 10% max each.</li>
            </ul>
          </section>

          <section className="docs-section">
            <h3>DPM and farming</h3>
            <ul>
              <li>
                DPM = sum of (damage per cast × casts per minute) across all skills, plus the
                Hyper 3 extra line. The signature skill&apos;s casts per minute default to damage
                meter counts (signature casts ÷ FMA casts × 60 ÷ 10, e.g. 3942 / 284 × 60 / 10 ≈ 83.28), or you can
                switch to Casts / min and enter your own calculation.
              </li>
              <li>The Boss Calculator forces every skill&apos;s target count to 1.</li>
              <li>
                Kills per minute = DPM / mob HP, soft-capped at 999 because the server cannot
                spawn mobs faster; EXP per kill = HP / 15; PP per kill = HP / 100,000,000 (0 in
                Lionheart Castle).
              </li>
              <li>
                Hourly yields = kills per minute × per-kill yield × 60 × rate multiplier.
              </li>
              <li>
                The DPM distribution simulation rolls every damage line between your minimum and
                maximum range and rolls crits independently.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
