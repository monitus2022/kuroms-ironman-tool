# Source and Evidence Policy

Game knowledge in this repo is a mix of public static data, official patch notes, private-source summaries, and player observations. Record where facts come from and how certain they are.

## Evidence hierarchy

Use this order when sources disagree. Record conflicts and ask the maintainer instead of choosing silently.

1. **Verified in-game observation** — reproducible test/observation with conditions recorded
2. **Official public KuroMS announcement or targeted KuroDB record** — authoritative for the named change/static object, but not necessarily proof of hidden behavior
3. **Maintainer-provided patch notes** — pasted text/screenshots/links from the maintainer
4. **Dated Kurobot / KuroMS chat answer** — useful lead; summarize the answer, date, and topic
5. **Community/forum report** — use with caution and seek confirmation

Official announcements often list a change without full mechanics; KuroDB may show static WZ data that differs from server behavior. Mark that distinction.

## Status values

| Status | Meaning | Implementation rule |
| :--- | :--- | :--- |
| `confirmed` | Verified in game or backed by an exact official/public source with no unresolved conflict | May drive calculations/UI |
| `observed` | Measured from a recorded run/sample with conditions noted; not independently repeated | May be shown with source/conditions; mark if provisional |
| `provisional` | Based on maintainer-provided notes, Kurobot, or partial evidence; not independently verified | Implement only when the maintainer accepts the risk; label clearly and keep easy to revise |
| `legacy` | Kept for compatibility/best-effort but not actively verified or expanded | Do not extend to new systems without explicit request |
| `unknown` | Not enough evidence | Show an unsupported/missing state; do not calculate or guess |

Calculate DPM is currently `legacy`/best-effort. Manual DPM is the primary supported workflow.

## What to record

For each game fact or changed rule, capture:

- Stable identifier/name and relevant game IDs
- Short fact/effect
- Status from the table above
- Source type and concrete reference (announcement URL + date, KuroDB entity ID/URL, issue/PR, or "maintainer-provided patch notes" with date)
- Test/sample conditions when applicable
- Related file/doc/record
- Open question if anything is unresolved

Do not store:
- Full KuroDB database extracts or bulk downloads
- Raw private chat logs, account details, or other people's personal information
- Unverified screenshots containing personal/private data

## Recording patterns

- Prefer concise summaries over raw transcripts for maintainer-provided notes or Kurobot answers.
- Keep IDs exact (item/skill/job IDs) and do not round or invent values.
- When a source is unavailable, write that explicitly in the intake report rather than omitting it silently.
- When a new fact replaces an old one, update the related doc/tests and note the change in the release note if player-facing.
- For UI copy, avoid implying a provisional/estimated value is exact.

## Source metadata going forward

Phase 2 will introduce `data/game/sources.json` and records referencing source IDs. Until then, put source notes in the relevant maintenance/game-knowledge doc and PR description so they can be migrated without losing context.
