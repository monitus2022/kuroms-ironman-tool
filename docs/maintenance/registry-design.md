# Game Knowledge Registry Design (Phase 2)

Status: design accepted and implemented in v3.5.2: `data/game/` jobs, effects, weapon types, equipment slots, support, sources, manifest, validator, module migration to those registries, API compatibility diagnostics, support-matrix DPM guard, and knowledge index. Still future/gradual: replacing every remaining one-off UI support check, moving progression/gear wrappers, and expanding effect primitives for future systems.

## Goal

Make KuroMS game facts readable and maintainable without scattering them across components or relying on a single maintainer's memory. Coding agents and non-coder maintainers should be able to:

1. Find where a game fact lives.
2. Add or update the fact with a source and confidence status.
3. See validation failures when a new job, weapon type, equipment slot, or system is incomplete.
4. Keep Markdown explanations separate from machine-used facts.

## Non-goals

- Do not mirror or download the full KuroDB/KuroMS database. Keep only minimal records needed by the app.
- Do not add community skill-timing/DPM tester infrastructure. Manual DPM is primary; Calculate DPM is legacy/best-effort.
- Do not build speculative Link Skill / V Matrix calculators before their actual KuroMS rules are known.
- Do not require a backend or runtime database fetch for core data.

## Proposed layout

```text
data/game/
  manifest.json          # registry list, schema version, as-of date
  sources.json           # source metadata
  jobs.json              # base classes, job lines, job IDs/labels, stat profiles
  effects.json           # job/skill modifiers with targets/scopes/status
  weapon-types.json      # weapon type prefixes, multipliers, compatibility
  equipment-slots.json   # API slot/category -> display/semantic mapping
  support.json           # capability availability by class/system
  progression.json       # optional later: wraps/migrates existing progression data
```

Existing `data/curated/` stays for gear RNG, item references, fusion, superior items, Hyper item mappings, and progression data during migration. New cross-cutting/API-facing registries start in `data/game/`; gear/progression files can be wrapped or moved later if that reduces duplication.

Player/agent-facing Markdown remains under `docs/game-knowledge/`, with a central index that links each topic to its registry records and evidence.

## Shared conventions

- `schemaVersion`: integer; bump when incompatible fields change.
- `asOf`: ISO date (`YYYY-MM-DD`) for the latest human review of that file.
- IDs: stable kebab-case strings for records; exact numeric game IDs where applicable.
- Status values: `confirmed`, `observed`, `provisional`, `legacy`, `unknown` (defined in [source-policy.md](source-policy.md)).
- Source references: every volatile fact lists `sourceIds`; every ID resolves in `sources.json`.
- JSON files are bundled/imported by the app; no comments or runtime fetching.
- Keep human explanations in Markdown and link to stable record IDs instead of duplicating numeric facts in multiple places.

## Example schemas

### `manifest.json`

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "game": "KuroMS",
  "registries": {
    "sources": "sources.json",
    "jobs": "jobs.json",
    "effects": "effects.json",
    "weaponTypes": "weapon-types.json",
    "equipmentSlots": "equipment-slots.json",
    "support": "support.json"
  }
}
```

### `sources.json`

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "sources": [
    {
      "id": "kurodb-skill-12120007",
      "type": "kurodb",
      "url": "https://playkuro.com/database/#skills/12120007",
      "retrievedAt": "2026-12-31",
      "notes": "Final Flame Elemental max-level text; snapshot 2026-12-23"
    },
    {
      "id": "kurobot-blaze-final-flame-elemental",
      "type": "kurobot",
      "retrievedAt": "2026-12-31",
      "notes": "Maintainer-provided dated Q&A summary"
    }
  ]
}
```

Source types: `official-announcement`, `kurodb`, `maintainer-patch-notes`, `kurobot`, `in-game-test`, `community`, `repository-data`, `repository-doc`, `maintainer-decision`.

### `jobs.json`

