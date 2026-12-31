# Game Update Intake

Run this protocol first whenever the maintainer asks to:

- "Update the tool based on recent update"
- "Sync with the latest KuroMS patch"
- "Check for new game changes"
- "Update data from recent announcements"

Do not start coding from memory. Produce an intake report and list missing questions before implementation.

## Sources and order

### 1. Public major patches — KuroMS announcements

Check:

`https://playkuro.com/forum/announcements`

- Read announcements since the last checked/verified date recorded in repo history or the maintainer's message.
- Record each announcement title, date, and URL.
- Extract concrete facts only: jobs, weapons, equipment, skills, Hyper/Link/V Matrix systems, formulas, gear, progression, mobs, drops, UI/economy changes relevant to the tool.
- Official announcements describe what changed; do not assume they contain every formula or implementation detail.

### 2. Maintainer-provided patch notes

Small patches may only be announced in game channels that the agent cannot access. Do not try to bypass authentication or scrape private/chat interfaces.

If the public announcement page does not cover the update, or the maintainer mentions a small patch, ask for the patch text, screenshots, or links:

```text
Please paste the recent KuroMS patch notes here, especially any changes not listed on
https://playkuro.com/forum/announcements.

Include:
- patch date / channel if known
- full text or screenshots for the relevant changes
- any known item/skill/job IDs

I will record this as maintainer-provided patch notes and mark unknown mechanics as
unverified until tested.
```

- Treat pasted text/screenshots as maintainer-provided evidence.
- Record date/source as provided; do not claim independent verification.
- Never include unrelated private chat, usernames, or personal information in the repo.

### 3. Targeted KuroDB lookups

Use KuroDB (`https://playkuro.com/database/`) only for the specific items, skills, jobs, or mobs named in the patch notes.

- Record the exact entity ID and URL where useful.
- Check skill max-level text, job IDs, item categories/slots, base stats, and descriptions only for relevant records.
- Do not bulk-download or store database extracts.

### 4. Maintainer/community Kurobot or chat answers

If the knowledge source is private:

- Ask the maintainer or a player to query it and paste a short summary.
- Record the date, topic, and concrete answer; do not store raw private chat logs.
- Treat it as a dated lead, not proof of in-game behavior.

### 5. In-game verification

If a change affects formulas, hidden buffs, proc behavior, hit counts, skill timing, or other mechanics that cannot be verified from public data:

- Mark it `provisional` or `unknown`.
- List the exact test or observation needed.
- Do not implement confident calculations from an unverified premise.

## What to look for in patch notes

- **Jobs/classes:** new job IDs/lines, renamed jobs, stat profiles, default weapons, job buffs
- **Weapons/equipment:** new weapon types/prefixes, equipment slots/categories, stat keys, requirements, item IDs
- **Skills/effects:** percentage/flat stat or attack buffs, passive/active/party conditions, max-level values, Hyper changes
- **New systems:** Hyper, Link Skills, V Matrix, etc.; whether they affect existing calculations and whether they should be unsupported for now
- **Formulas/mechanics:** damage formula, Spell Power, SCS rules, buff stacking, breakpoint behavior
- **Gear/progression:** new gear, prime/scroll/fusion/crafting changes, boss/non-boss progression
- **World data:** mobs, drops, maps, bosses, equipment
- **Tool-relevant UI/data issues:** duplicates, new API fields, changed response shapes

## Intake report template

Before implementation, return this summary to the maintainer:

```text
Update check date:
Requested change/trigger:
Last verified state/date:
Public announcements checked:
  - title / date / URL
Maintainer-provided patch notes:
  - date/source (or "requested; not yet provided")
KuroDB targeted lookups:
  - entity IDs / URLs
Kurobot/community information:
Changes found:
  - affected systems and files/registries (use change-matrix.md)
Open questions / missing evidence:
  - what needs maintainer input or in-game testing
Proposed implementation scope:
  - what will change now
  - what remains unsupported/provisional
Tests/docs to update:
```

## Decision rules

- Public announcements do not cover small patches: ask for patch text/screenshots; do not assume "no changes".
- A new job/weapon/equipment/system is announced without enough mapping: record it as pending/unsupported and ask; never guess IDs, multipliers, stat profiles, or effects.
- A patch changes an existing formula but details are incomplete: do not adjust confirmed calculations; add to open questions.
- Once the intake report is accepted, proceed with `update-playbook.md`.
