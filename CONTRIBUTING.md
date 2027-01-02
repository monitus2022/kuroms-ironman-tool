# Contributing to KuroMS Ironman Tool

You do not need to be a professional developer to maintain this project. You do need to:
- provide or verify game facts,
- keep changes small,
- ask an AI assistant to follow this repository's maintenance docs,
- and wait for checks and a preview before merging.

## Read first

- `AGENTS.md` — hard rules, source hierarchy, repo map, and release checklist
- `docs/maintenance/update-playbook.md` — how to process a game update
- `docs/maintenance/change-matrix.md` — where each kind of change lives
- `docs/maintenance/source-policy.md` — how to record evidence and uncertainty
- `docs/maintenance/game-update-intake.md` — what to gather before implementing an update

## Report first, code second

Most maintenance starts with an issue using one of the templates:

- **Game update / patch notes** — public announcement links or pasted patch text, especially small patches not published on the public announcements page
- **Data correction** — wrong skill, item, buff, formula, drop, or label
- **New content** — new job, weapon type, equipment type, system, or map
- **Bug report** — broken behavior, layout, or calculation

Include:
- date/server context if known,
- exact item/skill/job IDs where available,
- source URL or paste of the relevant patch note,
- expected vs actual behavior,
- screenshots for UI issues and the browser/mode/tab for bugs.

Do not include account credentials, private chat exports, or other people's personal information.

## AI-assisted workflow

When asking an AI assistant to make a change, start with:

> Read `AGENTS.md`, then follow the relevant maintenance docs before editing. If this is a game update, perform the intake in `docs/maintenance/game-update-intake.md` first and show me the plan and missing questions before changing code.

A good AI-assisted change should:

1. Restate the request and identify the source of truth.
2. Ask for missing patch notes or unverified mechanics instead of guessing.
3. Make one focused change, not a drive-by rewrite.
4. Update tests, docs, support status, and release notes together.
5. Run the required checks and report any failures.
6. Leave unrelated working-tree changes untouched.

Review the diff and the preview before asking the maintainer to merge. AI assistants should not merge PRs.

## Development cycle conventions

1. **Start from current `dev` and push every commit to `dev`.** Do not use separate feature branches unless the maintainer explicitly asks. Check `git status` first.
2. **Follow the current PR workflow.** Update the active `dev` → `main` PR, or open a new PR from `dev` when there is no active PR; one release/focused change per PR. Do not mix an urgent hotfix with a large feature unless the maintainer asks.
3. **Update data/references before code when game facts change.** Keep calculations generic; avoid adding class-specific hacks in components.
4. **Add or update tests** for calculation behavior, unknown/unsupported states, and UI copy changes. Use synthetic fixtures instead of full database extracts.
5. **Run checks:**
   ```bash
   npm run verify
   npm run test:e2e
   ```
   For UI changes, also run `npm run dev` and check the affected screen in light/dark mode and narrow viewports.
6. **Update user-facing docs** (`README.md`, `docs/guides/`, in-app help dialogs) when behavior or copy changes.
7. **Bump the release version** and add a player-facing section to `docs/versioning.md` (see `AGENTS.md` release checklist). `npm run check:release` must pass.
8. **Commit and push**, then open or update a PR. The maintainer approves and merges.

## Testing and CI expectations

- Unit/domain tests: `npm test` or `npm run test`
- Typecheck/build/release markers: `npm run verify`
- Browser end-to-end: `npm run test:e2e` (Playwright)
- Manual UI checks: affected page, empty/unknown states, light/dark theme, narrow width, accessible labels.

If a check fails, do not bypass it. Report the failure and fix it or ask the maintainer.

## Data rules

- Never commit full KuroDB/KuroMS database extracts or bulk downloads.
- Store only the minimal individual records the app needs, with IDs and source URLs/dates.
- Keep uncertainty visible: `confirmed`, `observed`, `provisional`, `legacy`, or `unknown`.
- If a new job, weapon, equipment type, or system cannot be mapped safely, show an unsupported state and add it to the intake/change list instead of guessing.

## Handover expectation

A future maintainer may not write TypeScript, but should understand how to use an AI assistant and follow a standard development cycle: source check, small change, tests, preview, CI, documented release, PR review, and merge by the maintainer. The `AGENTS.md` and maintenance docs exist so an AI assistant can guide that process.
