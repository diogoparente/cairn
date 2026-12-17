---
name: harness
description: "Use on every task in Diogo's repos: the stable workflow."
version: 2.0.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [workflow, harness, prd, gates, verify]
    related_skills: [security-practices]
---

# The workflow

One workflow for every change in Diogo's repos. It is stable on purpose: the steps, the artifacts and the
gates do not change with the task. Frameworks only add depth when a step is stuck; they never change the
workflow.

## When to Use

Load this at the start of every task in a Diogo repo — feature, fix, refactor, growth change. This skill is
the workflow; nothing else is mandatory.

## The 5 steps

| # | Step | Do | Artifact | Gate before the next step |
|---|---|---|---|---|
| 1 | **Frame** | Read `AGENTS.md`, `docs/prd/`, `docs/readiness.json`, `docs/upgrades.md`; state the gap and its evidence | 3 lines in the reply | the gap has a number attached |
| 2 | **Spec** | Write the PRD | `docs/prd/<slug>.md` | one cycle of scope · observable acceptance criteria · a metric |
| 3 | **Build** | Branch `feat/<slug>` (or `fix/<slug>`) from `main`; closest smallest complete change; tests first for behaviour; delegate code to `omp` | branch + commits | **typecheck · lint · test · build** all green, real numbers |
| 4 | **Verify** | Re-read the diff; run every gate yourself; check each criterion in the app; responsive 375/768/1440; `security-practices` if auth/money/user data; human review for auth, payments, migrations | evidence in the reply | every criterion checked — not "looks fine" |
| 5 | **Land & record** | Commit `tipo(âmbito): …`; PR/merge; deploy if needed; measure after the window; one row in `docs/upgrades.md` | merged + ledger row | the ledger row exists |

## Rules

1. **PRD first** — no code before `docs/prd/<slug>.md` exists.
2. **Gates are sacred** — typecheck · lint · test · build: never weaken one to pass. Report the exact numbers.
3. **One change per cycle.**
4. **Verify independently** of whoever wrote the code.
5. **Record every cycle** — `docs/upgrades.md` is append-only.
6. **No secrets** in output, logs or commits.
7. **Say what was not verified** — plainly.
8. **Write the state** — after each step update `docs/workflow.json` (template `templates/docs/workflow.json`);
   the dashboard (`ui/`) reads it.

## The dashboard

`bun ui/server.ts` → http://localhost:4321. One repo at a time: the 5-step stepper with the current step
highlighted, the gap and its evidence, branch, the four gate results, the ledger and the PRDs. Click a step
to move the cycle, edit fields, start the next cycle — it writes `docs/workflow.json`.

## The loop

After step 5, go back to step 1 and pick the next-highest gap:

score = (users × frequency × severity) ÷ effort

Stop when the top 3 gaps are below the bar, two cycles in a row failed, or a human says stop.

## When stuck: load ONE skill, then come back

| Stuck at | Load |
|---|---|
| Frame: what is the job / who cares | `jobs-to-be-done`, `mom-test`, `obviously-awesome` |
| Frame: which metric matters | `lean-analytics` |
| Build: the smallest complete change | `ponytail` |
| Build: a behaviour change | `test-driven-development` |
| Build: a bug you don't understand | `systematic-debugging` |
| Build: architecture, boundaries, scaling | `clean-architecture`, `system-design`, `ddia-systems`, `architecture-optimization` |
| Build: legacy code, technical debt | `working-with-legacy-code`, `remove-technical-debt` |
| Verify: code review | `requesting-code-review`, `simplify-code` |
| Verify: security | `security-practices` |
| Verify: production readiness | `production-readiness-audit`, `production-deploy-verification` |
| Product: the app feels rough | `improve-app`, `ux-heuristics`, `refactoring-ui` |
| Growth: funnel, retention | `grow-app`, `conversion-optimization` |
| A cheap proof of an idea | `spike` |

Those live in the global skill library — call them by name. The workflow above is the contract.
