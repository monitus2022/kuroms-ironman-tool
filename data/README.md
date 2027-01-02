# Data Directory

This folder holds curated datasets and the existing flat CSV datasets used by the app.

- `game/` — validated cross-cutting/API-facing game registries (jobs/job lines, job buffs/effects, weapon types, equipment slots, support status, sources, manifest). See `game/README.md` and `docs/maintenance/registry-design.md`; validation runs through `npm run verify` (`src/domain/gameRegistry.ts`).
- `curated/` — manually maintained KuroMS-specific knowledge from credited sources: RNG rules, superior eligibility, fusing, boss progression, Hyper job/item IDs, source credits, and individual item references.
- `*.csv` — existing flat datasets: `experience.csv` and `kuroms_mobs.csv` are used directly by the app; `kuroms_mobs.csv` and `curated/boss-progression.json` include the individual KuroDB `Mob_ID` and `ETC_ID` values used for bundled monster, boss, and ETC icons in `public/mob-icons/{id}.png` and `public/etc-icons/{id}.png` (copied from KuroDB entity icons/item atlas tiles; custom Farming/Boss selections use the bundled Orange Mushroom icon `1210102.png`); `public/item-icons/{itemId}.png` stores minimal individual icons for curated item references only, cropped from KuroDB item-atlas tiles (no full atlas files); `Hyper 1/2/3` drop rows intentionally leave `ETC_ID` blank because they represent job-specific variants and share a generic bundled `H` icon at `public/etc-icons/hyper.svg`; `gear_leveling.csv` and `gear_absorption.csv` are legacy reference tables only (runtime uses `curated/gear-rng.json`).

## KuroDB usage policy

Do **not** store or download full KuroDB database extracts in this repository or at runtime. Full-database possession violates KuroMS/KuroDB terms of service.

- Storing/using an **item ID and that individual item's info** is allowed.
- Keep only the minimal individual item info needed for items explicitly referenced by the tool's progression/RNG data.
- Never commit raw bulk files such as `item-index.json`, `wz-data.json`, or `server-data.json`, or full lists of items, monsters, drops, or recipes.
- There is no bulk sync script for the full database. Add or update only the individual items your curated rules actually use.
- Do not fetch official database JSON at app runtime.

## Stat keys

Use the same keys as Character Lookup equipment stats everywhere:

`str`, `dex`, `int`, `luk`, `hp`, `mp`, `watk`, `matk`, `wdef`, `mdef`, `acc`, `avoid`, `speed`, `jump`, `critChance`, `critDamage`.

Displayed shorthand: `watk` = **Watt**, `matk` = **Matt**.

All item IDs are strings using the numeric item ID (for example `"1332130"`).

## Curated datasets

Every curated file included in this repo currently starts with a `_comment` field and clearly marked `EXAMPLE ONLY` entries showing the expected shape. Replace those values with verified data and remove the `_comment` field before relying on them.

Every curated record should reference a `sourceId` from `curated/sources.json`.

### `curated/sources.json`

```json
{
  "version": 1,
  "sources": [
    {
      "id": "gear-rng-notes",
      "name": "KuroMS gear RNG notes",
      "url": "https://example.com/source",
      "notes": "Maintainer-verified ranges"
    }
  ]
}
```

### `curated/item-references.json`

Minimal info for **individual items** referenced by curated rules. Only items actually listed in `docs/game-knowledge/player_progression.md` are included; never bulk-populate from the database.

- `baseStats` stores the KuroDB **midpoint** value for each stat.
- `attributeRoll` is the symmetric half-width shared by STR/DEX/INT/LUK.
- `attackRoll` is the symmetric half-width shared by Watt/Matt.
- `statRolls` (optional) overrides `attributeRoll`/`attackRoll` per stat, e.g. Royal Von Leon weapons have 14–18 main stat and 9–11 secondary stat.
- `min = base - roll`, `max = base + roll`; `0` = fixed, missing/null = not yet populated.
- `sourceId` at file level applies to the items unless an item overrides it.

```json
{
  "version": 1,
  "sourceId": "kurodb-item-pages",
  "snapshotDate": "2026-12-23",
  "fetchedAt": "2026-12-26",
  "statRollConvention": "Symmetric half-width per stat: min = baseStats[stat] - statRoll[stat], max = baseStats[stat] + statRoll[stat]. Missing or 0 means fixed. baseStats stores KuroDB midpoint values.",
  "items": [
    {
      "itemId": "1332130",
      "name": "Raven Horn Baselard",
      "category": "Weapon",
      "reqLevel": 140,
      "reqJob": 8,
      "tuc": 11,
      "reqStats": { "str": null, "dex": null, "int": null, "luk": null },
      "baseStats": {
        "str": 0, "dex": 15, "int": 0, "luk": 15,
        "hp": 0, "mp": 0, "watk": 150, "matk": 0,
        "wdef": 0, "mdef": 0, "acc": 100, "avoid": 0,
        "speed": 0, "jump": 0
      },
      "attributeRoll": 1,
      "attackRoll": 3,
      "description": "Boss Damage: +10% Final Damage: +5%",
      "wzSource": "Character.wz"
    }
  ]
}
```

