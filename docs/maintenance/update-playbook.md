# Game Update Playbook

Use this when the maintainer asks to update the tool for a KuroMS patch or content change.

## Step 1 — Intake first

Follow [game-update-intake.md](game-update-intake.md). Do not edit code or game data until intake is complete.

At minimum:
- Check public announcements at `https://playkuro.com/forum/announcements`.
- Ask the maintainer for patch notes text/screenshots if the public page does not cover the update or the change is a small patch.
- List affected systems, unresolved questions, and evidence status.

## Step 2 — Triage the impact

Use [change-matrix.md](change-matrix.md) to map each change to its files, data, UI, and tests.

Typical categories:
- New or changed job / job line / job buff
- New weapon type or weapon multiplier
- New equipment slot/category/stat
- Skill, Hyper skill/stat, or future system (Link Skills, V Matrix, etc.)
- Damage formula or SCS rule
- Gear RNG, progression, boss, mob, or drop data
- UI, copy, or guide-only change

If a change is mentioned but details are missing, add it to the intake report as an open question. Do not fill gaps with guesses.

## Step 3 — Plan before editing

Write a short plan for the maintainer when the change touches calculations or new systems:

- What changed in the game
- Which files/registries are affected
- What evidence supports each change
- What will be implemented now
- What stays unsupported or provisional
- What tests and manual checks will prove the change

For large or ambiguous patches, wait for confirmation before implementing.

## Step 4 — Data and code first, then UI

1. Update the smallest source of truth for the game fact (curated data/registry or domain constant with source notes).
2. Update calculation/domain code and tests.
3. Update UI labels, help text, unsupported states, and accessible labels.
4. Add or update synthetic fixtures for new API-shaped data (job IDs, weapons, slots, duplicate items).
5. Never store full KuroDB extracts; keep only the individual records needed.

## Step 5 — Documentation and release notes

- Update `docs/requirements.md`, `docs/game-knowledge/` docs affected by the change, and user guides/in-app help when player-facing behavior changes.
- Add player-facing bullets to `docs/versioning.md`.
- Bump version markers using the checklist in `AGENTS.md`.
- For a game update, add an intake/history entry using `update-history.md`.

## Step 6 — Verify

Run:

```bash
npm run verify
npm run test:e2e
```

For UI changes, also:
- run the app locally and inspect the affected screen,
- check light and dark themes,
- check a narrow viewport for overflow,
- check empty/missing/unsupported states,
- check that changed copy is also reflected in relevant help dialogs.

## Step 7 — PR and merge

- Commit and push on `dev` with a focused message; do not use separate feature branches unless the maintainer explicitly asks.
- Open or update the current PR from `dev` with summary, evidence/source notes, and checks run.
- Do not merge the PR yourself.
- If a release note section is missing or a check failed, fix it before requesting review.

## Do not

- Implement a new system from a vague announcement.
- Treat KuroDB as proof of unverified hidden mechanics.
- Replace an unsupported state with a default multiplier/stat guess.
- Add a class-specific condition in a component when a shared data/effect path is appropriate.
- Expand Calculate DPM into new systems unless the maintainer explicitly asks.
- Include unrelated working-tree changes or private/chat content in the PR.
