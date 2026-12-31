# Maintenance Documentation

Practical guides for maintaining the tool as KuroMS changes. Read `AGENTS.md` first.

| Document | Use when |
| :--- | :--- |
| [update-playbook.md](update-playbook.md) | End-to-end workflow for a game patch or content update |
| [game-update-intake.md](game-update-intake.md) | Starting any "update the tool based on recent update" request; collecting patch notes and evidence |
| [change-matrix.md](change-matrix.md) | Mapping a change (new job, weapon type, equipment type, skill, gear, UI) to code, data, and tests |
| [source-policy.md](source-policy.md) | Recording sources, confidence/status, and resolving conflicts |
| [registry-design.md](registry-design.md) | Phase 2 plan for codifying jobs, effects, weapon types, equipment slots, and support status |
| [update-history.md](update-history.md) | Log template for completed update checks |
| [registry-design.md](registry-design.md) | Phase 2 registry design and migration notes |

Game registry data lives under `data/game/`; see `data/game/README.md` for editing rules.

No private or login-gated chat sources are required. Use public KuroMS announcements, maintainer-provided patch notes, targeted KuroDB records, and verified player tests.