Only stats present/nonzero on the item are rolled within their group. If any item rolls stats that are currently 0 in the database, note that exception explicitly when adding roll data.

### `curated/gear-rng.json`

Global RNG rules, bucket-based pools, and per-item overrides.

- `defaultBasis`: `"gear_rng"` (intrinsic gear RNG only) or `"total_with_scrolls"` (includes SCS). A pool/override may specify its own `basis`.
- `rules`: global rule definitions for `crafting`, `leveling`, `absorption`, `superior`, `scs`. `rules.crafting.itemIds` lists Maker-crafted progression set gear (boss-dropped accessories excluded); `gems`, `gemLayout`, and `productionStimulator` store advanced Maker bonus ranges used by Gear Audit prime.
- `pools`: each pool lists `itemIds` following shared RNG ranges/counts.
- `overrides`: per-item exceptions keyed by item ID.

Example pool/override shape:

```json
{
  "version": 1,
  "defaultBasis": "gear_rng",
  "rules": {
    "crafting": {},
    "leveling": {},
    "absorption": {},
    "superior": {},
    "scs": {}
  },
  "pools": [
    {
      "id": "endgame-armor",
      "label": "Endgame armor",
      "itemIds": ["1003800"],
      "leveling": {
        "maxLevel": 8,
        "perLevel": {
          "str": [1, 3],
          "dex": [1, 3],
          "int": [1, 3],
          "luk": [1, 3],
          "watk": [1, 2],
          "matk": [1, 2]
        }
      },
      "absorption": {
        "maxRolls": 5,
        "perRoll": {
          "str": [1, 5],
          "dex": [1, 5],
          "int": [1, 5],
          "luk": [1, 5],
          "watk": [1, 5],
          "matk": [1, 5]
        }
      },
      "sourceId": "gear-rng-notes",
      "notes": ""
    }
  ],
  "overrides": {
    "1003800": {
      "poolId": "endgame-armor",
      "maxLevel": 10,
      "maxAbsorptions": 7,
      "notes": ""
    }
  }
}
```

### `curated/superior-items.json`

Explicit superior eligibility because KuroDB has no reliable superior tag.

```json
{
  "version": 1,
  "items": [
    {
      "itemId": "1092088",
      "superior": true,
      "maxSuperiorSlots": 5,
      "sourceId": "gear-rng-notes",
      "notes": ""
    }
  ]
}
```

### `curated/fusing.json`

Set membership and deterministic fusion transitions. Fusing transfers 20% (currently, from `docs/game-knowledge/gear_rng.md`) with `nearest` rounding and destroys the source item.

Fusions use `transferBasis: "final_total_stats"` (includes base stats, leveling, Maker crafting, scrolling, absorption, and superior gems), `includes`, and `weaponClassMustMatch: true`. Valid paths are Von Leon -> Empress, Empress -> Tyrant, Empress -> CRA/Fafnir, Tyrant -> AbsoLab, and CRA/Fafnir -> AbsoLab.

```json
{
  "version": 1,
  "sets": [
    { "id": "von-leon", "label": "Von Leon", "itemIds": [] },
    { "id": "empress", "label": "Empress", "itemIds": [] },
    { "id": "tyrant", "label": "Tyrant", "itemIds": [] },
    { "id": "cra", "label": "Chaos Root Abyss", "itemIds": [] }
  ],
  "fusions": [
    {
      "id": "von-leon-to-empress",
      "fromSet": "von-leon",
      "toSet": "empress",
      "transferPercent": 20,
      "rounding": "nearest",
      "destroySource": true,
      "maxUsesPerItem": 1,
      "slotMapping": { "hat": "hat", "top": "top", "bottom": "bottom" },
      "sourceId": "gear-rng-notes",
      "notes": ""
    }
  ]
}
```

Supported fusion options include `slotMapping`, `allowedSourceSlots`, `transferBasis`, `includes`, and `weaponClassMustMatch`.

`curated/gearset_items.json` lists the item IDs belonging to each fusion set (`von-leon`, `empress`, `tyrant`, `cra`, `absolab`).

### `curated/boss-progression.json`

Manual boss grouping, order, difficulty, and key drops. Optional `itemNames` maps ETC/material item IDs to display names for key-drop tooltips. Store only the boss/mob IDs the tool needs. Optional progress flags: `progressionStage: false` skips a boss in stage detection (Pink Bean), and `upcoming: true` marks future/unreleased nodes in the opt-in progression timeline.

