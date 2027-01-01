# Game Knowledge Index

Use this index to find where a game rule is explained and where its machine-readable data lives. Keep Markdown as the explanation/evidence layer; update the registries/tests when behavior depends on a fact.

Maintenance workflow: `AGENTS.md`, `docs/maintenance/update-playbook.md`, `docs/maintenance/change-matrix.md`, and `docs/maintenance/source-policy.md`.

## Game mechanics and formulas

| Topic | Explanation | Registry / code |
| :--- | :--- | :--- |
| Damage range, crit, Final Damage, Boss/Normal Damage | [formula.md](formula.md) | `src/domain/formula.ts`, `src/domain/calculator.ts` |
| Magician Spell Power and percentage job buffs | [formula.md](formula.md), [magician_testing.md](magician_testing.md) | `data/game/effects.json`, `src/domain/formula.ts`, `src/domain/scsMetric.ts` |
| Job percentages / INT effects / Kurobot answers | [kurobot_qa.md](kurobot_qa.md), [magician_testing.md](magician_testing.md) | `data/game/effects.json`, `data/game/support.json` |
| Legion bonuses (all jobs, max levels, priority) | [legion_bonuses.md](legion_bonuses.md) | [personal_upgrade_priority.md](../guides/personal_upgrade_priority.md), `src/domain/calculator.ts` (Wild Hunter FD) |
| Simulation validation example | [simulation_mt.md](simulation_mt.md) | `src/domain/calculator.ts` / tests |
| Experience table and rates | [experience.md](experience.md) | `data/experience.csv`, `src/domain/experience.ts` |
| SCS mechanics, thresholds, market math | [scs.md](scs.md) | `src/domain/scs*.ts`, `src/components/Scs*` |

## Jobs, equipment, and progression

| Topic | Explanation | Registry / code |
| :--- | :--- | :--- |
| Jobs, job lines, stat profiles, labels | [requirements.md](../requirements.md), [user-guide.md](../guides/user-guide.md) | `data/game/jobs.json`, `src/domain/jobCatalog.ts`, `src/domain/gearProgression/stats.ts` |
| Weapon types and multipliers | [formula.md](formula.md) | `data/game/weapon-types.json`, `src/domain/gearRangeBasis.ts` |
| Equipment slots/labels | [requirements.md](../requirements.md) | `data/game/equipment-slots.json`, `src/domain/characterInfo.ts` |
| Job buffs/effects | [formula.md](formula.md), [requirements.md](../requirements.md) | `data/game/effects.json`, `src/domain/formula.ts` |
| Capability/support status (SCS, Lookup, Calculate DPM, future systems) | [source-policy.md](../maintenance/source-policy.md) | `data/game/support.json`, `src/domain/gameRegistry.ts` |
| Gear RNG, scrolls, crafting, fusion | [gear_rng.md](gear_rng.md), [gear_roll_range_checklist.yaml](gear_roll_range_checklist.yaml) | `data/curated/gear-rng.json`, `data/curated/item-references.json`, `src/domain/gearProgression/` |
| Boss/non-boss gear progression | [player_progression.md](player_progression.md) | `data/curated/boss-progression.json`, `data/curated/non-boss-progression.json` |

## Maintenance references

| Topic | Document |
| :--- | :--- |
| Game update intake and source protocol | [game-update-intake.md](../maintenance/game-update-intake.md) |
| Update workflow | [update-playbook.md](../maintenance/update-playbook.md) |
| Change matrix (jobs, weapons, equipment, systems) | [change-matrix.md](../maintenance/change-matrix.md) |
| Registry design and migration plan | [registry-design.md](../maintenance/registry-design.md) |
| Source/evidence policy | [source-policy.md](../maintenance/source-policy.md) |
| Registry data editing rules | `data/game/README.md` |
| Curated data rules | `data/README.md` |

## Editing rule

If you add a fact that affects calculations or API handling:

1. Record the source/status in the relevant registry (`data/game/*.json`) or curated dataset.
2. Update the explanation Markdown.
3. Add/update tests (including synthetic API fixtures for new data shapes).
4. Run `npm run verify` and `npm run test:e2e` for affected UI.

Never copy full KuroDB extracts into this repo.
