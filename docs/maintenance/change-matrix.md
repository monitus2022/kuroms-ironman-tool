# Change Matrix

Map each game or tool change to the files, data, and checks to review. Add or update a synthetic test fixture for every API/data shape change.

## Job / class changes

Common files:
- `src/domain/jobCatalog.ts` — job IDs, job lines, labels, base classes
- `src/domain/characterJobs.ts` — selectable jobs per base class, defaults, normalization
- `src/domain/formula.ts` — individual job buffs and attack-buff multiplier
- `src/data/classes.ts` — base class stats and weapon options
- `src/domain/characterInfo.ts` — API job label, stat profile assumptions
- `src/domain/gearProgression/stats.ts` — job-based primary/secondary/attack profile
- `src/domain/gearRangeBasis.ts` — lookup weapon/stat basis and job buffs
- `src/components/CharacterPanel.tsx` — job selector, attack buff list, help copy
- `src/components/CharacterOnboardingCard.tsx` — onboarding fields by base class
- `src/components/CharacterComparePanel.tsx` — comparison copy/buff notes
- `docs/game-knowledge/formula.md`, `docs/requirements.md`, `docs/guides/user-guide.md`, in-app Math/User guide dialogs

Unknown/new API data is detected by domain diagnostics and covered by synthetic tests; maintainers should record the new shape in maintenance docs/registry design rather than adding website warning banners.

Checklist for a new job:
- Add the job ID to the correct job line/base class and label mapping
- Confirm stat profile: primary, secondary, attack stat (`watk`/`matk`), and whether special handling exists
- Confirm default weapon(s) and add any new weapon type first
- Confirm individual job buffs/effects; keep flat vs percentage and base-stat vs pre-buff gear-attack scope explicit
- Update support availability where relevant (SCS, Lookup, DPM, etc.)
- Update rankings filters if job universe changes
- Add tests for job options, job normalization, buff multiplier, lookup/gear basis, and onboarding/UI labels
- Add synthetic fixture for API card job/label/profile if applicable

## Weapon type / weapon item changes

Common files:
- `src/data/classes.ts` — My Character weapon selector options and multipliers
- `src/domain/gearRangeBasis.ts` — item-ID prefix/multiplier mapping and main-weapon selection
- `data/curated/item-references.json` — curated item references used for prime/audit
- `src/domain/gearProgression/prime.ts` / `rules.ts` / `data.ts` — weapon class/fusion/scrolling rules
- `src/domain/gearComparison.ts` — duplicate weapon pairing/quality
- Tests: `src/domain/gearRangeBasis.test.ts`, gear progression/comparison tests, synthetic API fixtures

Checklist for a new weapon type:
- Add type/multiplier mapping without a guessed default for unknown prefixes/IDs
- Map compatible jobs and update My Character weapon selector if selectable
- Confirm `watk`/`matk` stat and scrolling/fusion behavior
- Add curated item records only for items actually needed
- Test main-weapon selection with duplicate/cosmetic/Android weapon entries and both card orders
- Ensure an unknown/unsupported weapon produces an explicit missing/unknown basis reason, not a made-up multiplier

## Equipment type / slot / stat changes

Common files:
- `src/domain/characterInfo.ts` — API normalization, slot labels, stat keys, equipment table columns
- `src/domain/gearProgression/data.ts`, `rules.ts`, `stats.ts`, `prime.ts`, `audit.ts`, `stage.ts` — categories, stat profiles, slots, prime/scrolling, progression
- `src/components/CharacterInfoResult.tsx`, `CharacterInfoEquipment.tsx` — equipment table/cosmetics/pets
- `src/components/GearAuditTable.tsx`, `GearProgressionPanel.tsx`, `RangeBasisCard.tsx` — gear audit/range basis
- `data/curated/*.json` — curated item references/RNG/progression data

Checklist for a new equipment slot/category/stat key:
- Register API slot/category mapping and display label; avoid falling through silently to a wrong slot
- Decide whether it is gear, cosmetic, pet, or unknown; preserve unknown raw data for display
- Add stat column/label if it affects calculations; otherwise show as extra/unsupported
- Check prime/audit/scrolling/fusion/progression applicability or mark unsupported
- Add synthetic API fixture for the new slot/category and unknown fallback test
- Update equipment table, Gear Audit, Overall Prime, and Range Basis copy/tests if behavior changes