Preserve current job/class behavior while removing duplicated switch logic.

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "baseClasses": [
    {
      "id": "magician",
      "label": "Magician",
      "allLabel": "All Magicians",
      "jobLineIds": ["fp-arch-mage", "il-arch-mage", "bishop", "blaze-wizard", "luminous", "battle-mage"]
    }
  ],
  "jobLines": [
    {
      "id": "blaze-wizard",
      "baseClassId": "magician",
      "label": "Blaze Wizard",
      "jobIds": [1200, 1210, 1211, 1212],
      "statProfile": {
        "primary": "int",
        "secondary": ["luk"],
        "attack": "matk"
      },
      "status": "confirmed",
      "sourceIds": ["kurodb-job-1212"]
    }
  ],
  "jobLabels": [
    { "jobId": 0, "label": "Beginner", "baseClassId": null },
    { "jobId": 100, "label": "Swordsman", "baseClassId": "warrior" }
  ]
}
```

Notes:
- `jobLabels` hold advancement labels (`Fighter`, `Crusader`, `Hero`) and base/beginner job labels; job-line labels are the current max-job names.
- `defaultWeaponIds` is an optional future field; until My Character weapon lists are migrated, weapon options remain derived by existing class/weapon code.
- `statProfile: null` with `profilePolicy: "inferred-from-card"` preserves legacy behavior for job lines that currently infer their profile from card stats; fill in a verified profile when confirmed.
- For existing classes, the initial registry must reproduce the current `jobCatalog.ts` / `characterJobs.ts` / `gearProgression/stats.ts` behavior exactly, including special cases; do not silently “fix” unrelated class profiles during migration.

### `effects.json`

Start with the modifiers the app actually uses today, then extend when new systems arrive.

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "effects": [
    {
      "id": "blaze-wizard-final-flame-elemental",
      "kind": "job-buff",
      "jobLineId": "blaze-wizard",
      "skillId": 12120007,
      "label": "Final Flame Elemental",
      "effect": {
        "target": "magicAttack",
        "operation": "percent",
        "value": 3,
        "appliesTo": "preBuffGearAttack",
        "scope": "self",
        "activation": "passive"
      },
      "status": "confirmed",
      "sourceIds": ["kurodb-skill-12120007"]
    }
  ]
}
```

Effect scope vocabulary should distinguish:
- `baseStat` vs `preBuffGearAttack` vs `finalPanelAttack`
- `flat` vs `percent`
- `self` / `party`
- `passive` / `active` / `aura`

Only add primitives that current or confirmed systems need. New systems can add new primitives with tests instead of class-specific branches.

### `weapon-types.json`

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "weaponTypes": [
    {
      "id": "dagger",
      "label": "Dagger",
      "itemIdPrefixes": [133],
      "multiplier": 3.6,
      "compatibleBaseClasses": ["thief"],
      "status": "confirmed",
      "sourceIds": ["maintainer-weapon-table"]
    },
    {
      "id": "bow",
      "label": "Bow",
      "itemIdPrefixes": [145],
      "multiplier": 3.4,
      "compatibleBaseClasses": ["bowman"],
      "status": "confirmed",
      "sourceIds": ["maintainer-weapon-table"]
    }
  ]
}
```

Rules:
- Prefix groups must not overlap.
- Unknown item IDs/prefixes must produce an explicit unknown weapon type; never default to a guessed multiplier.
- Magician weapons can carry `"spellPowerOnly": true` / `"multiplier": null` so no weapon multiplier is used in Spell Power.
- My Character weapon choices can derive from this registry once migrated; item-specific names remain in curated item references.

### `equipment-slots.json`

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "slots": [
    {
      "apiSlot": "weapon",
      "label": "Weapon",
      "category": "gear",
      "canonicalSlot": "weapon",
      "status": "confirmed"
    },
    {
      "apiSlot": "faceAcc",
      "label": "Face Accessory",
      "category": "gear",
      "canonicalSlot": "faceAccessory",
      "status": "confirmed"
    }
  ],
  "unknownSlotPolicy": {
    "displayFallback": "humanize-api-slot",
    "calculation": "unsupported",
    "diagnostic": "unknown-equipment-slot"
  }
}
```

Unknown slot/category behavior is explicit: display the raw/humanized label if needed, but do not silently apply a wrong stat/profile or prime rule.

### `support.json`

