# AGENTS.md — KuroMS Ironman Tool

This repo is a static React + TypeScript + Vite webapp. Keep changes small, behavior-preserving, and verified. This file is the quick operating guide for coding agents; detailed behavior lives in `docs/requirements.md`, formulas in `docs/game-knowledge/formula.md`, data rules in `data/README.md`, and release history in `docs/versioning.md`.

## Read first

- Any change: this file, `docs/maintenance/update-playbook.md`, `docs/maintenance/change-matrix.md`, and the relevant `docs/game-knowledge/` / `docs/guides/` files.
- Game update or patch request: `docs/maintenance/game-update-intake.md`, `docs/maintenance/source-policy.md`, and `docs/game-knowledge/formula.md`.
- Non-coder / AI-assisted workflow: `CONTRIBUTING.md`.
- Release or PR work: `docs/versioning.md` and `docs/requirements.md`.

## Commands

```bash
npm run dev          # local Vite dev server
npm run typecheck    # tsc --noEmit
npm test             # Vitest run (safe, fast)
npm run test:watch   # Vitest watch
npm run build        # typecheck + production build
npm run verify       # typecheck + tests + production build + release version check (use before every commit/PR)
npm run check:release # check package/App/README/docs/patch-notes versions stay in sync
npm run test:e2e     # Playwright browser smoke tests
npm run verify:all   # verify + Playwright browser smoke tests (use before releases)
```

Node/npm are not on the default shell PATH in this environment; use `export PATH="/opt/homebrew/bin:$PATH"` before npm commands.

## Architecture map

- `src/App.tsx` — top-level route/mode wiring, header/guides dialogs, theme, and app-wide state.
- `src/routing.ts` — URL mode/tab routes (`/ironman/...`, `/regular/...`), default paths, and invalid/root path resolution; `public/_redirects` provides the Cloudflare Pages SPA fallback.
- `src/siteMode.ts` — Ironman/Regular site mode preference (`kuroms-tool-site-mode`, Ironman default) and mode-aware title helper.
- `src/domain/` — pure calculations, parsing, selectors, and domain types. Put formula/logic changes here and cover them with Vitest.
  - `formula.ts`, `calculator.ts`, `simulation.ts`, `characterJobs.ts` — range, damage, DPM, crit, automatic mode/job weapon attack buffs, and Character Job options/defaults.
  - `farming.ts`, `farmingRate.ts`, `mobs.ts`, `experience.ts` — farming rates and leveling.
  - `scs.ts`, `scsAdvisor.ts`, `scsRatios.ts`, `scsSimulation.ts`, `scsProgression.ts` — SCS math/simulation/advisor.
  - `characterInfo.ts`, `gearProgression/` (data, stats, rules, gems, prime, stage, audit), `gearCatalogue.ts`, `gearComparison.ts`, `gearRangeBasis.ts` — public character cards, gear audit/prime/stage/timeline, gear catalogue, comparisons.
  - `rankings/` (constants, types, normalize, api, selectors), `jobCatalog.ts` — Hardcore/Fallen/Group Ironman rankings plus Regular-mode Regular/Hardcore/Fallen player rankings, filters, distributions.
  - `hyperMarket.ts` — Regular-mode KuroMS Market Hyper 1/2/3 aggregation, PP percentile stats, 15-minute cache/in-flight dedupe, timeout and error handling.
