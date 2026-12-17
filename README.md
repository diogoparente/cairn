# harness

Diogo's lean agent harness: **one stable workflow** — five steps, one PRD template, one ledger, one gate
checklist. Nothing else is mandatory.

The workflow lives in **`harness/SKILL.md`** — that single file is the contract. Change it only when
the process itself changes, on purpose.

## The workflow

```
1 Frame ──► 2 Spec ──► 3 Build ──► 4 Verify ──► 5 Land & record
  ▲                   │
  └──── the loop ─────┘   repeat on the next-highest gap
```

| # | Step | Artifact | Gate before the next step |
|---|---|---|---|
| 1 | **Frame** — read the repo state; state the gap with its evidence | 3 lines | the gap has a number |
| 2 | **Spec** — write the PRD | `docs/prd/<slug>.md` | scope · acceptance criteria · metric |
| 3 | **Build** — branch, smallest complete change, tests first, `omp` | branch + commits | typecheck · lint · test · build green |
| 4 | **Verify** — gates yourself, criteria in the app, security if needed | evidence | every criterion checked |
| 5 | **Land & record** — commit, PR, deploy, measure | `docs/upgrades.md` row | ledger row exists |

Rules: PRD first · gates never weakened · one change per cycle · verify independently · record every cycle ·
no secrets. When a step is stuck, the skill names ONE framework to load, then you come back to the workflow.

## What is in the box

| File | What it is |
|---|---|
| `harness/SKILL.md` | the workflow — the only skill that always loads |
| `security-practices/SKILL.md` | the 12-check gate for auth / money / user data changes |
| `templates/repo-brief.md` | copy to `<repo>/AGENTS.md` — commands, invariants, definition of done |
| `templates/docs/prd.md` | the PRD template |
| `templates/docs/upgrades.md` | the append-only cycle ledger |
| `templates/docs/workflow.json` | the cycle state the dashboard reads/writes |
| `scripts/observe.sh` | collects the facts for step 1 (git, gates, readiness, ledger) |
| `ui/` | the dashboard — `bun ui/server.ts` → http://localhost:4321 |

Two skills, three templates, one script. No bundled framework library: the deep skills (ponytail, TDD,
systematic-debugging, clean-architecture, the wondelai journeys, …) are in the global skill library and are
called by name when needed.

## Dashboard

```bash
bun ui/server.ts        # http://localhost:4321
```

**Correr no Hermes** spawns `hermes -z "use harness — <repo>: <request>"` in the repo (log at `/tmp/harness-run-<repo>.log`), and the page polls every 3 s so the stepper moves as the agent writes `docs/workflow.json`.

Type your request in the **Pedido** box — *Copiar prompt* copies `use harness — <repo>: <your request>` to
paste in the Hermes chat. (Gap is not the prompt: it is the problem statement the Frame step fills, with a
number in Evidence.) Then pick a repo, see the 5-step stepper with the current step lit, the gap and its evidence, branch, the four
gate chips, the PRD chips and the ledger table. Click a step to move the cycle; edit any field and it saves
itself to `docs/workflow.json`; **Novo ciclo** bumps the cycle and clears the fields. It scans
`$WORKFLOW_ROOT` (default `~/projects`) for git repos.

## Using it

**Hermes** — say *"use harness"* at the start of a task; it runs the five steps. `security-practices`
loads for auth/money/data changes.

**In a repo** (once):

```bash
cp templates/repo-brief.md <repo>/AGENTS.md
cp templates/docs/upgrades.md <repo>/docs/upgrades.md
scripts/observe.sh <repo>
```

**Any agent (Claude Code, Codex, Cursor, Hermes)**: `npx skills add diogoparente/harness --all --global`.

## History — v1 was bloated

`archive-v1-full` (commit `7e44b91`) had 69 skills copied in (53 wondelai + 13 Hermes + 3 custom). v2 removes
the copies: the same framework skills remain installed in the Hermes global library, reachable by name, and
the repo is now the workflow only.

## Licence

MIT.
