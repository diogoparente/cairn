---
name: dph
description: "Use on every task in Diogo's repos: dph — scalability, UX, security, verification."
version: 3.0.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [workflow, dph, prd, gates, verify, scalability, ux, security, verification]
    related_skills: [dph-scalability, dph-ux, dph-security, dph-verification]
---

# dph — Diogo Parente's harness

One harness for every change in a Diogo repo. **Four priorities — scalability, UX, security, verification —
and five steps.** Nothing else is mandatory: the deep frameworks stay in the global skill library and are
called by name only when a step is stuck.

The repo is `~/projects/dph` (`diogoparente/dph`, public): this mode, four pillar skills
(`dph-scalability`, `dph-ux`, `dph-security`, `dph-verification`), `templates/` (the repo brief, the PRD, the ledger,
`workflow.json`), `scripts/observe.sh` and `ui/` (the dashboard). **Keep it lean** — five skills, no
framework copies.

## When to Use

Load this at the start of every task in a Diogo repo — feature, fix, refactor, growth change.

## The four pillars

Load a pillar when the change touches it. Name the pillars in §Spec and let their checklists decide "done".

| Pillar | Skill | Triggers |
|---|---|---|
| **Scalability** | `dph-scalability` | schema, query, index, pagination, queue, job, cache, rate limit, migration, payload, N+1, retries, concurrency |
| **UX** | `dph-ux` | any screen, flow, form, copy, loading/empty/error state, a11y, responsive, navigation |
| **Security** | `dph-security` | auth, sessions, money, user data, uploads, tenancy, webhooks, redirects, dependencies |
| **Verification** | `dph-verification` | before claiming anything done: gates, tests, oracle, evidence, numbers |

## The 5 steps

| # | Step | Do | Artifact | Gate before the next step |
|---|---|---|---|---|
| 1 | **Frame** | Read `AGENTS.md`, `docs/prd/`, `docs/upgrades.md`; state the gap and its evidence | 3 lines in the reply | the gap has a number attached |
| 2 | **Spec** | Write the PRD: scope, non-goals, acceptance criteria, metric, pillars touched | `docs/prd/<slug>.md` | criteria observable · metric named · pillars named |
| 3 | **Build** | Branch `feat/<slug>` (or `fix/<slug>`) from `main`; smallest complete change; tests first for behaviour; delegate code to `omp` | branch + commits | **typecheck · lint · test · build** green, real numbers |
| 4 | **Verify** | Re-read the diff; run every gate yourself; check each criterion in the app; run the pillars' checklists | evidence in the reply | every criterion checked — not "looks fine" |
| 5 | **Land & record** | Commit `type(scope): …`; PR/merge; deploy if needed; measure; one row in `docs/upgrades.md` | merged + ledger row | the ledger row exists |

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

## The loop

After step 5, go back to step 1 and pick the next-highest gap:

score = (users × frequency × severity) ÷ effort

Stop when the top 3 gaps are below the bar, two cycles in a row failed, or a human says stop.

## The dashboard

`bun ~/projects/dph/ui/server.ts` → http://localhost:4321 — Bun, zero deps; env `WORKFLOW_ROOT` default
`~/projects`, `WORKFLOW_PORT` default 4321; scans every git repo under the root. Start it as a background
process when the owner wants to watch. Editing `ui/index.html` or `ui/server.ts` leaves the running server on
the old code — kill it (`lsof -nP -iTCP:4321 -sTCP:LISTEN -t | xargs kill`) and start it again. API, state
schema and the fake-`hermes` test recipe: `references/dashboard.md`.

The **Pedido** box is where the owner types the request (not the gap): *Copiar prompt* copies
`use dph — <repo>: <request>` for the chat; **Correr no Hermes** POSTs `/api/run`, and the server spawns
`hermes -z "use dph — <repo>: <request>"` with cwd = the repo (log `/tmp/dph-run-<repo>.log`, tail
via `/api/log?repo=`), one run per repo at a time (409 otherwise). The page polls `/api/repo` every 3 s so the
stepper moves as the agent writes `docs/workflow.json`.

## When stuck: load ONE skill, then come back

Beyond the four pillars, these live in the global skill library — call them by name:

- smallest complete change → `ponytail` · behaviour change → `test-driven-development` · bug you don't
  understand → `systematic-debugging`
- architecture, boundaries → `clean-architecture`, `system-design`, `ddia-systems` · legacy code →
  `working-with-legacy-code`, `remove-technical-debt`
- review → `requesting-code-review`, `simplify-code` · production → `production-readiness-audit`,
  `production-deploy-verification`
- Frame (job, metric) → `jobs-to-be-done`, `mom-test`, `obviously-awesome`, `lean-analytics`
- product feels rough → `improve-app`, `ux-heuristics`, `refactoring-ui` · growth → `grow-app`,
  `conversion-optimization` · cheap proof → `spike`

The workflow above is the contract; a framework only adds depth.