- `src/components/` — React UI. Large views are split into focused subcomponents where practical (e.g. `CharacterInfoEquipment.tsx`, `CharacterInfoResult.tsx`, `GearAuditTable.tsx`, `RankingsInfographics.tsx`, `RankingsGroupButton.tsx`, the SCS `useScsTabModel`/`useScsBudgetAdvisorModel` + setup/results/deep-dive cards and Budget Advisor view); keep API fetching in domain/data helpers where practical.
- `src/data/` — typed wrappers over bundled data (`classes.ts`, `mobs.ts`, `experience.ts`, `bosses.ts`).
- `data/game/` — cross-cutting/API-facing game registries (jobs, job buffs/effects, weapon types, equipment slots, support status, sources); see `data/game/README.md`.
- `data/curated/` — maintained KuroMS data (item references, gear RNG, sets, fusing, superior items, progression, Hyper job/item IDs, sources). Treat as source of truth with `data/README.md`.
- `public/item-icons/` — minimal individual item icons for curated gear only, cropped from KuroDB item-atlas coordinates; never store full atlases or bulk database extracts.
- `data/*.csv` — flat datasets; `experience.csv` and `kuroms_mobs.csv` are used at runtime. `gear_leveling.csv` and `gear_absorption.csv` are legacy reference-only (runtime uses `gear-rng.json`).
- `src/state/` — persisted `AppState` split into `defaults.ts`, `hydrate.ts`, `hydrateScs.ts`, `lookup.ts`, `migrations.ts`, `storage.ts`, `keys.ts`, `buckets.ts`, `types.ts`; storage key: `kuroms-ironman-tool-state-v18` (see `keys.ts`).
- `src/styles.css` — entry point importing feature CSS files from `src/styles/` (tokens, base, rankings, shared, components, dialogs, scs, character-lookup, number-input, progression-timeline, patch-notes, character-compare, regular).
- `docs/` — app spec and release history at the root (`requirements.md`, `versioning.md`), player-facing guides in `docs/guides/` (`user-guide.md`, `personal_upgrade_priority.md`, `should_you_play_ironman.md`), and game-knowledge references in `docs/game-knowledge/` (formulas, gear RNG, progression, SCS, experience, Kurobot Q&A, Magician testing); UX reports live in `docs/tests/`.
- `docs/maintenance/` — agent/maintainer playbooks: update intake, update playbook, change matrix, source/evidence policy, and update-history template.
- `docs/versioning.md` — release history; the in-app Patch Notes dialog parses this file.

## Data and content rules

- Never fabricate metrics, dates, item stats, drop rates, or range values. Trace numbers to docs, curated data, or public character/KuroDB data.
- Do not commit bulk KuroDB/KuroMS database extracts. Add only minimal individual item IDs/info/icons needed by curated rules.
- `data/curated/hyper-items.json` is the manually maintained all-jobs universe for the Regular Hyper price page. After any KuroMS server update that adds, removes, or renames a job or adds, removes, or changes a Hyper ETC item/tier (including newly detected in-game Hyper items), check KuroDB's item index and public job-branch references and update the mapping, each job's `baseClass` category, its `snapshotDate`/`fetchedAt`/`notes`, and `src/data/curatedData.test.ts` before shipping. Never discover jobs from market search results: jobs with no active listings must remain visible.
- Keep public site/README/docs free of private, NDA, caregiving/medical, or personal details. Do not use betting/gambling terminology.
- Do not invent passives, set bonuses, or hidden formulas; mark unknown prime/data as unknown rather than guessing.
- If behavior/formula/data rules change, update the relevant docs: `docs/requirements.md` for spec/UI behavior, `docs/game-knowledge/formula.md` for math, `docs/game-knowledge/gear_rng.md` or `data/README.md` for gear data, `docs/guides/user-guide.md`/README for user-facing help, and `docs/versioning.md` for release notes when releasing.

## Source hierarchy and game-update intake

- Evidence priority when sources conflict (record the conflict and ask the maintainer rather than silently choosing):
  1. Reproducible in-game observation or controlled player test with conditions recorded.
  2. Official public KuroMS announcements and targeted KuroDB records for the named object.
  3. Maintainer-provided patch notes/text/screenshots.
  4. Dated Kurobot/KuroMS chat answers (short summary, date, topic — not raw private logs).
  5. Community/forum reports.
- When the user asks to "update the tool based on recent update" (or similar), run `docs/maintenance/game-update-intake.md` first. Do not start coding from memory or a partial announcement.
- Public major-patch source: `https://playkuro.com/forum/announcements`. For small/non-public patches, ask the maintainer to paste patch notes text/screenshots using the intake template. Do not bypass authentication or scrape private/chat sources.
- Record missing evidence and unverified mechanics explicitly before implementation. Unknown game data must show an unsupported/unknown state, never a guessed fallback.
- Calculate DPM is legacy/best-effort; Manual DPM is primary. Do not build skill-timing/tester pipelines or expand Calculate DPM into new systems unless the maintainer asks.

## Change recipes

### Add or change an input/state field
1. Update `src/domain/types.ts`.
2. Add default in `createDefaultState()` in `src/state/defaults.ts`.
3. Add hydration/normalization fallback for missing legacy values; avoid a new storage key unless the schema change is actually breaking.
4. Wire UI input and any dependent calculations/selectors.
5. Add/update state hydration tests and domain calculation tests (`src/state.test.ts`, `src/domain/`).
6. Update docs/help copy if user-visible.

