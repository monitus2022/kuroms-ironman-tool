# Game Data Registries

Small, versioned registries for cross-cutting KuroMS game facts used by calculations and agents. They are bundled JSON (no runtime database fetch, no bulk KuroDB extracts).

Read `docs/maintenance/registry-design.md` and `docs/maintenance/source-policy.md` before editing.

| File | Purpose |
| :--- | :--- |
| `manifest.json` | Schema version, as-of date, registry file list |
| `sources.json` | Source metadata referenced by `sourceIds` |
| `jobs.json` | Base classes, job lines/job IDs, labels, stat profiles, class job order |
| `effects.json` | Job buffs and future generic effects (target/operation/scope/status) |
| `weapon-types.json` | Item-ID prefixes, weapon multipliers/classes, Magician spell-power-only weapons |
| `equipment-slots.json` | API slot names -> display labels/canonical slots and unknown-slot policy |
| `support.json` | Capability support status (including legacy Calculate DPM and future systems) |

## Editing rules

- Add/update records with a source ID and `status` (`confirmed`, `observed`, `provisional`, `legacy`, `unknown`).
- Keep IDs unique and exact game IDs (skills/items/jobs) when applicable.
- Unknown API data must remain unknown/unsupported; do not add guessed fallbacks.
- Do not bulk-copy database files. Add only the minimal record needed.
- Run validation after edits:

```bash
npm run verify
```

or the focused registry test:

```bash
npx vitest run src/domain/gameRegistry.test.ts
```

## Adding a new job

1. Add the job ID to the appropriate job line in `jobs.json` (or add a new job line + base class reference).
2. Add/confirm `statProfile` (or leave `null` with `profilePolicy: "inferred-from-card"` until verified).
3. Add/update `weapon-types.json` if a new weapon type is needed.
4. Add job buffs in `effects.json` if applicable.
5. Update `support.json` when a system becomes supported for the class.
6. Follow the checklist in `docs/maintenance/change-matrix.md` and add tests.

## Adding a new weapon type

Add a `weaponTypes` record with non-overlapping `itemIdPrefixes`, `multiplier` (or `null` with `spellPowerOnly: true`), compatible classes, status, and source IDs. Unknown prefixes intentionally return no weapon type so physical range calculations fail safely as missing weapon instead of guessing.

## Adding a new equipment slot

Add a slot to `equipment-slots.json` with `apiSlot`, display `label`, canonical slot, status, and source IDs. Unknown slots use `unknownSlotPolicy` and should be reviewed before calculation support is added.
