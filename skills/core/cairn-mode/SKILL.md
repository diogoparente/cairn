---
name: cairn-mode
description: "Use for /cairn-mode: the harness — five principles, five steps, runtime-agnostic."
disable-model-invocation: true
mode: true
icon: compass
color: blue
reminder: Starting a task in a repo, or a change that touches data, UI, auth or ships code? Apply cairn-mode. Casual chat → don't.
---

# cairn mode

cairn — a stack of stones that marks the trail — is a small, **runtime-agnostic** harness for any codebase: **five principles
— scalability, UX, security, verification, story — around a five-step loop.** Any agent that reads `SKILL.md`
files can use it; nothing here assumes a particular agent program, language or framework.

Repo: `diogoparente/cairn` — the two modes (`cairn-mode`, `cairn-interactive`), the story gate
(`cairn-story`) + `skills/principles/principle-*` (the five principles), `templates/` (repo brief, PRD,
ledger, `workflow.json`), `scripts/observe.sh`, `ui/` (optional dashboard).

## Non-negotiables

- **Frame first.** Read the repo's brief (`AGENTS.md` or its equivalent), `docs/prd/`, `docs/upgrades.md`;
  state the gap and its evidence in three lines. The gap has to have a number attached.
- **PRD before code.** `docs/prd/<slug>.md`: scope, non-goals, observable acceptance criteria, a metric,
  and the **principles the change touches**.
- **Branch, smallest change, tests first.** `feat/<slug>` (or `fix/<slug>`) from `main`.
- **Gates are sacred.** Whatever the repo's gates are (typecheck · lint · test · build …): run them bare
  and cite the numbers. Never weaken a gate to pass one (no skipped tests, no `--no-verify`, no new
  excludes, no disabled rule).
- **Verify independently** of whoever wrote the code; tick the acceptance criteria one by one in the app.
  *Exception:* when the human says **publish** and hands you a change a verification agent already
  verified — `cairn-publish` runs step 5 only and does not repeat the verification.
- **One change per cycle.** Record it in `docs/upgrades.md` (append-only) and update
  `docs/workflow.json` after each step.
- **No secrets** in output, logs or commits. **Say plainly what was not verified.**

## Principles

Each principle states the ideas behind it and ends in a checklist. Read a principle skill in full before
you apply it; name it in the spec — its checklist decides "done".

- **Scalability** — `principle-scalability`. Data, queries, queues, limits: does it hold at 100×? Applies
  when the change touches a schema, a query, a list, a job, a cache, a rate limit or a migration.
- **UX** — `principle-ux`. Every screen, state, flow and word: is the user's path unbroken? Applies on
  any screen, flow, form or copy change.
- **Security** — `principle-security`. Auth, money, user data, tenancy: can it be broken? Applies when
  the change touches auth, sessions, money, user data, uploads, tenancy, webhooks or dependencies.
- **Verification** — `principle-verification`. Prove it; don't claim it. Applies before claiming anything
  is done.
- **Story** — `principle-story`. The commits tell the story: one concern per commit, each green, ordered
  like an argument. Applies whenever you commit.

## The loop

| # | Step | Artifact | Gate before the next step |
|---|---|---|---|
| 1 | **Frame** — read the repo state, state the gap + evidence | 3 lines | the gap has a number |
| 2 | **Spec** — write the PRD, naming the principles touched | `docs/prd/<slug>.md` | criteria observable · metric named |
| 3 | **Build** — branch, smallest complete change, tests first | branch + commits | all repo gates green |
| 4 | **Verify** — gates yourself, criteria in the app, principles' checklists | evidence | every criterion checked |
| 4b | **Story review** — `cairn-story`: a fresh reader rebuilds the goal from the commit series; judge compares to the PRD; discrepancies loop back | `docs/prd/<slug>.reconstruction.md` | `MATCH`, or 3 rounds and a human |
| 5 | **Land & record** — commit `type(scope): …`, PR/merge, deploy, measure (or `cairn-publish` when the human says *publish*: land an already-verified change, this step only) | `docs/upgrades.md` row | the ledger row exists |

Step 4b runs on every cycle — it is part of the loop, not a flag.

After step 5, go back to step 1 and pick the next-highest gap:

score = (users × frequency × severity) ÷ effort

Stop when the top 3 gaps are below the bar, two cycles in a row failed, or a human says stop.

## The dashboard (optional)

`bun ui/server.ts` → http://localhost:4321 — Bun, zero deps; env `WORKFLOW_ROOT` default `~/projects`,
`WORKFLOW_PORT` default 4321; scans every git repo under the root. Editing `ui/index.html` or
`ui/server.ts` leaves the running server on the old code — restart it. API, state schema and the
fake-agent test recipe: `references/dashboard.md`.

The **Request** box builds the prompt `use cairn — <repo>: <request>`: *Copy prompt* puts it on the
clipboard for any agent chat; **Run agent** POSTs `/api/run`, and the server spawns the runtime named by
`CAIRN_AGENT_CMD` (see `README.md`) with that prompt and cwd = the repo (log `/tmp/cairn-run-<repo>.log`).
One run per repo at a time.

## Publishing an already-verified change

Verification can be delegated. When a verification agent already verified the change and the human says
**publish**, run step 5 only — the `cairn-publish` skill: check the verified tree is the tree you land,
land it, prove the live artifact with one check, record once. No re-running gates, no re-ticking criteria,
no story review.

## Interactive mode

Say **"use cairn in interactive mode"** (`cairn --interactive`) to have the human steer the flow: before the
PRD is written — and at any later fork — ask the open decisions as numbered questions with a recommended
answer, look every fact up yourself, and write the answers into `docs/prd/<slug>.md` under `## Decisions`.
That is the `cairn-interactive` skill. Use it for loose requests or real trade-offs; never for autonomous
runs.

## When stuck

If the runtime has deeper skills, load one and come back: smallest change · behaviour-driven tests ·
systematic debugging · architecture and domain modelling · legacy-code rescue · code review · product
discovery · growth. The loop is the contract; a framework only adds depth.
