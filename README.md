# cairn

**cairn** — a stack of stones that marks the trail. A small, runtime-agnostic skill plugin: one **mode**,
an interactive mode, a story-review gate and a publish step, around five **principles** — scalability, UX,
security, verification, story — and a five-step loop. Nine skills, not a framework library.

```
cairn-mode ──►  principle-scalability
           ├──►  principle-ux
           ├──►  principle-security
           └──►  principle-verification
```

The mode (`skills/core/cairn-mode/SKILL.md`) holds the loop and the rules; each principle loads only when the
change touches it.

`skills/` holds two folders: `core/` (the mode, the interactive mode and the story gate) and `principles/`
(the five principles). Nothing is duplicated: each skill lives in exactly one place.

## The idea

Model quality is table stakes; what decides the result is the harness around it. cairn names the things that
decide whether a change holds in production and turns each into a principle with a checklist:

| Principle | Question | Where |
|---|---|---|
| **Scalability** | Does it hold at 100×? | `skills/principles/principle-scalability/SKILL.md` |
| **UX** | Is the user's path unbroken? | `skills/principles/principle-ux/SKILL.md` |
| **Security** | Can auth, money or user data be broken? | `skills/principles/principle-security/SKILL.md` |
| **Verification** | Prove it; don't claim it. | `skills/principles/principle-verification/SKILL.md` |
| **Story** | Do the commits tell the story? | `skills/principles/principle-story/SKILL.md` |

The design borrows the mode-plus-principles style of skill libraries, only leaner: one mode plus four
principles, each resting on a handful of durable engineering principles (see *The principles behind it*
in each skill). Runtime-agnostic: nothing in `skills/` assumes an agent program, a language or a framework.
Deep framework skills stay elsewhere and are called by name only when a step is stuck — never copied here.

Language: everything in this repo — docs, UI copy, commit messages — is written in English.

## The loop

```
1 Frame ──► 2 Spec ──► 3 Build ──► 4 Verify ──► 5 Land & record
  ▲                   │
  └──── the loop ─────┘   repeat on the next-highest gap
```

| # | Step | Artifact | Gate before the next step |
|---|---|---|---|
| 1 | **Frame** — read the repo state; state the gap with its evidence | 3 lines | the gap has a number |
| 2 | **Spec** — write the PRD (scope, non-goals, criteria, metric, principles touched) | `docs/prd/<slug>.md` | criteria observable · metric named |
| 3 | **Build** — branch, smallest complete change, tests first | branch + commits | all repo gates green |
| 4 | **Verify** — gates yourself, criteria in the app, principles' checklists | evidence | every criterion checked |
| 5 | **Land & record** — commit, PR, deploy, measure | `docs/upgrades.md` row | ledger row exists |

Rules: PRD first · gates never weakened · one change per cycle · verify independently · record every cycle ·
no secrets.

## What is in the box

| File | What it is |
|---|---|
| `plugin.json` | the Agent Plugins v1 manifest (portable plugin) |
| `skills/core/cairn-mode/SKILL.md` | the mode (workflow + which principle to load) |
| `skills/core/cairn-interactive/SKILL.md` | interactive mode — `cairn --interactive`: the loop steered by a grilling round |
| `skills/core/cairn-story/SKILL.md` | step 4b — story review: a fresh reader rebuilds the goal from the commits |
| `skills/core/cairn-publish/SKILL.md` | step 5 only — publish: land a change a verification agent and the human already verified |
| `skills/principles/principle-scalability/SKILL.md` | data, queries, queues, limits — does it hold at 100×? |
| `skills/principles/principle-ux/SKILL.md` | states, copy, a11y, responsive, feedback |
| `skills/principles/principle-security/SKILL.md` | auth, money, user data, tenancy |
| `skills/principles/principle-verification/SKILL.md` | gates, tests, oracle, evidence |
| `skills/principles/principle-story/SKILL.md` | conventional commits, one concern each, each commit green |
| `templates/repo-brief.md` | the repo brief template — commands, invariants, definition of done |
| `templates/docs/prd.md` | the PRD template |
| `templates/docs/upgrades.md` | the append-only cycle ledger |
| `templates/docs/workflow.json` | the cycle state the dashboard reads/writes |
| `scripts/observe.sh` | collects the facts for step 1 (git, gates, readiness, ledger) |
| `ui/` | the dashboard — `bun ui/server.ts` → http://localhost:4321 |

