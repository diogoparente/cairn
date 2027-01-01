---
name: dph-mode
description: "Use for /dph-mode: the harness — rigorous, verified change style."
disable-model-invocation: true
mode: true
icon: compass
color: blue
reminder: Starting a task in a Diogo repo, or a change that touches data, UI, auth or ships code? Apply dph-mode. Casual chat → don't.
---

# dph mode

dph (Diogo Parente's harness) is the harness for every change in a Diogo repo: **four principles —
scalability, UX, security, verification — and a five-step loop.** Nothing else is mandatory: the deep
frameworks stay in the global skill library and are called by name only when a step is stuck.

Repo: `~/projects/dph` (`diogoparente/dph`, public). Five skills: this mode + four principles,
`templates/` (repo brief, PRD, ledger, `workflow.json`), `scripts/observe.sh`, `ui/` (the dashboard).

## Non-negotiables

- **Frame first.** Read `AGENTS.md`, `docs/prd/`, `docs/upgrades.md`; state the gap and its evidence in
  three lines. The gap has to have a number attached.
- **PRD before code.** `docs/prd/<slug>.md`: scope, non-goals, observable acceptance criteria, a metric,
  and **the principles the change touches**.
- **Branch, smallest change, tests first.** `feat/<slug>` (or `fix/<slug>`) from `main`; delegate the code
  to `omp` when delegating.
- **Gates are sacred.** Typecheck · lint · test · build — run them bare and cite the numbers. Never weaken a
  gate to pass one (no skipped tests, no `--no-verify`, no new excludes, no disabled rule).
- **Verify independently** of whoever wrote the code; tick the acceptance criteria one by one in the app.
- **One change per cycle.** Record it in `docs/upgrades.md` (append-only) and update `docs/workflow.json`
  after each step; the dashboard reads it.
- **No secrets** in output, logs or commits. **Say plainly what was not verified.**

## Principles

Read a principle skill in full before you apply it, then name it in the spec — its checklist decides "done".

- **Scalability** — `principle-scalability`. Data, queries, queues, limits: does it hold at 100×? Applies
  when the change touches a schema, a query, a list, a job, a cache, a rate limit, a migration.
- **UX** — `principle-ux`. Every screen, state, flow and word: is the user's path unbroken? Applies on any
  screen, flow, form or copy change.
- **Security** — `principle-security`. Auth, money, user data, tenancy: can it be broken? Applies when the
  change touches auth, sessions, money, user data, uploads, tenancy, webhooks, redirects, dependencies.
- **Verification** — `principle-verification`. Prove it; don't claim it. Applies before claiming anything is
  done.

## The loop

| # | Step | Artifact | Gate before the next step |
|---|---|---|---|
| 1 | **Frame** — read the repo state, state the gap + evidence | 3 lines | the gap has a number |
| 2 | **Spec** — write the PRD, naming the principles touched | `docs/prd/<slug>.md` | criteria observable · metric named |
| 3 | **Build** — branch, smallest complete change, tests first | branch + commits | typecheck · lint · test · build green |
| 4 | **Verify** — gates yourself, criteria in the app, principles' checklists | evidence | every criterion checked |
| 5 | **Land & record** — commit `type(scope): …`, PR/merge, deploy, measure | `docs/upgrades.md` row | the ledger row exists |

After step 5, go back to step 1 and pick the next-highest gap:

score = (users × frequency × severity) ÷ effort

Stop when the top 3 gaps are below the bar, two cycles in a row failed, or a human says stop.

## The dashboard

`bun ~/projects/dph/ui/server.ts` → http://localhost:4321 — Bun, zero deps; env `WORKFLOW_ROOT` default
`~/projects`, `WORKFLOW_PORT` default 4321; scans every git repo under the root. Start it as a background
process when the owner wants to watch. Editing `ui/index.html` or `ui/server.ts` leaves the running server
on the old code — kill it (`lsof -nP -iTCP:4321 -sTCP:LISTEN -t | xargs kill`) and start it again. API,
state schema and the fake-`hermes` test recipe: `references/dashboard.md`.

The **Request** box is where the owner types the request (not the gap): *Copy prompt* copies
`use dph — <repo>: <request>` for the chat; **Run in Hermes** POSTs `/api/run`, and the server spawns
`hermes -z "use dph — <repo>: <request>"` with cwd = the repo (log `/tmp/dph-run-<repo>.log`, tail via
`/api/log?repo=`), one run per repo at a time (409 otherwise). The page polls `/api/repo` every 3 s so the
stepper moves as the agent writes `docs/workflow.json`.

## When stuck: load ONE skill, then come back

Beyond the four principles, these live in the global skill library — call them by name:

- smallest complete change → `ponytail` · behaviour change → `test-driven-development` · bug you don't
  understand → `systematic-debugging`
- architecture, boundaries → `clean-architecture`, `system-design`, `ddia-systems` · legacy code →
  `working-with-legacy-code`, `remove-technical-debt`
- review → `requesting-code-review`, `simplify-code` · production → `production-readiness-audit`,
  `production-deploy-verification`
- Frame (job, metric) → `jobs-to-be-done`, `mom-test`, `obviously-awesome`, `lean-analytics`
- product feels rough → `improve-app`, `ux-heuristics`, `refactoring-ui` · growth → `grow-app`,
  `conversion-optimization` · cheap proof → `spike`

The loop above is the contract; a framework only adds depth.