```json
{
  "version": 1,
  "bosses": [
    {
      "id": "chaos-zakum",
      "name": "Chaos Zakum",
      "mobIds": ["8800100", "8800101", "8800102"],
      "order": 1,
      "tier": "midgame",
      "recommendedPartySize": 1,
      "keyItemIds": ["1003112", "1012478", "1132296"],
      "sourceId": "gear-rng-notes",
      "notes": ""
    }
  ]
}
```

### `curated/non-boss-progression.json`

Manual non-boss gear progression from `docs/game-knowledge/player_progression.md`, attached to progression timeline stages.

```json
{
  "version": 1,
  "sourceId": "gear-rng-notes",
  "items": [
    {
      "itemId": "1182175",
      "timelineNodeId": "blackgate-gear",
      "timingLabel": "Blackgate gear",
      "obtainedBy": "Exchanging ETCs in Deep Leafre",
      "sourceId": "gear-rng-notes"
    }
  ]
}
```

`timelineNodeId` is the stage node where the item is listed, or `null` for level-milestone items (Lv 250 / Lv 270) that have no boss stage. Item IDs must exist in `curated/item-references.json`; display names come from there. Non-boss items are matched by item ID against the entered IGN's equipped gear and never advance stage detection.

### `curated/hyper-items.json`

Manually maintained all-jobs universe for the regular-server Hyper ETC price page. It maps every current KuroMS job to its Hyper 1/2/3 ETC item IDs and MapleStory base-class category (`baseClass`) so the page can keep all jobs visible even when a job has no active market listings and group/filter them by category. KuroMS Market search only returns jobs with active listings, so market results must never be used to discover the job list.

```json
{
  "version": 1,
  "sourceId": "kurodb-item-pages",
  "baseClassSourceId": "maple-job-branches",
  "snapshotDate": "2026-12-23",
  "fetchedAt": "2026-12-29",
  "jobs": [
    { "jobId": "hero", "job": "Hero", "hyper1": "4037000", "hyper2": "4037030", "hyper3": "4037060", "baseClass": "warrior" }
  ]
}
```

- `jobId` is the stable lookup key and `job` is the display label. `hyper1`, `hyper2`, `hyper3` are numeric item IDs stored as strings and must be unique across all jobs (currently 40 jobs / 120 IDs).
- `baseClass` is the job's base class and the price page's category: `warrior`, `magician`, `bowman`, `thief`, or `pirate` (for example Hero → warrior, Angelic Buster → pirate, Kain → bowman, Khali → thief, Illium → magician). Every base class must stay represented; the page shows the capitalized label from the shared job catalog.
- Market listings join by numeric `itemId`, not by name: KuroDB mixes Roman and Arabic tier suffixes, while KuroMS Market returns Arabic tier names for every job.
- **Maintenance is required after KuroMS server updates.** Whenever KuroMS adds, removes, or renames a job, or adds, removes, or changes a Hyper tier/ETC item (including newly detected in-game Hyper items), update this dataset before shipping the corresponding app change. Check the current KuroDB item index for the affected `Hyper 1/2/3` entries, add only the individual job labels and item IDs needed here (never bulk-import the index), assign the new job's MapleStory base class from public job-branch references, update `snapshotDate`/`fetchedAt`/`notes`, and update the count/ID/category expectations in `src/data/curatedData.test.ts` if the job or tier count changed. If a job's base class ever changes, update `baseClass` here too.
- Do not drop zero-listing jobs from this file. Having all jobs visible with empty listing rows is intended behavior; a missing row here silently hides the job from the price page even when listings exist.

## Responsibility split

**Manual/curated:** item IDs and minimal info for individual referenced items, boss/mob IDs, progression order and key items, RNG pools/ranges/max rolls, per-item overrides, superior eligibility, fusing transitions/mappings, SCS inclusion basis, the all-jobs Hyper item mapping, credits and notes.

**No full-database snapshot:** official data is not mirrored in this repository. When new gear or bosses are added to progression, look up only the individual items/bosses needed and add those records to the curated files.

## Fusing / rounding note

For deterministic fusing:

- Value: `round(sourceFinalStat × transferPercent / 100)` using nearest-integer rounding (`.2`/`.4` down, `.6`/`.8` up; `20%` examples: `202 -> 40`, `203 -> 41`, `204 -> 41`)
- Average with nearest rounding is not always exactly `round(average × transferPercent / 100)`; derive from the source distribution where exact average output is needed.
- Fusion chains compose previous RNG layers, so calculations must preserve the progression chain rather than flattening to base stats.
- The same rounding applies across all tier fusions: Von Leon -> Empress, Empress -> Tyrant / CRA / Fafnir, Tyrant -> AbsoLab, Fafnir -> AbsoLab.