## Using it

**Any agent** — point it at `skills/` (plain `SKILL.md` files, no runtime-specific tools, paths or
commands), then say *"use cairn"* at the start of a task: it runs the five steps and loads the principle
the change touches. When the change is already verified and you say *"publish"*, it runs step 5 only
(`cairn-publish`) — no re-verification.

**Install** — point the agent's skills setting (its external skills dirs) at the repo's `skills/` folder.
The scan must be recursive, because the skills sit in `core/` and `principles/` — every agent that reads
`SKILL.md` files ships that; the plugin loader that reads one level does not.

**In a repo** (once):

Copy `templates/repo-brief.md` into the repo as its brief and `templates/docs/upgrades.md` into `docs/`;
then run `scripts/observe.sh <repo>` for the step-1 facts.

## Dashboard

```bash
bun ui/server.ts        # http://localhost:4321
```

**Run agent** spawns the command in `CAIRN_AGENT_CMD` (required — set it to your agent CLI; the prompt is
appended as its last argument) with `use cairn — <repo>: <request>` in the repo (log at
`/tmp/cairn-run-<repo>.log`), and the page polls every 3 s so the stepper moves as the agent writes
`docs/workflow.json`.

Type your request in the **Request** box — *Copy prompt* copies `use cairn — <repo>: <your request>` to
paste in the agent chat. Then pick a repo, see the 5-step stepper with the current step lit, the gap and its
evidence, branch, the four gate chips, the PRD chips and the ledger table. Click a step to move the cycle;
edit any field and it saves itself to `docs/workflow.json`; **New cycle** bumps the cycle and clears the
fields. It scans `$WORKFLOW_ROOT` (default `~/projects`) for git repos.

## Interactive mode

`cairn --interactive` — or say *"use cairn in interactive mode"* — runs the same loop with the human steering:
before the PRD is written (and at any later fork) the agent asks the open decisions as numbered questions,
each with a recommended answer, looks every fact up itself, waits for the answers, and records them in
`docs/prd/<slug>.md` under `## Decisions`. Use it for loose requests or real trade-offs; never in
autonomous runs.

## Story review — step 4b

Step **4b** of the loop is the reconstruction gate, run after Verify and before Land & record. It is part
of every cycle, not a flag. A **reader** with a fresh context gets only the commit series (no PRD, no prompt, no branch
name, no ledger) and rebuilds the goal of the change in `docs/prd/<slug>.reconstruction.md` — Problem,
Outcome, Scope, Out of scope, Acceptance, Principles touched, every claim citing a path or a test. A
**judge** compares that reconstruction to the PRD on those six lines: `MATCH` only with zero
discrepancies; otherwise a numbered discrepancy list goes back to an **implementer** to fix the commit
series (split, reorder, reword, add the missing evidence). Cap: 3 rounds, then a human decides.

It certifies that the change can be read; it never replaces the gates or the principles.

## Releasing

Versions live in `plugin.json`. Every release is a git tag `vX.Y.Z` plus a GitHub release:

```bash
scripts/release.sh 0.3.1 "one-line summary"
```

The script bumps `plugin.json`, prepends `CHANGELOG.md`, commits, tags, pushes main + tag, creates the
GitHub release. The skills live in the repo and profiles read them through `skills.external_dirs`, so there
is no reinstall step.

## History

Versioning starts at **v0.0.1** — everything before it was exploratory. See `CHANGELOG.md`.

## Licence

MIT.
