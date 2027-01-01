# dph

dph (Diogo Parente's harness) — my lean agent harness: **four priorities — scalability, UX, security, verification — and one workflow**
(five steps, one PRD template, one ledger, one gate checklist). Five skills, not a framework library.

The contract lives in **`dph/SKILL.md`** (the mode). Each priority has a pillar skill
(`dph-scalability`, `dph-ux`, `dph-security`, `dph-verification`) that loads only when the change touches it.

## The idea

Model quality is table stakes; what decides the result is the harness around it. dph names the
things that actually decide whether a change holds in production — and turns each into a checklist:

| Pillar | Question | Where |
|---|---|---|
| **Scalability** | Does it hold at 100×? | `dph-scalability/SKILL.md` |
| **UX** | Is the user's path unbroken? | `dph-ux/SKILL.md` |
| **Security** | Can auth, money or user data be broken? | `dph-security/SKILL.md` |
| **Verification** | Prove it; don't claim it. | `dph-verification/SKILL.md` |

It is deliberately similar to a pstack/poteto-mode-style mode, only leaner: one always-loaded mode plus
four pillars. The deep frameworks (clean-architecture, TDD, jobs-to-be-done, …) stay in the global skill
library and are called by name when a step is stuck — never copied here.

Language: everything in this repo — docs, UI copy, commit messages — is written in English.

## The workflow

```
1 Frame ──► 2 Spec ──► 3 Build ──► 4 Verify ──► 5 Land & record
  ▲                   │
  └──── the loop ─────┘   repeat on the next-highest gap
```

| # | Step | Artifact | Gate before the next step |
|---|---|---|---|
| 1 | **Frame** — read the repo state; state the gap with its evidence | 3 lines | the gap has a number |
| 2 | **Spec** — write the PRD (scope, non-goals, criteria, metric, pillars touched) | `docs/prd/<slug>.md` | criteria observable · metric named |
| 3 | **Build** — branch, smallest complete change, tests first, `omp` | branch + commits | typecheck · lint · test · build green |
| 4 | **Verify** — gates yourself, criteria in the app, pillars' checklists | evidence | every criterion checked |
| 5 | **Land & record** — commit, PR, deploy, measure | `docs/upgrades.md` row | ledger row exists |

Rules: PRD first · gates never weakened · one change per cycle · verify independently · record every cycle ·
no secrets.

## What is in the box

| File | What it is |
|---|---|
| `dph/SKILL.md` | the mode — the only skill that always loads (workflow + which pillar to load) |
| `dph-scalability/SKILL.md` | the 12-check scalability pillar (data, queries, queues, limits) |
| `dph-ux/SKILL.md` | the 12-check UX pillar (states, copy, a11y, responsive, feedback) |
| `dph-security/SKILL.md` | the 12-check security pillar (auth, money, user data, tenancy) |
| `dph-verification/SKILL.md` | the verification pillar (gates, tests, oracle, evidence) |
| `templates/repo-brief.md` | copy to `<repo>/AGENTS.md` — commands, invariants, definition of done |
| `templates/docs/prd.md` | the PRD template |
| `templates/docs/upgrades.md` | the append-only cycle ledger |
| `templates/docs/workflow.json` | the cycle state the dashboard reads/writes |
| `scripts/observe.sh` | collects the facts for step 1 (git, gates, readiness, ledger) |
| `ui/` | the dashboard — `bun ui/server.ts` → http://localhost:4321 |

## Using it

**Hermes** — say *"use dph"* at the start of a task; it runs the five steps and loads the pillar the
change touches. Install from this repo: copy the five skill folders into `~/.hermes/global-skills/` (or add
this repo to `skills.external_dirs`).

**In a repo** (once):

```bash
cp templates/repo-brief.md <repo>/AGENTS.md
cp templates/docs/upgrades.md <repo>/docs/upgrades.md
scripts/observe.sh <repo>
```

**Any agent (Claude Code, Codex, Cursor, Hermes)**: `npx skills add diogoparente/dph --all --global`.

## Dashboard

```bash
bun ui/server.ts        # http://localhost:4321
```

**Run in Hermes** spawns `hermes -z "use dph — <repo>: <request>"` in the repo (log at
`/tmp/dph-run-<repo>.log`), and the page polls every 3 s so the stepper moves as the agent writes
`docs/workflow.json`.

Type your request in the **Request** box — *Copy prompt* copies `use dph — <repo>: <your request>` to
paste in the Hermes chat. Then pick a repo, see the 5-step stepper with the current step lit, the gap and its
evidence, branch, the four gate chips, the PRD chips and the ledger table. Click a step to move the cycle;
edit any field and it saves itself to `docs/workflow.json`; **New cycle** bumps the cycle and clears the
fields. It scans `$WORKFLOW_ROOT` (default `~/projects`) for git repos.

## History

- **v1** copied 69 skills into the repo (bloated).
- **v2** kept only the workflow (`harness` + `security-practices`).
- **v3** (this one) adds the four pillars — scalability, UX, security, verification — and folds
  `security-practices` into `dph-security`. Five skills total.

## Licence

MIT.
