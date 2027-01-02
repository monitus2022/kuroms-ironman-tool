import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';

interface MathDocsDialogProps {
  open: boolean;
  onClose: () => void;
}

const MATH_TOPICS = [
  { id: 'range', label: 'Range & stats' },
  { id: 'damage', label: 'Damage & skills' },
  { id: 'farming', label: 'Farming & DPM' },
  { id: 'gear', label: 'Gear progression' },
] as const;

type MathTopicId = (typeof MATH_TOPICS)[number]['id'];

export function MathDocsDialog({ open, onClose }: MathDocsDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeTopic, setActiveTopic] = useState<MathTopicId>('range');

  useEffect(() => {
    if (open) setActiveTopic('range');
  }, [open]);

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

  const selectTopic = (topicId: MathTopicId) => {
    setActiveTopic(topicId);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % MATH_TOPICS.length;
    if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + MATH_TOPICS.length) % MATH_TOPICS.length;
    }
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = MATH_TOPICS.length - 1;
    const nextTopic = MATH_TOPICS[nextIndex];
    selectTopic(nextTopic.id);
    const tabButtons =
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabButtons?.[nextIndex]?.focus();
  };

  return (
    <div
      className="docs-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="docs-panel math-docs-panel"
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

        <div className="math-docs-tabs" role="tablist" aria-label="Calculation topics">
          {MATH_TOPICS.map((topic, index) => (
            <button
              key={topic.id}
              id={`math-docs-tab-${topic.id}`}
              type="button"
              role="tab"
              className={[
                'math-docs-tab',
                activeTopic === topic.id ? 'active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-selected={activeTopic === topic.id}
              aria-controls={`math-docs-panel-${topic.id}`}
              tabIndex={activeTopic === topic.id ? 0 : -1}
              onClick={() => selectTopic(topic.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {topic.label}
            </button>
          ))}
        </div>

        <div className="math-docs-scroll" ref={scrollRef}>
          <div
            className="math-docs-content"
            id={`math-docs-panel-${activeTopic}`}
            role="tabpanel"
            aria-labelledby={`math-docs-tab-${activeTopic}`}
            tabIndex={0}
          >
            {activeTopic === 'range' && (
              <>
                <section className="docs-section math-docs-section">
                  <h3>Damage range</h3>
            <pre className="formula-block">{`effective mastery = mastery % × 0.9
damage min = (main stat × weapon multiplier × effective mastery + secondary stats) × Watt / 100
damage max = (main stat × weapon multiplier + secondary stats) × Watt / 100
average range = (min + max) / 2`}</pre>
          </section>

          <section className="docs-section math-docs-section">
            <h3>Magician Spell Power</h3>
            <pre className="formula-block">{`My Character (final in-game panel values):
Spell power S = Total INT + 5 × Matt + max(0, Total INT − 10,000)

Quick Spell Power Calculator / SCS:
  next INT = INT + INT increase
  next Matt = Matt + pre-buff Matt increase × active attack buff multiplier
  next S = next INT + 5 × next Matt + max(0, next INT − 10,000)

SCS Optimizer scores every outcome with exact S (including the 10,000 INT
breakpoint), and SCS Matt is treated as pre-buff gear Matt.
Magician percentage Magic ATT job buffs: Blaze Wizard Final Flame Elemental
+3%, Battle Mage Dark Aura +7%; flat +40 / +10 already belong in panel Matt.
Calculate DPM remains unavailable for Magician until the full damage pipeline
is confirmed.`}</pre>
          </section>

          <section className="docs-section math-docs-section">
            <h3>Watt-to-stat reference ratio</h3>
            <p>
              The reference panel shows how much extra average range and DPM you get per
              +1 main stat or +1 Watt at your saved stats. <strong>Watt</strong> means
              Weapon attack.
            </p>
            <pre className="formula-block">{`effective_mastery_fraction = mastery % × 0.9 / 100
main_coefficient = weapon multiplier × (1 + effective_mastery_fraction) / 2

range per +1 main stat = main_coefficient × panel Watt / 100
range per +1 panel Watt =
  (main stat × main_coefficient + secondary stats) / 100
range per +1 SCS Watt =
  range per +1 panel Watt × active Watt buff multiplier

main_stat_per_scs_watt =
  range per +1 SCS Watt / range per +1 main stat
1 SCS Watt ≈ main_stat_per_scs_watt × 1 main stat`}</pre>
            <ul>
              <li>
                Secondary stats are the class&apos;s actual secondary stat sum (for example
                STR + DEX for Thief).
              </li>
              <li>
                The attack buff multiplier combines the automatic individual job buff
                (when applicable in either mode — Bowmaster Marksmanship +25%, Corsair
                Jolly Roger +20%, Buccaneer Crossbones +15%, Blaze Wizard Final Flame
                Elemental +3% Magic ATT, or Battle Mage Dark Aura +7% Magic ATT using
                max-level values) with mode/personal buffs. Ironman mode multiplies by
                Call of the Wild (+10%) and Empress&apos;s Prayer (+4%), combined
                ×1.144. Regular mode applies Echo of Hero (+4%, personal buff active by
                default) or Call of the Wild (+10%, party checkbox that overrides Echo
                of Hero), plus optional Empress&apos;s Prayer (+4%, party checkbox).
                For Magician, the same multiplier scales pre-buff Matt increases. The
                Matt-to-INT reference shows both INT scaling tiers side by side with
                the saved tier highlighted: below 10,000 INT, 1 SCS Matt ≈
                5 × attack buff multiplier INT and +1 INT = +1 Spell Power; at
                10,000 INT or higher, 1 SCS Matt ≈ 2.5 × attack buff multiplier INT
                and +1 INT = +2 Spell Power.
              </li>
              <li>
                If Farming or Boss has a saved rotation in Calculate DPM mode, DPM scales
                linearly with average range:
                <br />
                <strong>
                  DPM gain = current rotation DPM × range gain / current average range
                </strong>
                . This is shown separately for +1 main stat and +1 SCS Watt.
              </li>
              <li>
                Generic example: if your average range is 50,000, +1 SCS Watt adds +100
                range, and your current Farming DPM is 3,000,000,000, the estimated Farming
                DPM gain is 3,000,000,000 × 100 / 50,000 = +6,000,000 DPM. Actual values
                depend on your saved character and rotation.
              </li>
              <li>
                This ratio is an approximate reference at your current stats; Roll Checker
                and Scroll Outcomes use exact discrete average-range results for each roll.
              </li>
            </ul>
          </section>
              </>
            )}

            {activeTopic === 'damage' && (
              <>
          <section className="docs-section math-docs-section">
            <h3>Damage per skill</h3>
            <pre className="formula-block">{`damage per cast = average range × skill damage % × hits × targets × crit × Final Damage × Normal/Boss Damage × Hyper 3 Final Damage × Hyper 1 MT/ST Reinforce × Skill multipliers`}</pre>
            <ul>
              <li>
                <strong>Final Damage:</strong> Hyper 2 Reinforce, Hyper Stat Final Damage,
                Wild Hunter Legion Final Damage (+1% per Lv, +5% max at Lv 5), Guild skill Final
                Damage, Gear Final Damage, and recognized global Final Damage skill rows from the
                Skill multipliers list (Combat Orders, Soul Link, Cross Surge, Elemental Drain,
                OOPArts Code, Hidden Peace, or rows named Final Damage / Global Final Damage) are
                added together, then applied as one multiplier. Dedicated skill/buff riders such
                as Hyper 1 Reinforce, Hyper 3 Final Damage, and Holy Shield still multiply
                separately.
              </li>
              <li>
                <strong>Normal / Boss Damage:</strong> Farming uses Normal Damage; Boss uses Boss
                Damage. Boss includes Hyper 2 Bossrush, Kuro&apos;s Blessing (+5% always active),
                Soul Splitter (+10% when checked; on by default for Ironman players or parties with
                a Shade), Hyper Stat Normal/Boss Damage, Guild skill Normal/Boss Damage, and Gear
                Normal/Boss Damage, added within the active mode. Normal and Boss Damage are never
                combined.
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
                <strong>Skill multipliers</strong> use one list for class
                skills/passives and custom attack-time effects not reflected in stats, range, or
                the damage bonuses above. Recognized global Final Damage rows are added into the
                additive Final Damage pool under the hood; all other rows are independent
                multipliers (enter bonus %: 50 = ×1.50, 5 = ×1.05; 50% and 5% = ×1.575 overall).
                A row marked <strong>Boss only</strong> applies only to the single-target Boss
                Calculator and is ignored in Farming.
              </li>
              <li>
                <strong>Expected crit multiplier</strong> = crit rate × (1 + crit damage) + (1 −
                crit rate).
              </li>
            </ul>
          </section>

          <section className="docs-section math-docs-section">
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
              <li>
                Legion bonuses: Wild Hunter Final Damage (+1% per Lv, max +5%) adds to the Final
                Damage pool. This calculator models Wild Hunter only; see Upgrade Priority for the
                recommended order.
              </li>
            </ul>
          </section>
              </>
            )}

            {activeTopic === 'farming' && (
              <>
          <section className="docs-section math-docs-section">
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

          <section className="docs-section math-docs-section">
            <h3>Overkill-adjusted farming estimate</h3>
            <p>
              Theoretical DPM treats all damage as useful. In-game, the final cast against a mob
              can overkill it. In Calculate DPM mode the app builds a repeating 1200-cast rotation
              from each skill&apos;s casts per minute share and simulates it in cast order against
              mob HP from 4 starting phases for 4 cycles each:
            </p>
            <pre className="formula-block">{`C_i = expected damage per cast per target
      (includes Hyper 3 extra line for non-FMA skills)

Build repeating rotation from each skill's casts/min share.

For each cast in order against the current mob:
  if C_i >= remaining HP: useful += remaining HP; reset mob HP
  else: useful += C_i; remaining HP -= C_i

efficiency_i = useful damage from skill i / total damage from skill i
adjusted DPM = Σ (theoretical DPM_i × efficiency_i)

adjusted KPM = min(adjusted DPM / mob HP, 999)`}</pre>
            <ul>
              <li>
                Assumes every skill hits its maximum target count and saturated maps supply enough
                targets for every cast.
              </li>
              <li>
                Uses average range and expected crit; excess damage on a killing cast is wasted and
                does not carry to another mob.
              </li>
              <li>
                When mob HP exceeds one full cycle&apos;s damage, whole no-kill cycles are
                fast-forwarded because all of their damage is useful.
              </li>
              <li>
                Assumes each target receives casts in the same repeating rotation order; actual
                target selection and cast timing can differ.
              </li>
              <li>Manual DPM mode uses the in-game DPM directly and skips this estimate.</li>
            </ul>
          </section>
              </>
            )}

            {activeTopic === 'gear' && (
              <>
          <section className="docs-section math-docs-section">
            <h3>Gear progression</h3>
            <p>
              Gear Progression is a read-only audit of the public character card. Stage
              detection uses equipped item IDs against boss drops, gear sets, and non-boss
              timing notes; Chaos Root Abyss is one grouped stage that requires the CRA
              hat, top, bottom, weapon, Fafnir Saddle, and CRA Spirit before Lotus is
              recommended. The opt-in <strong>Full Progression Path</strong> timeline
              shows the same stages from Blackgate gear through Damien, skips Pink Bean,
              groups CRA, and derives Completed / Current / Next / Future states from
              equipped boss gear only. Each stage also lists its recommended non-boss
              progression items with equipped checks matched against the entered IGN&apos;s
              gear. When the public card includes boss clear history, mapped clears add
              supporting Cleared badges and an Already cleared note for the recommended
              next boss; this is confirmation only and gear still sets the stage.
              Gollux clears are not shown in the character info page on the KuroMS website, so Gollux clears are confirmed by Magnus clears instead.
            </p>
            <h4 className="math-docs-subheading">Magician Spell Power</h4>
            <pre className="formula-block">{`magician spell power:
S = Total INT + (INT above 10,000) + 5 × buffed Gear Matt
  = Total INT up to 10,000 + 2 × (INT above 10,000) + 5 × buffed Gear Matt

Total INT = base INT × (1 + Maple/Monkey Warrior %) + equipment INT
buffed Gear Matt = equipment Matt × active lookup attack buff multiplier
                 (Call of the Wild / Empress's Prayer / applicable job attack buffs;
                  Ironman fixed @buffme or Regular lookup settings)

1 buffed Gear Matt = 5 INT up to 10,000 INT; 2.5 INT above 10,000 INT
LUK does not contribute to Magician Spell Power and is omitted from Magician Gear Audit columns and My Character stat inputs
spell power gain = S(selected prime) − S(current item)
magician gear % uses exact S at base-roll minimum, current, and selected prime

Only stats visible on the public character card are included; extra INT/Matt
from job skills, passives, or set bonuses are not visible in Character Lookup.`}</pre>
            <p>
              Magician cards use Spell Power instead of physical weapon range for
              Gear Audit, Gear %, Overall Prime %, and Compare two. The compact
              Magician Formula card on Gear Progression shows the same formula with
              the current card&apos;s stat breakdown.
            </p>
            <pre className="formula-block">{`prime stat = base max + Maker crafting max + leveling max + absorption max
             + scrolling max + superior gems + fusion donor bonus

base max = KuroDB midpoint + base roll
Maker crafting max = advanced Maker gems + Production Stimulator
                     (Maker-crafted set gear only)
leveling max = max per-level gain × max level
absorption max = max per-roll gain × max absorptions (boss drops only)

lookup total stat = base stat × (1 + Maple/Monkey Warrior %)
                    + sum of equipment item stats
lookup panel Watt ≈ gear Watt/Matt sum × active lookup Watt buff multiplier
                    × (1 + automatic job attack buff %)

Ironman Lookup: Maple/Monkey Warrior Lv 50 (+25%),
  Call of the Wild + Empress's Prayer (×1.144)
Regular Lookup: saved Maple and attack-buff settings
  (Call of the Wild / Empress's Prayer; Echo of Hero auto when Call is off)

maximum-range weight per +1 primary stat =
  equipped weapon multiplier × panel Watt / 100
maximum-range weight per +1 secondary stat = panel Watt / 100
maximum-range weight per +1 pre-buff Watt =
  (main stat × weapon multiplier + secondary stats) / 100
  × active lookup Watt buff multiplier
range gain = Σ (selected prime − current) × range gain per point
  (signed net replacement change; negative = range loss)

gear % = clamp(
  (Σ current × weight − Σ base min × weight)
  / (Σ selected prime × weight − Σ base min × weight)
  × 100,
  0,
  100
)

fusion donor bonus = round(donor final fused stat × 20%)  (nearest integer;
                     if the donor can itself fuse, include its own fusion bonus)
hammer slots = +2, except fixed 10-slot/no-hammer items
scrolling slots = TUC + hammer slots`}</pre>
            <h4 className="math-docs-subheading">Stat model and scrolling</h4>
            <ul>
              <li>
                <strong>Displayed stats:</strong> only the character&apos;s primary stat,
                secondary stat, and Watt (or Matt for INT), ordered STR / DEX / INT / LUK
                with Watt/Matt last.
              </li>
              <li>
                <strong>Prime scrolling:</strong> slots with a dedicated static special
                scroll use that scroll instead of the random MCS/SCS ceiling — Athena
                Pierce for Von Leon/Empress weapons, kataras, and Empress shields;
                Ruin&apos;s Gloves Scroll for Von Leon/Empress gloves; Tyrant&apos;s Glove
                Scroll (2049542) for Tyrant gloves; AbsoLab&apos;s Glove Scroll (2049560)
                for AbsoLab gloves; Ruin&apos;s/Forest&apos;s for earrings; Chaos Dragon,
                Fragment of Distorted Time, and Advanced Gollux for accessories; and
                Fafnir/AbsoLab weapon scrolls where applicable.
              </li>
              <li>
                <strong>Other scrolling:</strong> Superior Chaos Scroll target is chosen
                stat +20 and attack +10 per slot; other eligible gear uses Miraculous Chaos
                Scroll max +7 all stats and +7 Watt/Matt per slot.
              </li>
              <li>
                <strong>Maker crafting:</strong> Maker-crafted set gear (Von Leon, Empress,
                Tyrant armor, CRA/Fafnir, and AbsoLab armor/weapons; dropped
                accessories/shoulders/belts excluded) adds max advanced gems and
                Production Stimulator. Layout rule: <strong>Weapon = Advanced
                Diamond/Sapphire + Advanced Black Crystal + chosen main-stat crystal</strong>;
                <strong>Non-weapon = Advanced Black Crystal + chosen main-stat crystal +
                Advanced Dark Crystal</strong>; Production Stimulator applies to either
                layout (+2 per non-zero stat). That gives +5 Watt/Matt on non-weapons (+3
                Black +2 Stimulator) or +8 on weapons (+3 Diamond/Sapphire +3 Black +2
                Stimulator), plus main-stat crystal +5, Advanced Dark Crystal +5 existing
                stats on non-weapons.
              </li>
              <li>
                <strong>Superior gems:</strong> max +11 all stats (+7 chosen main stat) and
                +14 Watt/Matt when the base item has an attack type.
              </li>
              <li>
                <strong>Fixed-slot exceptions:</strong> Evolution Lab Master, Evolution
                Pendant, and Mark of Naricain have 10 slots, no hammer slots, and no
                absorption (they are not boss drops). Ruin Force Shield (1099015), the
                Demon Slayer default shield, is fixed with +160 STR/DEX/INT/LUK and
                +160 Watt/Matt, 0 upgrade slots, and is not fusible or boss gear.
              </li>
            </ul>
            <h4 className="math-docs-subheading">Fusion and prime breakdown</h4>
            <ul>
              <li>
                <strong>Fusion:</strong> fused prime adds 20% of the best matching
                previous-set donor&apos;s final fused stats (base, Maker crafting,
                leveling, scrolling, absorption, superior gems, and the donor&apos;s own
                fusion bonus if the donor is itself fused; multi-tier chains resolve
                recursively), rounded to nearest integer; same job/slot, weapon class
                must match. For example, Fafnir Damascus uses fused Raven Horn
                Baselard Watt final 326 → 20% = 65, not the unfused 276 → 55. Fused is
                auto-checked for fusible items when the current item&apos;s Watt/Matt is
                higher than its unfused prime attack (other stats are ignored); manual
                toggles override the automatic default.
              </li>
              <li>
                <strong>Prime breakdown:</strong> click any prime value in the Gear Audit
                table to open its component-by-item calculation — base roll, Maker
                crafting (advanced gems + Production Stimulator), leveling,
                absorption, scrolling (scroll name and slot count), superior gems, and the
                fusion donor bonus when Fused is checked.
              </li>
            </ul>
            <h4 className="math-docs-subheading">Range gain and gear %</h4>
            <ul>
              <li>
                <strong>Range gain and suggestions:</strong> Range gain is the net
                estimated maximum range change from replacing the current item with the
                selected prime, including negative gaps where current stats exceed prime.
                Remake/buy suggestions list only net-positive upgrades and rank them by
                that net gain; negative rows stay visible in the table as losses.
                Unfused fusible items also get a separate Fuse suggestion based on the
                donor bonus only from current stats, included in the same top-5 ranking;
                the audit table shows it as a second line bundled with the item for
                sorting. Fusion costs/resources and donor ownership are not modeled.
                It uses
                the looked-up character’s boosted base stats, displayed equipment stats
                sum, gear Watt/Matt with effective lookup Watt buffs plus the automatic
                individual job weapon attack buff from the card&apos;s job, and equipped
                weapon multiplier (maximum-range weights, no mastery assumption).
                Magician cards use Spell Power gain instead: equipment Matt is
                multiplied by active lookup attack buffs, LUK has 0 weight, and Overall
                Prime % compares estimated current and full-prime Spell Power.
                Ironman mode uses fixed automatic Maple / Monkey Warrior Lv 50 and Call
                of the Wild + Empress&apos;s Prayer settings with no manual controls;
                Regular mode uses the lookup controls. If the range basis cannot be
                estimated (unsupported job formula, missing weapon, or missing stats), it
                falls back to the signed unweighted raw stat change, disables Regular
                settings controls, and explains the reason. Suggestions always assume
                remaking gear on Ironman or buying a new copy on regular servers (never
                rescrolling).
              </li>
              <li>
                <strong>Gear %:</strong> normalizes current progress between the absolute
                base-roll minimum (0%) and the selected unfused or fused prime (100%),
                using the same max-range weights as Range gain (raw stat-point fallback
                when range weights are unavailable), clamped 0–100%. A row can show 100%
                while its net Range gain is negative when current weighted stats already
                meet or exceed prime; unknown rolls or unknown primes show — instead of
                a guessed value.
              </li>
            </ul>
          </section>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