```json
{
  "schemaVersion": 1,
  "asOf": "2026-12-31",
  "capabilities": [
    {
      "id": "scs",
      "status": "supported",
      "subjectType": "class",
      "subjects": ["all"]
    },
    {
      "id": "calculated-dpm",
      "status": "legacy",
      "subjectType": "class",
      "subjects": ["all"],
      "reason": "Best-effort estimate; Manual DPM is primary",
      "sourceIds": ["maintainer-decision-2026-12-31"]
    },
    {
      "id": "v-matrix",
      "status": "unknown",
      "subjectType": "class",
      "subjects": ["all"],
      "reason": "Future KuroMS system; rules not yet collected"
    }
  ]
}
```

Support statuses: `supported`, `partial`, `legacy`, `unsupported`, `unknown`. UI notices and availability checks should read from this registry instead of scattering one-off `isMagician` checks.

## API compatibility layer

The public character-card API can introduce new jobs, weapons, slots, or stat keys. Normalize cards into a stable internal shape and attach diagnostics rather than guessing:

- `unknown-job`: job ID not registered; preserve raw label, disable unsupported lookups/calculations
- `unknown-job-line`: known base class but new job line
- `unknown-equipment-slot`: unmapped API slot/category; show item but do not apply unknown calculations
- `unknown-weapon-type`: weapon item ID/prefix not mapped; disable physical range basis with `missing-weapon`-style reason
- `duplicate-weapon-slot`: multiple weapon entries; select main combat weapon using registry/quality rules and keep decorative entries in stats only

Every diagnostic gets a synthetic fixture under `src/domain/` or test data (small payloads only). Diagnostics are maintainer/test-facing documentation and checks, not website notices; the public UI only shows the existing safe fallback/unsupported calculation state. Add/update these fixtures and maintenance docs whenever a new API shape appears.

## Validation and CI

Phase 2B adds a validator (run from tests and/or a `check:data` script) enforcing:

- schema versions and required fields
- unique record IDs and job IDs
- valid references (`sourceIds`, `jobLineId`, `baseClassId`, `defaultWeaponIds`)
- status values from the allowed set
- no overlapping weapon ID prefixes; every curated weapon maps to a known type or is explicitly flagged unknown
- every job line has a stat profile and default weapon(s)
- every supported/legacy capability has a reason if not `supported`
- parity tests against current behavior during migration (same job catalog, buff multipliers, slot labels, weapon multipliers)

No data registry can contain fabricated facts; initial migration records copy existing documented values and attach source/status metadata.

## Migration plan

1. **Jobs registry**
   - Add `data/game/jobs.json` mirroring current `jobCatalog.ts`, `characterJobs.ts`, and `gearProgression/stats.ts`.
   - Refactor those modules to read the registry, preserving exported APIs.
   - Add parity/validation tests.

2. **Weapon types and equipment slots**
   - Add `weapon-types.json` + `equipment-slots.json`.
   - Replace hardcoded prefix switch in `gearRangeBasis.ts` and slot label map in `characterInfo.ts`.
   - Add unknown-type/slot diagnostics and tests.

3. **Effects/job buffs**
   - Move `JOB_ATTACK_BUFFS` data to `effects.json` with source/status metadata.
   - Keep `formula.ts` calculations generic; add tests for flat vs percentage and scope.

4. **Support matrix**
   - Add `support.json`; gradually replace scattered class/feature guards in App/SCS/DPM helpers and UI notices.
   - Mark Calculate DPM `legacy`; Mark Manual DPM/current SCS/Lookup capabilities `supported`.

5. **Progression/gear data**
   - Add schema wrappers/validation for existing `data/curated/*.json`; avoid unnecessary file moves until migration is proven.
   - Document source/status conventions in `data/README.md`.

6. **Knowledge index**
   - Add `docs/game-knowledge/README.md` mapping topics to registry records and evidence docs.

## Decisions to confirm before Phase 2B implementation

1. `data/game/` will coexist with `data/curated/` initially (gear/progression data stays in `data/curated/`; cross-cutting/API registries live in `data/game/`).
2. Job stat profiles belong in `jobs.json` per job line, initially preserving current behavior exactly.
3. Support matrix capability IDs (`scs`, `lookup`, `calculated-dpm`, `hyper`, `link-skills`, `v-matrix`, etc.) and status labels above.
4. Calculate DPM is registered as `legacy`; Manual DPM remains `supported`.
5. Unknown API job/weapon/slot always surfaces an explicit diagnostic/unsupported state, never a guessed multiplier/profile.