## Skill / buff / effect changes

Common files:
- `src/domain/formula.ts` — current job buffs, flat vs percentage attack math
- `src/domain/scsMetric.ts`, `scsRatios.ts`, `scsRatios.test.ts` — SCS attack-buff application and references
- `src/domain/characterInfo.ts` / `gearRangeBasis.ts` — Character Lookup equipment attack multiplier
- `docs/game-knowledge/formula.md`, `magician_testing.md`, `kurobot_qa.md`, `docs/game-knowledge/scs.md`
- Tests: `characterJobs.test.ts`, `scsMetric.test.ts`, `scsRatios.test.ts`, `gearRangeBasis.test.ts`, component tests

Rules:
- Record whether a modifier is flat or percentage, applies to base stats, panel attack, or pre-buff gear attack, and whether it is self/party/active/passive
- Do not apply a buff twice (e.g. flat values already in final panel attack)
- Check max level and mode/job conditions; cite source
- Update all consumers consistently (My Character, Lookup, SCS, Compare, guides)
- Future Phase 2: add/move effect into `data/game/effects.json` with status/source before wiring code

## Hyper / Link / V Matrix / new system changes

- First intake: determine whether the system exists on KuroMS, exact mechanics, per-class data, and whether tool support is in scope
- Do not add partial guessed calculations
- Add to `docs/maintenance/update-history.md` and the support/availability discussion
- If unsupported or details are incomplete, show a clear unsupported/unknown state in the UI and document the open questions
- Future Phase 2: register capability/effect descriptors and support flags centrally; avoid class-specific checks scattered across components

## Damage formula / Spell Power / SCS changes

Common files:
- `src/domain/formula.ts` — damage range, Spell Power, attack-buff multiplier
- `src/domain/scs.ts`, `scsMetric.ts`, `scsProgression.ts`, `scsRatios.ts`, `scsAdvisor.ts`, `scsSimulation.ts`
- `src/components/Scs*.tsx`, `StatWatkRatioCard.tsx`, `RollCheckerCard.tsx`, `useScs*.ts`
- Tests: `src/domain/scs*.test.ts`, `ScsTab.test.tsx`, e2e SCS flows
- Docs: `docs/game-knowledge/formula.md`, `docs/game-knowledge/scs.md`, `docs/game-knowledge/magician_testing.md`, math dialog copy

Rules:
- Use exact per-outcome math where breakpoints/nonlinearity exist; do not replace with one linear approximation
- Keep physical Range and Magician Spell Power metric labels/values consistent across planner/checker/simulation/progression/market
- Update help copy and accessible labels alongside calculations
- Do not change confirmed constants from an unverified source; add to open questions first

## Gear data / RNG / progression changes

Common files:
- `data/curated/item-references.json`, `gear-rng.json`, `gearset_items.json`, `fusing.json`, `superior-items.json`
- `data/curated/boss-progression.json`, `non-boss-progression.json`
- `data/kuroms_mobs.csv`, `data/experience.csv`
- `src/domain/gearProgression/*`, `src/domain/gearRangeBasis.ts`, `src/domain/gearComparison.ts`
- `src/data/mobs.ts`, `src/data/bosses.ts`, `src/domain/farming.ts`, `src/domain/calculator.ts`

Rules:
- Keep minimal curated data only; no bulk database files
- Record source ID/date and conventions (midpoint vs roll, fused/unfused, superior eligibility)
- Add/update tests for new item IDs, unknown items, and progression detection
- Update docs `gear_rng.md` / `player_progression.md` when rules change

## UI / copy / guide-only changes

Common files:
- Components under `src/components/`, styles in `src/styles.css` and `src/styles/`
- `src/components/MathDocsDialog.tsx`, `UserGuideDialog.tsx`, `Guide` docs
- `docs/guides/`, `README.md`

Check:
- Light and dark theme
- Narrow viewport/table overflow
- Accessible names/labels and keyboard use
- Empty/missing/unsupported states
- Tests/e2e if selectors or visible behavior change

## Always check

- `npm run verify`
- `npm run test:e2e`
- `docs/versioning.md` release note and version markers (`AGENTS.md` checklist)
- Unrelated working-tree changes left untouched