### Change a formula or curated rule
1. Update pure domain code and curated JSON/docs source.
2. Add a focused regression test with a concrete example.
3. Run `npm run verify`.
4. Check related consumers (SCS progression, farming rate, simulations, gear audit, rankings) rather than only the immediate screen.

### KuroMS server update (jobs / Hyper ETC items)
1. Run the intake in `docs/maintenance/game-update-intake.md` and log the source checked in `docs/maintenance/update-history.md`.
2. Check the public announcement/intake notes for added, removed, or renamed jobs and for changed `Hyper 1/2/3` items or item IDs, then confirm affected job mappings from public job-branch references/KuroDB targeted records.
3. Update `data/curated/hyper-items.json` with only the minimal job labels, Hyper 1/2/3 item IDs, and `baseClass` category, and refresh `snapshotDate`/`fetchedAt`/`notes`.
4. Update `src/data/curatedData.test.ts` expectations (count/unique IDs/base classes/sample mappings) and any display label mappings when the job universe changes.
5. Run `npm run verify`.

### New job, weapon type, equipment type, or system
1. Run intake first; do not guess IDs, multipliers, stat profiles, or effects.
2. Use `docs/maintenance/change-matrix.md` to find affected files/tests.
3. Add synthetic API fixtures and safe unknown/unsupported behavior; verify unknown data does not silently fall back to a guessed value.
4. Update relevant docs, tests, and release notes; run `npm run verify` and `npm run test:e2e`.

### API fields / external KuroMS data
- Public APIs used by the app are under `https://playkuro.com/api/...`. Keep requests cancellable/error-handled; cache public ranking loads for 60s.
- Group Ironman members do not have public character cards/portraits or guild/gear data; show the group name/details instead and keep Guild distribution solo-only.
- Rankings default to Hardcore + Fallen only. Group Ironman loading is opt-in via the **Include Group Ironman** toggle (default Off, not persisted); keep solo/group fetches and caches separate so the initial leaderboard loads fast.
- Do not add bulk character-card fetching or heavy uncached polling.
- Regular-mode **Hyper Prices** uses three parallel `POST https://playkuro.com/api/market/owl-search` requests (`Hyper 1/2/3`, Perfect Pitch only), caches the aggregated snapshot for 15 minutes in memory + `localStorage`, dedupes in-flight loads, and enforces a 30-second manual refresh cooldown. Keep the table seeded from `data/curated/hyper-items.json`, keep fetch/aggregation logic in `src/domain/hyperMarket.ts`, and avoid adding polling, `active-stores` crawls, or price history without an explicit backend decision.

## Verification and UI checks

- Domain/state logic is covered by Vitest; run `npm run verify` before committing.
- Lightweight UI component tests use Vitest + Testing Library + jsdom (`// @vitest-environment jsdom` at the top of `.test.tsx` files).
- Browser smoke tests live in `tests/e2e/` using Playwright with mocked KuroMS API routes; run `npx playwright install chromium` once locally if needed. CI runs `npm run verify` then `npm run test:e2e`.
- For UI changes, also verify in the browser (dev/preview), including responsive/narrow behavior and light/dark styling when relevant. Check console errors and horizontal overflow.
- When changing shared sticky headers, popovers, or tables, test scrolling and click/outside-click/Escape behavior.

## Git, PRs, and releases

- Work on `dev`; do not commit directly to `main`.
- **Every commit/push must go to `dev` and follow the current PR workflow.** Do not create or push separate feature branches unless the user explicitly asks; update the active `dev` → `main` PR (or open a new PR from `dev` when no active PR applies).
- Release workflow: commit/push `dev`, open or update a PR to `main`, and **never merge it yourself** — the user approves/merges.
- **Never push follow-up work to an old PR once it has been approved or merged.** If more changes are needed after approval/merge, bump to a new version and open a new PR from `dev` to `main`.
- Patch release checklist (update together):
  - `package.json` + `package-lock.json` via `npm version <x.y.z> --no-git-tag-version`
  - `src/App.tsx` `APP_VERSION` / `APP_UPDATED`
  - `README.md` current version
  - `docs/requirements.md` version line
  - `docs/versioning.md` current version + new section at top (newest first)
  - `src/domain/patchNotes.test.ts` expected newest version
  - Run `npm run check:release` (also part of `npm run verify`) to verify version markers match.
- Do not stage unrelated untracked personal files.
- Prefer targeted edits and incremental refactors over broad rewrites; keep existing exports/behavior stable and run tests after each step.
